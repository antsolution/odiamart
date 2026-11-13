<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Store;
use App\Models\Supermarket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StoreController extends Controller
{
    /**
     * List verified, active supermarkets and branches available for customer ordering.
     */
    public function index(Request $request): JsonResponse
    {
        $lat = $request->input('lat');
        $lng = $request->input('lng');
        $pincode = $request->input('pincode');

        // Query approved stores from stores table
        $storeQuery = Store::approved()
            ->active()
            ->with(['branches' => function ($q) use ($pincode) {
                $q->active()->acceptingOrders()->with(['hours', 'deliveryZones.pincodes']);
                if ($pincode) {
                    $q->where(function ($sub) use ($pincode) {
                        $sub->where('pincode', $pincode)
                            ->orWhereHas('deliveryZones.pincodes', fn ($pz) => $pz->where('pincode', $pincode));
                    });
                }
            }]);

        $stores = $storeQuery->get()->filter(function ($store) {
            return $store->branches->isNotEmpty();
        })->values();

        // Calculate distance if lat and lng provided
        if ($lat && $lng) {
            $stores = $stores->map(function ($store) use ($lat, $lng) {
                $nearestBranch = $store->branches->sortBy(function ($branch) use ($lat, $lng) {
                    return $this->haversineDistance($lat, $lng, $branch->latitude, $branch->longitude);
                })->first();

                if ($nearestBranch) {
                    $store->distance_km = round($this->haversineDistance($lat, $lng, $nearestBranch->latitude, $nearestBranch->longitude), 1);
                    $store->estimated_delivery_minutes = $this->calculateDeliveryEstimate($store->distance_km);
                }
                return $store;
            })->sortBy('distance_km')->values();
        }

        // If stores table has records, return them. Otherwise fallback to supermarkets table for backwards-compatibility.
        if ($stores->isNotEmpty()) {
            return response()->json([
                'success' => true,
                'data' => $stores
            ]);
        }

        // Fallback to legacy supermarkets table
        $query = Supermarket::verified()
            ->active()
            ->with(['branches' => function ($q) use ($pincode) {
                $q->active()->acceptingOrders();
                if ($pincode) {
                    $q->where('pincode', $pincode);
                }
            }]);

        $supermarkets = $query->get()->filter(function ($store) {
            return $store->branches->isNotEmpty();
        })->values();

        return response()->json([
            'success' => true,
            'data' => $supermarkets
        ]);
    }

    /**
     * Get single verified supermarket details with branches.
     */
    public function show(string $slug): JsonResponse
    {
        $store = Store::approved()
            ->active()
            ->with(['branches' => fn ($q) => $q->active()->with(['hours', 'deliveryZones.pincodes'])])
            ->where('slug', $slug)
            ->orWhere('uuid', $slug)
            ->first();

        if ($store) {
            return response()->json([
                'success' => true,
                'data' => $store
            ]);
        }

        $supermarket = Supermarket::verified()
            ->active()
            ->with(['branches' => fn ($q) => $q->active()])
            ->where('slug', $slug)
            ->orWhere('uuid', $slug)
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $supermarket
        ]);
    }

    /**
     * Compute Haversine distance in Kilometers between two coordinates.
     */
    private function haversineDistance($lat1, $lon1, $lat2, $lon2): float
    {
        $earthRadius = 6371; // km
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);
        $a = sin($dLat / 2) * sin($dLat / 2) +
             cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
             sin($dLon / 2) * sin($dLon / 2);
        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));
        return $earthRadius * $c;
    }

    /**
     * Dynamic delivery SLA based on distance and standard prep time (Target: 20-45 mins).
     */
    private function calculateDeliveryEstimate(float $distanceKm): int
    {
        // 15 mins store packing + 3 mins per km travel
        $estimated = 15 + (int) ceil($distanceKm * 3.5);
        return max(20, min(45, $estimated));
    }
}
