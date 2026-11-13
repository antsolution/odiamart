<?php

namespace App\Services\Delivery;

use App\Models\Branch;
use App\Models\Order;
use App\Services\Routing\RoutingManager;
use App\Services\Routing\RoutingServiceInterface;

class EtaEstimationService
{
    protected RoutingServiceInterface $routing;

    public function __construct(?RoutingServiceInterface $routing = null)
    {
        $this->routing = $routing ?? (new RoutingManager())->getService();
    }

    /**
     * Estimate complete delivery ETA for an order or prospective checkout.
     *
     * @param float $storeLat Store latitude
     * @param float $storeLon Store longitude
     * @param float $custLat Customer latitude
     * @param float $custLon Customer longitude
     * @param int $itemsCount Number of grocery items
     * @param int $activeStoreOrders Number of active orders currently being prepared at the store
     * @param int $availableNearbyRiders Number of online, verified riders near the store
     * @param int $operationalDelayMinutes Weather, festival or unexpected rush delay
     * @return array
     */
    public function estimate(
        float $storeLat,
        float $storeLon,
        float $custLat,
        float $custLon,
        int $itemsCount = 3,
        int $activeStoreOrders = 0,
        int $availableNearbyRiders = 2,
        int $operationalDelayMinutes = 0
    ): array {
        // 1. Store Preparation Time (Base 8 mins + 1 min per 4 items + rush buffer)
        $prepTime = 8.0;
        if ($itemsCount > 4) {
            $prepTime += ceil(($itemsCount - 4) / 4) * 1.5;
        }
        if ($activeStoreOrders > 5) {
            $prepTime += min(15.0, ($activeStoreOrders - 5) * 1.0);
        }

        // 2. Rider Dispatch & Travel to Store
        $dispatchTime = 4.0;
        if ($availableNearbyRiders <= 0) {
            $dispatchTime += 8.0; // Wait for rider to come online or finish another nearby order
        } elseif ($availableNearbyRiders === 1) {
            $dispatchTime += 2.0;
        }

        // 3. Routing & Transit from Store to Customer
        $route = $this->routing->calculateRoute($storeLat, $storeLon, $custLat, $custLon, 'bike');
        $distanceKm = $route->distanceKm;
        $transitTime = $route->durationMinutes;

        // 4. Handover Time (Store pickup + Customer doorstep verification)
        $handoverTime = 5.0; // 2.5 mins store + 2.5 mins doorstep

        // 5. Total Sum
        $totalRaw = $prepTime + $dispatchTime + $transitTime + $handoverTime + $operationalDelayMinutes;

        // Realistic range: e.g. calculated 27.5 min -> [25, 35] mins
        $minMinutes = (int) floor($totalRaw * 0.95);
        $maxMinutes = (int) ceil($totalRaw * 1.15);

        // OdiaMart delivery SLA target is 20-45 minutes.
        // Rule: NEVER artificially compress estimate down to 20 mins if physics/traffic doesn't support it!
        $canSupport20Minutes = ($maxMinutes <= 22);

        return [
            'estimated_minutes' => (int) round($totalRaw),
            'min_minutes' => $minMinutes,
            'max_minutes' => $maxMinutes,
            'display_eta' => "{$minMinutes}–{$maxMinutes} mins",
            'can_support_20_minutes' => $canSupport20Minutes,
            'breakdown' => [
                'prep_time_minutes' => round($prepTime, 1),
                'rider_dispatch_minutes' => round($dispatchTime, 1),
                'transit_minutes' => round($transitTime, 1),
                'handover_minutes' => round($handoverTime, 1),
                'operational_delay_minutes' => $operationalDelayMinutes,
                'distance_km' => $distanceKm,
                'routing_provider' => $route->provider,
            ],
        ];
    }
}
