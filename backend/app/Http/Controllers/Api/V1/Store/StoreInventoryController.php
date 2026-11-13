<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\InventoryBatch;
use App\Models\InventoryMovement;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreInventoryController extends Controller
{
    protected InventoryService $inventoryService;

    public function __construct(InventoryService $inventoryService)
    {
        $this->inventoryService = $inventoryService;
    }

    /**
     * Resolve active store.
     */
    protected function getActiveStore(Request $request): Store
    {
        $storeId = $request->header('X-Store-Id') ?? $request->user()->store_id;

        if ($storeId) {
            $store = Store::where('uuid', $storeId)->orWhere('id', $storeId)->first();
            if ($store) {
                return $store;
            }
        }

        // Fallback: store owned by user
        $store = Store::where('contact_email', $request->user()->email)->first();
        if ($store) {
            return $store;
        }

        // Staff assignment fallback
        $staff = \App\Models\StoreStaff::where('user_id', $request->user()->id)->first();
        if ($staff && $staff->store) {
            return $staff->store;
        }

        return Store::firstOrFail();
    }

    /**
     * Store Inventory KPI Overview.
     */
    public function overview(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $storeProducts = StoreProduct::where('store_id', $store->id)->get();

        $totalSkus = $storeProducts->count();
        $totalPhysicalStock = $storeProducts->sum('physical_stock');
        $totalReservedStock = $storeProducts->sum('reserved_stock');
        $totalAvailableStock = round(max(0, $totalPhysicalStock - $totalReservedStock), 2);

        $inStockCount = $storeProducts->filter(fn ($p) => $p->available_stock > (float) $p->low_stock_threshold)->count();
        $lowStockCount = $storeProducts->filter(fn ($p) => $p->available_stock > 0 && $p->available_stock <= (float) $p->low_stock_threshold)->count();
        $outOfStockCount = $storeProducts->filter(fn ($p) => $p->available_stock <= 0)->count();

        // Estimated inventory retail value
        $totalStockValue = $storeProducts->reduce(function ($carry, $p) {
            return $carry + ((float) $p->physical_stock * (float) $p->selling_price);
        }, 0.00);

        // Near-expiry batches count (30 days)
        $expiringBatchesCount = InventoryBatch::where('store_id', $store->id)
            ->expiringSoon(30)
            ->count();

        return response()->json([
            'success' => true,
            'data' => [
                'total_skus' => $totalSkus,
                'total_physical_stock' => round($totalPhysicalStock, 2),
                'total_reserved_stock' => round($totalReservedStock, 2),
                'total_available_stock' => round($totalAvailableStock, 2),
                'in_stock_count' => $inStockCount,
                'low_stock_count' => $lowStockCount,
                'out_of_stock_count' => $outOfStockCount,
                'expiring_batches_count' => $expiringBatchesCount,
                'total_stock_value' => round($totalStockValue, 2),
            ]
        ]);
    }

    /**
     * List batches with expiry dates.
     */
    public function batches(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $query = InventoryBatch::where('store_id', $store->id)
            ->with(['product', 'variant', 'storeProduct']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->boolean('expiring_soon')) {
            $query->expiringSoon((int) $request->input('days', 30));
        }

        if ($request->boolean('expired')) {
            $query->expired();
        }

        $batches = $query->orderBy('expiry_date', 'asc')
            ->paginate($request->input('per_page', 20));

        return response()->json([
            'success' => true,
            'data' => $batches
        ]);
    }

    /**
     * Immutable inventory movement ledger.
     */
    public function movements(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $query = InventoryMovement::where('store_id', $store->id)
            ->with(['storeProduct.product', 'user', 'batch']);

        if ($request->filled('movement_type')) {
            $query->where('movement_type', $request->movement_type);
        }

        if ($request->filled('store_product_id')) {
            $query->where('store_product_id', $request->store_product_id);
        }

        $movements = $query->orderBy('created_at', 'desc')
            ->paginate($request->input('per_page', 25));

        return response()->json([
            'success' => true,
            'data' => $movements
        ]);
    }

    /**
     * Low stock alerts.
     */
    public function lowStock(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $items = StoreProduct::where('store_id', $store->id)
            ->with(['product.category', 'product.brand', 'variant'])
            ->where(function ($q) {
                $q->whereColumn('physical_stock', '<=', 'low_stock_threshold')
                  ->orWhere('stock_status', 'low_stock')
                  ->orWhere('stock_status', 'out_of_stock');
            })
            ->orderBy('physical_stock', 'asc')
            ->paginate($request->input('per_page', 20));

        return response()->json([
            'success' => true,
            'data' => $items
        ]);
    }

    /**
     * Record stock adjustment (damages, expiry write-off, count corrections).
     */
    public function adjust(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $validated = $request->validate([
            'store_product_id' => 'required|exists:store_products,id',
            'quantity_adjusted' => 'required|numeric',
            'adjustment_type' => 'required|in:opening_stock,damaged,expired,audit_reconciliation,returned_by_customer,returned_to_supplier,theft_or_loss,correction',
            'reason' => 'required|string|max:255',
            'batch_id' => 'nullable|exists:inventory_batches,id',
            'unit_cost' => 'nullable|numeric|min:0',
        ]);

        $storeProduct = StoreProduct::where('id', $validated['store_product_id'])
            ->where('store_id', $store->id)
            ->firstOrFail();

        $adj = $this->inventoryService->adjustStock(
            $storeProduct,
            (float) $validated['quantity_adjusted'],
            $validated['adjustment_type'],
            $validated['reason'],
            $request->user()->id,
            $validated['batch_id'] ?? null,
            (float) ($validated['unit_cost'] ?? 0.00)
        );

        AuditLog::record('inventory.adjusted', $adj);

        return response()->json([
            'success' => true,
            'message' => 'Stock adjustment recorded successfully in inventory ledger.',
            'data' => [
                'adjustment' => $adj,
                'store_product' => $storeProduct->fresh(),
            ]
        ], 201);
    }

    /**
     * Inter-branch stock transfer.
     */
    public function transfer(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $validated = $request->validate([
            'source_store_product_id' => 'required|exists:store_products,id',
            'dest_store_product_id' => 'required|exists:store_products,id',
            'quantity' => 'required|numeric|min:0.01',
            'reason' => 'nullable|string|max:255',
        ]);

        $source = StoreProduct::where('id', $validated['source_store_product_id'])
            ->where('store_id', $store->id)
            ->firstOrFail();

        $dest = StoreProduct::where('id', $validated['dest_store_product_id'])
            ->where('store_id', $store->id)
            ->firstOrFail();

        $this->inventoryService->transferStockBetweenBranches(
            $source,
            $dest,
            (float) $validated['quantity'],
            $request->user()->id,
            $validated['reason'] ?? 'Inter-branch inventory transfer'
        );

        return response()->json([
            'success' => true,
            'message' => 'Stock transferred between branches successfully.'
        ]);
    }
}
