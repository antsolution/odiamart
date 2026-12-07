<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\InventoryBatch;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\StockAdjustment;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminInventoryController extends Controller
{
    protected InventoryService $inventoryService;

    public function __construct(InventoryService $inventoryService)
    {
        $this->inventoryService = $inventoryService;
    }

    /**
     * Marketplace-wide inventory overview.
     */
    public function overview(Request $request): JsonResponse
    {
        $totalStores = Store::approved()->count();

        // Single-pass SQL aggregation to keep memory O(1) at marketplace scale
        $agg = StoreProduct::selectRaw("
            COUNT(*) as total_listed_skus,
            COALESCE(SUM(physical_stock), 0) as total_physical_units,
            COALESCE(SUM(reserved_stock), 0) as total_reserved_units,
            COALESCE(SUM(physical_stock * selling_price), 0) as total_marketplace_value,
            COALESCE(SUM(physical_stock * mrp), 0) as total_inventory_valuation_mrp,
            COALESCE(SUM(CASE WHEN physical_stock <= 0 OR stock_status = 'out_of_stock' THEN 1 ELSE 0 END), 0) as out_of_stock_count,
            COALESCE(SUM(CASE WHEN stock_status = 'low_stock' THEN 1 ELSE 0 END), 0) as low_stock_listings
        ")->first();

        $totalListedItems = (int) ($agg->total_listed_skus ?? 0);
        $totalPhysicalUnits = (float) ($agg->total_physical_units ?? 0);
        $totalReservedUnits = (float) ($agg->total_reserved_units ?? 0);
        $totalAvailableUnits = round(max(0, $totalPhysicalUnits - $totalReservedUnits), 2);
        $totalMarketplaceValue = (float) ($agg->total_marketplace_value ?? 0);
        $totalValuationMrp = (float) ($agg->total_inventory_valuation_mrp ?? 0);
        $outOfStockCount = (int) ($agg->out_of_stock_count ?? 0);
        $lowStockCount = (int) ($agg->low_stock_listings ?? 0);

        // Near-expiry batches
        $expiringBatchesCount = InventoryBatch::expiringSoon(30)->count();
        $expiredBatchesCount = InventoryBatch::expired()->count();

        return response()->json([
            'success' => true,
            'data' => [
                'total_supermarkets' => $totalStores,
                'total_tracked_listings' => $totalListedItems,
                'total_listed_skus' => $totalListedItems,
                'total_physical_units' => round($totalPhysicalUnits, 2),
                'total_reserved_units' => round($totalReservedUnits, 2),
                'total_available_units' => round($totalAvailableUnits, 2),
                'total_marketplace_value' => round($totalMarketplaceValue, 2),
                'total_inventory_valuation_mrp' => round($totalValuationMrp, 2),
                'expiring_soon_batches' => $expiringBatchesCount,
                'expiring_batches_count' => $expiringBatchesCount,
                'expired_batches' => $expiredBatchesCount,
                'out_of_stock_count' => $outOfStockCount,
                'low_stock_listings' => $lowStockCount,
            ]
        ]);
    }

    /**
     * Exception reports: High out-of-stock stores, expiring stock, and damage adjustments.
     */
    public function exceptionReports(Request $request): JsonResponse
    {
        // 1. Expiring Batches across all supermarkets
        $expiringBatches = InventoryBatch::expiringSoon(30)
            ->with(['store', 'product', 'variant'])
            ->orderBy('expiry_date', 'asc')
            ->take(20)
            ->get();

        // 2. High Out-of-Stock Stores
        $stores = Store::approved()->withCount([
            'storeProducts as out_of_stock_count' => function ($q) {
                $q->where('physical_stock', '<=', 0)->orWhere('stock_status', 'out_of_stock');
            },
            'storeProducts as total_products_count'
        ])->get();

        // 3. Recent Damage and Expiry Write-offs
        $recentAdjustments = StockAdjustment::whereIn('adjustment_type', ['damaged', 'expired', 'theft_or_loss'])
            ->with(['store', 'storeProduct.product', 'adjuster'])
            ->orderBy('created_at', 'desc')
            ->take(20)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'expiring_batches' => $expiringBatches,
                'store_inventory_health' => $stores,
                'store_stock_health' => $stores,
                'recent_damage_and_losses' => $recentAdjustments,
                'recent_loss_adjustments' => $recentAdjustments,
            ]
        ]);
    }

    /**
     * Global Inventory Hub: Search, filter, and inspect store products across all supermarkets.
     */
    public function products(Request $request): JsonResponse
    {
        $query = StoreProduct::with([
            'store:id,name,slug,town,district',
            'branch:id,name',
            'product.category',
            'product.brand',
            'variant'
        ]);

        if ($request->filled('store_id')) {
            $query->where('store_id', $request->store_id);
        }

        if ($request->filled('stock_status') && $request->stock_status !== 'all') {
            $query->where('stock_status', $request->stock_status);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->whereHas('product', function ($pq) use ($search) {
                    $pq->where('name', 'like', "%{$search}%")
                       ->orWhere('name_or', 'like', "%{$search}%")
                       ->orWhere('sku', 'like', "%{$search}%")
                       ->orWhere('barcode', 'like', "%{$search}%");
                })->orWhereHas('store', function ($sq) use ($search) {
                    $sq->where('name', 'like', "%{$search}%")
                       ->orWhere('town', 'like', "%{$search}%");
                });
            });
        }

        $items = $query->orderBy('created_at', 'desc')->paginate($request->input('per_page', 25));

        return response()->json([
            'success' => true,
            'data' => $items,
        ]);
    }

    /**
     * Admin Global Stock Adjustment.
     */
    public function adjust(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'store_product_id' => 'required|exists:store_products,id',
            'quantity_adjusted' => 'required|numeric',
            'adjustment_type' => 'required|in:opening_stock,damaged,expired,audit_reconciliation,theft_or_loss,correction',
            'reason' => 'required|string|max:255',
        ]);

        $sp = StoreProduct::with('store')->findOrFail($validated['store_product_id']);

        $adj = $this->inventoryService->adjustStock(
            $sp,
            (float) $validated['quantity_adjusted'],
            $validated['adjustment_type'],
            'Admin Global Adjustment: ' . $validated['reason'],
            $request->user()->id,
            null,
            (float) $sp->selling_price
        );

        AuditLog::record(
            'admin.inventory.adjusted',
            $sp,
            ['old_stock' => $adj->physical_stock_before],
            ['new_stock' => $adj->physical_stock_after, 'reason' => $validated['reason']]
        );

        $prefix = (float) $adj->quantity_adjusted > 0 ? '+' : '';
        $storeName = $sp->store ? $sp->store->name : "Store #{$sp->store_id}";
        $qtyAdj = $adj->quantity_adjusted;

        return response()->json([
            'success' => true,
            'message' => "Stock successfully adjusted for {$storeName} ({$prefix}{$qtyAdj} units).",
            'data' => [
                'adjustment' => $adj,
                'store_product' => $sp->fresh(),
            ],
        ]);
    }

    /**
     * Emergency Kill-Switch: Toggle Product Visibility for a store.
     */
    public function toggleVisibility(Request $request, int $id): JsonResponse
    {
        $sp = StoreProduct::with('store', 'product')->findOrFail($id);
        $sp->is_visible = !$sp->is_visible;
        $sp->save();

        AuditLog::record('admin.inventory.visibility_toggled', $sp, [], ['is_visible' => $sp->is_visible]);

        return response()->json([
            'success' => true,
            'message' => "Product '{$sp->product->name}' visibility is now " . ($sp->is_visible ? 'ENABLED' : 'HIDDEN') . " for {$sp->store->name}.",
            'data' => $sp,
        ]);
    }

    /**
     * Broadcast a Master Catalogue product with recommended pricing to all approved stores.
     */
    public function broadcastToAllStores(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'selling_price' => 'required|numeric|min:0.01',
            'mrp' => 'required|numeric|min:0.01',
            'initial_stock' => 'nullable|numeric|min:0',
        ]);

        if ($validated['selling_price'] > $validated['mrp']) {
            return response()->json([
                'success' => false,
                'message' => 'Selling price cannot exceed Maximum Retail Price (MRP).',
            ], 422);
        }

        $product = Product::findOrFail($validated['product_id']);
        $stores = Store::approved()->get();
        $broadcastCount = 0;

        foreach ($stores as $store) {
            $branch = $store->branches()->first();
            StoreProduct::updateOrCreate(
                [
                    'store_id' => $store->id,
                    'product_id' => $product->id,
                ],
                [
                    'branch_id' => $branch?->id,
                    'selling_price' => $validated['selling_price'],
                    'mrp' => $validated['mrp'],
                    'physical_stock' => (float) ($validated['initial_stock'] ?? 0),
                    'reserved_stock' => 0,
                    'is_available' => true,
                    'is_visible' => true,
                    'stock_status' => ($validated['initial_stock'] ?? 0) > 0 ? 'in_stock' : 'out_of_stock',
                ]
            );
            $broadcastCount++;
        }

        AuditLog::record('admin.catalogue.broadcast', $product, [], [
            'stores_count' => $broadcastCount,
            'selling_price' => $validated['selling_price'],
            'mrp' => $validated['mrp'],
        ]);

        return response()->json([
            'success' => true,
            'message' => "Product '{$product->name}' successfully broadcast to {$broadcastCount} supermarkets across Odisha.",
        ]);
    }
}
