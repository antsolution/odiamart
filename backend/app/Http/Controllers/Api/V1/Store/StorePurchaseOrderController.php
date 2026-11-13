<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\Store;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StorePurchaseOrderController extends Controller
{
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
     * List purchase orders.
     */
    public function index(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $query = PurchaseOrder::where('store_id', $store->id)
            ->with(['supplier', 'branch', 'items.product']);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('supplier_id')) {
            $query->where('supplier_id', $request->supplier_id);
        }

        $pos = $query->orderBy('created_at', 'desc')->paginate($request->input('per_page', 20));

        return response()->json([
            'success' => true,
            'data' => $pos
        ]);
    }

    /**
     * Create purchase order.
     */
    public function store(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $validated = $request->validate([
            'supplier_id' => 'required|exists:suppliers,id',
            'branch_id' => 'nullable|exists:store_branches,id',
            'expected_delivery_date' => 'nullable|date',
            'notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.product_variant_id' => 'nullable|exists:product_variants,id',
            'items.*.store_product_id' => 'nullable|exists:store_products,id',
            'items.*.quantity_ordered' => 'required|numeric|min:0.01',
            'items.*.unit_cost' => 'required|numeric|min:0',
            'items.*.tax_rate' => 'nullable|numeric|min:0|max:100',
        ]);

        $po = DB::transaction(function () use ($store, $validated, $request) {
            $subtotal = 0;
            $taxAmount = 0;

            foreach ($validated['items'] as $item) {
                $qty = (float) $item['quantity_ordered'];
                $cost = (float) $item['unit_cost'];
                $taxRate = (float) ($item['tax_rate'] ?? 0.00);
                $itemSubtotal = $qty * $cost;
                $itemTax = ($itemSubtotal * $taxRate) / 100;

                $subtotal += $itemSubtotal;
                $taxAmount += $itemTax;
            }

            $grandTotal = $subtotal + $taxAmount;

            $po = PurchaseOrder::create([
                'store_id' => $store->id,
                'branch_id' => $validated['branch_id'] ?? null,
                'supplier_id' => $validated['supplier_id'],
                'status' => 'draft',
                'subtotal' => $subtotal,
                'tax_amount' => $taxAmount,
                'grand_total' => $grandTotal,
                'expected_delivery_date' => $validated['expected_delivery_date'] ?? null,
                'notes' => $validated['notes'] ?? null,
                'created_by' => $request->user()->id,
            ]);

            foreach ($validated['items'] as $item) {
                $qty = (float) $item['quantity_ordered'];
                $cost = (float) $item['unit_cost'];
                $taxRate = (float) ($item['tax_rate'] ?? 0.00);
                $itemSubtotal = $qty * $cost;
                $itemTax = ($itemSubtotal * $taxRate) / 100;

                PurchaseOrderItem::create([
                    'purchase_order_id' => $po->id,
                    'product_id' => $item['product_id'],
                    'product_variant_id' => $item['product_variant_id'] ?? null,
                    'store_product_id' => $item['store_product_id'] ?? null,
                    'quantity_ordered' => $qty,
                    'quantity_received' => 0.00,
                    'unit_cost' => $cost,
                    'tax_rate' => $taxRate,
                    'tax_amount' => $itemTax,
                    'total_cost' => $itemSubtotal + $itemTax,
                ]);
            }

            AuditLog::record('purchase_order.created', $po);

            return $po->load(['items.product', 'supplier', 'branch']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Purchase order created successfully.',
            'data' => $po
        ], 201);
    }

    /**
     * Show purchase order details.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $po = PurchaseOrder::where('store_id', $store->id)
            ->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))
            ->with(['supplier', 'branch', 'items.product', 'items.variant', 'goodsReceipts.items'])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $po
        ]);
    }

    /**
     * Approve purchase order.
     */
    public function approve(Request $request, string $id): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $po = PurchaseOrder::where('store_id', $store->id)
            ->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))
            ->firstOrFail();

        $po->update([
            'status' => 'approved',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        AuditLog::record('purchase_order.approved', $po);

        return response()->json([
            'success' => true,
            'message' => 'Purchase order approved.',
            'data' => $po
        ]);
    }

    /**
     * Cancel purchase order.
     */
    public function cancel(Request $request, string $id): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $po = PurchaseOrder::where('store_id', $store->id)
            ->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))
            ->firstOrFail();

        if (in_array($po->status, ['received', 'cancelled'])) {
            return response()->json([
                'success' => false,
                'message' => "Cannot cancel a purchase order with status '{$po->status}'."
            ], 422);
        }

        $po->update(['status' => 'cancelled']);

        AuditLog::record('purchase_order.cancelled', $po);

        return response()->json([
            'success' => true,
            'message' => 'Purchase order cancelled.',
            'data' => $po
        ]);
    }
}
