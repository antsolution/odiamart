<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreOrderController extends Controller
{
    /**
     * List incoming & historical customer orders strictly for the active supermarket store.
     */
    public function index(Request $request): JsonResponse
    {
        $store = $request->attributes->get('current_store');

        if (!$store) {
            return response()->json([
                'success' => false,
                'message' => 'No active supermarket context.',
            ], 403);
        }

        $query = Order::where('store_id', $store->id)
            ->with([
                'items',
                'branch:id,name,town',
                'rider:id,name,phone',
            ])
            ->latest('created_at');

        $statusFilter = $request->query('status', 'all');
        if ($statusFilter === 'active') {
            $query->whereIn('order_lifecycle_status', [
                'placed',
                'confirmed',
                'accepted',
                'picking',
                'packed',
                'rider_assigned',
                'picked_up',
                'out_for_delivery',
            ]);
        } elseif ($statusFilter !== 'all' && !empty($statusFilter)) {
            $query->where(function ($q) use ($statusFilter) {
                $q->where('order_lifecycle_status', $statusFilter)
                  ->orWhere('status', $statusFilter);
            });
        }

        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                  ->orWhere('customer_name', 'like', "%{$search}%")
                  ->orWhere('customer_phone', 'like', "%{$search}%");
            });
        }

        $orders = $query->paginate((int) $request->query('per_page', 20));

        return response()->json([
            'success' => true,
            'data' => $orders,
        ]);
    }
}
