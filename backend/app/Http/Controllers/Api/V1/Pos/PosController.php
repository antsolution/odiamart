<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Http\Controllers\Controller;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\StoreStaff;
use App\Services\PosService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class PosController extends Controller
{
    public function __construct(
        protected PosService $posService
    ) {}

    /**
     * Resolve the active supermarket store for the cashier.
     */
    protected function getActiveStore(Request $request): Store
    {
        if ($store = $request->attributes->get('current_store')) {
            return $store;
        }

        $user = $request->user();

        // If user is super_admin, allow explicit X-Store-Id or user->store_id
        if ($user && ($user->isSuperAdmin() || $user->hasRole('super_admin'))) {
            $storeId = $request->header('X-Store-Id') ?? $user->store_id;
            if ($storeId) {
                $store = Store::where('uuid', $storeId)->orWhere('id', $storeId)->first();
                if ($store) {
                    return $store;
                }
            }
            return Store::firstOrFail();
        }

        // Staff assignment lookup
        $staff = StoreStaff::where('user_id', $user->id)->first();
        if ($staff && $staff->store) {
            return $staff->store;
        }

        // Owner email lookup
        $store = Store::where('contact_email', $user->email)->first();
        if ($store) {
            return $store;
        }

        if ($user->store_id) {
            $store = Store::find($user->store_id);
            if ($store) {
                return $store;
            }
        }

        abort(403, 'Unauthorized store access: user is not assigned to this supermarket.');
    }

    /**
     * Resolve branch for the cashier session.
     */
    protected function getActiveBranch(Request $request, Store $store): ?StoreBranch
    {
        $branchId = $request->header('X-Branch-Id') ?? $request->input('branch_id');

        if ($branchId) {
            return StoreBranch::where('store_id', $store->id)
                ->where(function ($q) use ($branchId) {
                    $q->where('uuid', $branchId)->orWhere('id', $branchId);
                })->first();
        }

        $staff = StoreStaff::where('user_id', $request->user()->id)->first();
        if ($staff && $staff->branch_id) {
            return StoreBranch::find($staff->branch_id);
        }

        return StoreBranch::where('store_id', $store->id)->first();
    }

    /**
     * Get products for POS caching in Dexie.js IndexedDB.
     * GET /api/v1/pos/products
     */
    public function getProducts(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);
        $branch = $this->getActiveBranch($request, $store);

        $query = StoreProduct::where('store_id', $store->id)
            ->where('is_available', true)
            ->with(['product.category', 'variant', 'batches' => fn($q) => $q->active()]);

        if ($request->has('search')) {
            $term = $request->input('search');
            $query->whereHas('product', function ($q) use ($term) {
                $q->where('name', 'like', "%{$term}%")
                  ->orWhere('name_or', 'like', "%{$term}%")
                  ->orWhere('barcode', 'like', "%{$term}%")
                  ->orWhere('sku', 'like', "%{$term}%");
            });
        }

        $products = $query->get()->map(function ($sp) {
            $product = $sp->product;
            $variant = $sp->variant;
            return [
                'id' => $sp->id,
                'store_product_id' => $sp->id,
                'product_id' => $sp->product_id,
                'product_variant_id' => $sp->product_variant_id,
                'barcode' => $sp->store_sku ?: ($product->barcode ?: $product->sku),
                'sku' => $sp->store_sku ?: $product->sku,
                'name' => $product->name,
                'name_or' => $product->name_or,
                'category' => $product->category?->name ?? 'General',
                'category_id' => $product->category_id,
                'unit' => $product->unit,
                'unit_value' => $variant ? $variant->unit_value : $product->unit_value,
                'is_weight_based' => (bool) $product->is_weight_based,
                'selling_price' => (float) $sp->selling_price,
                'mrp' => (float) ($sp->mrp ?: ($product->mrp ?: $sp->selling_price)),
                'tax_rate' => 5.00, // standard grocery GST slab
                'physical_stock' => (float) $sp->physical_stock,
                'reserved_stock' => (float) $sp->reserved_stock,
                'available_stock' => (float) $sp->available_stock,
                'stock_status' => $sp->stock_status,
                'image_url' => $product->primary_image_url ?? 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=300',
            ];
        });

        return response()->json([
            'success' => true,
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'fssai_license_number' => $store->fssai_license_number,
                'gst_number' => $store->gst_number,
            ],
            'branch' => $branch ? [
                'id' => $branch->id,
                'name' => $branch->name,
                'branch_code' => $branch->branch_code,
                'address' => $branch->address_line1 . ', ' . $branch->town,
            ] : null,
            'count' => $products->count(),
            'data' => $products,
        ]);
    }

    /**
     * Get current open shift for cashier.
     * GET /api/v1/pos/shifts/current
     */
    public function getCurrentShift(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $shift = PosShift::where('cashier_user_id', $request->user()->id)
            ->where('store_id', $store->id)
            ->where('status', 'open')
            ->with(['branch', 'cashier'])
            ->first();

        return response()->json([
            'success' => true,
            'has_open_shift' => (bool) $shift,
            'data' => $shift,
        ]);
    }

    /**
     * Open a cashier shift.
     * POST /api/v1/pos/shifts/open
     */
    public function openShift(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'opening_cash' => 'required|numeric|min:0',
            'branch_id' => 'nullable|exists:store_branches,id',
            'notes' => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $store = $this->getActiveStore($request);
        $branch = $this->getActiveBranch($request, $store);

        $shift = $this->posService->openShift(
            cashier: $request->user(),
            store: $store,
            branch: $branch,
            openingCash: (float) $request->input('opening_cash', 0.00),
            notes: $request->input('notes')
        );

        return response()->json([
            'success' => true,
            'message' => 'Cashier shift opened successfully.',
            'data' => $shift->load(['branch', 'cashier']),
        ]);
    }

    /**
     * Close a cashier shift and produce Z-report.
     * POST /api/v1/pos/shifts/close
     */
    public function closeShift(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'closing_cash' => 'required|numeric|min:0',
            'notes' => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $store = $this->getActiveStore($request);

        $shift = PosShift::where('cashier_user_id', $request->user()->id)
            ->where('store_id', $store->id)
            ->where('status', 'open')
            ->first();

        if (!$shift) {
            return response()->json([
                'success' => false,
                'message' => 'No active open shift found for this cashier.',
            ], 404);
        }

        $closedShift = $this->posService->closeShift(
            shift: $shift,
            closingCash: (float) $request->input('closing_cash', 0.00),
            notes: $request->input('notes')
        );

        return response()->json([
            'success' => true,
            'message' => 'Shift closed successfully. Z-Report generated.',
            'data' => $closedShift->load(['branch', 'cashier']),
        ]);
    }

    /**
     * Process checkout sale (live POS transaction).
     * POST /api/v1/pos/sales
     */
    public function checkout(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'client_sale_uuid' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.store_product_id' => 'required|exists:store_products,id',
            'items.*.quantity' => 'required|numeric|min:0.001',
            'items.*.unit_price' => 'nullable|numeric|min:0',
            'discount_type' => 'nullable|in:none,flat,percentage',
            'discount_value' => 'nullable|numeric|min:0',
            'customer_name' => 'nullable|string',
            'customer_phone' => 'nullable|string',
            'payment_method' => 'nullable|string',
            'tendered_amount' => 'nullable|numeric|min:0',
            'payments' => 'nullable|array',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $store = $this->getActiveStore($request);
        $branch = $this->getActiveBranch($request, $store);

        try {
            $sale = $this->posService->processSale(
                data: $request->all(),
                cashier: $request->user(),
                store: $store,
                branch: $branch
            );

            return response()->json([
                'success' => true,
                'message' => 'Sale completed and tax invoice generated.',
                'data' => $sale,
            ], 201);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Sale processing failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Batch synchronize queued offline bills from Dexie IndexedDB.
     * POST /api/v1/pos/sales/sync
     */
    public function syncOffline(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'sales' => 'required|array|min:1',
            'sales.*.client_sale_uuid' => 'required|string',
            'sales.*.items' => 'required|array|min:1',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $store = $this->getActiveStore($request);
        $branch = $this->getActiveBranch($request, $store);

        $result = $this->posService->syncOfflineSales(
            salesPayload: $request->input('sales'),
            cashier: $request->user(),
            store: $store,
            branch: $branch
        );

        return response()->json([
            'success' => true,
            'message' => "Synchronized {$result['synced_count']} offline bills. {$result['conflicts_count']} flagged with stock conflicts.",
            'data' => $result,
        ]);
    }

    /**
     * Get sales history for store/branch.
     * GET /api/v1/pos/sales
     */
    public function getSales(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $query = PosSale::where('store_id', $store->id)
            ->with(['items', 'payments', 'cashier', 'branch'])
            ->latest('id');

        if ($request->has('search')) {
            $term = $request->input('search');
            $query->where(function ($q) use ($term) {
                $q->where('invoice_number', 'like', "%{$term}%")
                  ->orWhere('customer_phone', 'like', "%{$term}%")
                  ->orWhere('customer_name', 'like', "%{$term}%");
            });
        }

        if ($request->has('pos_shift_id')) {
            $query->where('pos_shift_id', $request->input('pos_shift_id'));
        }

        if ($request->has('date')) {
            $query->whereDate('created_at', $request->input('date'));
        }

        $sales = $query->paginate($request->input('per_page', 20));

        return response()->json([
            'success' => true,
            'data' => $sales,
        ]);
    }

    /**
     * Get sale invoice detail.
     * GET /api/v1/pos/sales/{id}
     */
    public function getSale(Request $request, $id): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $sale = PosSale::where('store_id', $store->id)
            ->where(function ($q) use ($id) {
                $q->where('id', $id)->orWhere('uuid', $id)->orWhere('invoice_number', $id);
            })
            ->with(['items.storeProduct.product', 'payments', 'cashier', 'branch', 'store', 'returns.items'])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $sale,
        ]);
    }

    /**
     * Process return and refund.
     * POST /api/v1/pos/returns
     */
    public function processReturn(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'pos_sale_id' => 'required|exists:pos_sales,id',
            'items' => 'required|array|min:1',
            'items.*.pos_sale_item_id' => 'required|exists:pos_sale_items,id',
            'items.*.quantity' => 'required|numeric|min:0.001',
            'items.*.condition' => 'nullable|in:resellable,damaged,expired',
            'refund_payment_method' => 'required|in:cash,upi,store_credit',
            'reason' => 'required|string|max:500',
            'restock_inventory' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $posReturn = $this->posService->processReturn(
                saleId: $request->input('pos_sale_id'),
                returnItems: $request->input('items'),
                refundMethod: $request->input('refund_payment_method'),
                reason: $request->input('reason'),
                restock: (bool) $request->input('restock_inventory', true),
                cashier: $request->user()
            );

            return response()->json([
                'success' => true,
                'message' => 'Return and refund processed. Stock updated in inventory ledger.',
                'data' => $posReturn,
            ]);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Refund failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get daily sales & tax report (Z-Report).
     * GET /api/v1/pos/reports/daily
     */
    public function getDailyReport(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);
        $branch = $this->getActiveBranch($request, $store);
        $date = $request->input('date', date('Y-m-d'));

        $report = $this->posService->getDailyReport(
            store: $store,
            branch: $branch,
            date: $date
        );

        return response()->json([
            'success' => true,
            'data' => $report,
        ]);
    }
}
