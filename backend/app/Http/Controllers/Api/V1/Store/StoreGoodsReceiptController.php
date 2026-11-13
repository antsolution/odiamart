<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\GoodsReceipt;
use App\Models\PurchaseOrder;
use App\Models\Store;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreGoodsReceiptController extends Controller
{
    protected InventoryService $inventoryService;

    public function __construct(InventoryService $inventoryService)
    {
        $this->inventoryService = $inventoryService;
    }

    protected function getActiveStore(Request $request): Store
    {
        $storeId = $request->header('X-Store-Id') ?? $request->user()->store_id;

        if ($storeId) {
            $store = Store::where('uuid', $storeId)->orWhere('id', $storeId)->first();
            if ($store) {
                return $store;
            }
        }

        $store = Store::where('contact_email', $request->user()->email)->first();
        if ($store) {
            return $store;
        }

        $staff = \App\Models\StoreStaff::where('user_id', $request->user()->id)->first();
        if ($staff && $staff->store) {
            return $staff->store;
        }

        return Store::firstOrFail();
    }

    /**
     * List goods receipts.
     */
    public function index(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $query = GoodsReceipt::where('store_id', $store->id)
            ->with(['supplier', 'purchaseOrder', 'receiver', 'items.product']);

        $grns = $query->orderBy('created_at', 'desc')->paginate($request->input('per_page', 20));

        return response()->json([
            'success' => true,
            'data' => $grns
        ]);
    }

    /**
     * Receive goods against a purchase order.
     */
    public function store(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $validated = $request->validate([
            'purchase_order_id' => 'required|exists:purchase_orders,id',
            'invoice_number' => 'nullable|string|max:100',
            'invoice_date' => 'nullable|date',
            'invoice_amount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.purchase_order_item_id' => 'nullable|exists:purchase_order_items,id',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.product_variant_id' => 'nullable|exists:product_variants,id',
            'items.*.store_product_id' => 'required|exists:store_products,id',
            'items.*.quantity_received' => 'required|numeric|min:0.01',
            'items.*.quantity_rejected' => 'nullable|numeric|min:0',
            'items.*.unit_cost' => 'required|numeric|min:0',
            'items.*.batch_number' => 'nullable|string|max:50',
            'items.*.manufacturing_date' => 'nullable|date',
            'items.*.expiry_date' => 'nullable|date',
        ]);

        $po = PurchaseOrder::where('id', $validated['purchase_order_id'])
            ->where('store_id', $store->id)
            ->firstOrFail();

        $grn = $this->inventoryService->receiveGoods(
            $po,
            [
                'invoice_number' => $validated['invoice_number'] ?? null,
                'invoice_date' => $validated['invoice_date'] ?? null,
                'invoice_amount' => $validated['invoice_amount'] ?? null,
                'notes' => $validated['notes'] ?? null,
            ],
            $validated['items'],
            $request->user()->id
        );

        AuditLog::record('goods_receipt.created', $grn);

        return response()->json([
            'success' => true,
            'message' => 'Goods received and added to inventory ledger successfully.',
            'data' => $grn->load(['items.product', 'batches', 'supplier', 'purchaseOrder'])
        ], 201);
    }

    /**
     * Show goods receipt details.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $grn = GoodsReceipt::where('store_id', $store->id)
            ->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))
            ->with(['supplier', 'purchaseOrder', 'receiver', 'items.product', 'batches'])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $grn
        ]);
    }
}
