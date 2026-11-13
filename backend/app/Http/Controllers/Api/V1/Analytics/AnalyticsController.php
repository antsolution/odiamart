<?php

namespace App\Http\Controllers\Api\V1\Analytics;

use App\Http\Controllers\Controller;
use App\Services\Analytics\AdminAnalyticsService;
use App\Services\Analytics\StoreAnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    protected AdminAnalyticsService $adminAnalytics;
    protected StoreAnalyticsService $storeAnalytics;

    public function __construct(
        AdminAnalyticsService $adminAnalytics,
        StoreAnalyticsService $storeAnalytics
    ) {
        $this->adminAnalytics = $adminAnalytics;
        $this->storeAnalytics = $storeAnalytics;
    }

    /**
     * Admin overview: platform GMV, revenue, counts.
     */
    public function adminOverview(): JsonResponse
    {
        $metrics = $this->adminAnalytics->getOverviewMetrics();

        return response()->json([
            'success' => true,
            'data' => $metrics,
        ]);
    }

    /**
     * Admin: store performance rankings.
     */
    public function adminStores(Request $request): JsonResponse
    {
        $limit = (int) $request->input('limit', 10);
        $stores = $this->adminAnalytics->getStorePerformance($limit);

        return response()->json([
            'success' => true,
            'data' => $stores,
        ]);
    }

    /**
     * Admin: delivery logistics & fleet analytics.
     */
    public function adminDelivery(): JsonResponse
    {
        $deliveryStats = $this->adminAnalytics->getDeliveryPerformance();

        return response()->json([
            'success' => true,
            'data' => $deliveryStats,
        ]);
    }

    /**
     * Admin: product sales and stock status.
     */
    public function adminProducts(Request $request): JsonResponse
    {
        $limit = (int) $request->input('limit', 10);
        $productStats = $this->adminAnalytics->getProductPerformance($limit);

        return response()->json([
            'success' => true,
            'data' => $productStats,
        ]);
    }

    /**
     * Store analytics: daily, weekly, monthly, POS vs online split.
     */
    public function storeMetrics(Request $request, int $storeId): JsonResponse
    {
        $user = $request->user();

        // Check if user has permission to view this store's analytics
        if ($user && in_array($user->role, ['store_owner', 'store_manager'])) {
            $isAssigned = \Illuminate\Support\Facades\DB::table('store_staff')
                ->where('user_id', $user->id)
                ->where('store_id', $storeId)
                ->where('is_active', true)
                ->exists();

            if (!$isAssigned && $user->role !== 'super_admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthorized access to this supermarket analytics.',
                ], 403);
            }
        }

        $metrics = $this->storeAnalytics->getStoreMetrics($storeId);

        return response()->json([
            'success' => true,
            'store_id' => $storeId,
            'data' => $metrics,
        ]);
    }
}
