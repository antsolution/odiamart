<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\InventoryMovement;
use App\Models\StockAdjustment;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminInventoryController extends Controller
{
    /**
     * Marketplace-wide inventory overview.
     */
    public function overview(Request $request): JsonResponse
    {
        $totalStores = Store::approved()->count();
        $totalListedItems = StoreProduct::count();
        $totalPhysicalUnits = StoreProduct::sum('physical_stock');
        $totalReservedUnits = StoreProduct::sum('reserved_stock');
        $totalAvailableUnits = round(max(0, $totalPhysicalUnits - $totalReservedUnits), 2);

        // Platform-wide inventory retail value
        $allStoreProducts = StoreProduct::select('physical_stock', 'selling_price')->get();
        $totalMarketplaceValue = $allStoreProducts->reduce(function ($carry, $p) {
            return $carry + ((float) $p->physical_stock * (float) $p->selling_price);
        }, 0.00);

        // Near-expiry batches
        $expiringBatchesCount = InventoryBatch::expiringSoon(30)->count();

        // Out of stock listings
        $outOfStockCount = StoreProduct::where('physical_stock', '<=', 0)
            ->orWhere('stock_status', 'out_of_stock')
            ->count();

        return response()->json([
            'success' => true,
            'data' => [
                'total_supermarkets' => $totalStores,
                'total_listed_skus' => $totalListedItems,
                'total_physical_units' => round($totalPhysicalUnits, 2),
                'total_reserved_units' => round($totalReservedUnits, 2),
                'total_available_units' => round($totalAvailableUnits, 2),
                'total_marketplace_value' => round($totalMarketplaceValue, 2),
                'expiring_batches_count' => $expiringBatchesCount,
                'out_of_stock_count' => $outOfStockCount,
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
            ->take(15)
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
            ->take(15)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'expiring_batches' => $expiringBatches,
                'store_stock_health' => $stores,
                'recent_loss_adjustments' => $recentAdjustments,
            ]
        ]);
    }
}
