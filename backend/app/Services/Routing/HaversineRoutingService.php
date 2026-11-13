<?php

namespace App\Services\Routing;

class HaversineRoutingService implements RoutingServiceInterface
{
    // Urban road tortuosity factor (roads are rarely straight lines)
    protected const ROAD_FACTOR = 1.25;

    // Speeds in km/h for Odisha urban traffic
    protected const SPEEDS = [
        'bike' => 25.0,
        'scooter' => 25.0,
        'ev' => 24.0,
        'bicycle' => 14.0,
    ];

    public function getProviderName(): string
    {
        return 'haversine';
    }

    public function calculateDistance(float $startLat, float $startLon, float $endLat, float $endLon): float
    {
        $earthRadiusKm = 6371.0;

        $dLat = deg2rad($endLat - $startLat);
        $dLon = deg2rad($endLon - $startLon);

        $a = sin($dLat / 2) * sin($dLat / 2) +
            cos(deg2rad($startLat)) * cos(deg2rad($endLat)) *
            sin($dLon / 2) * sin($dLon / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));
        $straightLineDistance = $earthRadiusKm * $c;

        // Apply road tortuosity factor to approximate driving distance
        return round($straightLineDistance * self::ROAD_FACTOR, 2);
    }

    public function calculateDuration(float $distanceKm, string $vehicleType = 'bike'): float
    {
        $speed = self::SPEEDS[$vehicleType] ?? 25.0;
        $hours = $distanceKm / $speed;
        $minutes = $hours * 60;

        // Add 2 minutes for traffic signals and intersections
        return round(max(2.0, $minutes + 2.0), 1);
    }

    public function calculateRoute(float $startLat, float $startLon, float $endLat, float $endLon, string $vehicleType = 'bike'): RouteResult
    {
        $distance = $this->calculateDistance($startLat, $startLon, $endLat, $endLon);
        $duration = $this->calculateDuration($distance, $vehicleType);

        // Generate interpolated points between start and end for Leaflet polyline
        $steps = 5;
        $coordinates = [];
        for ($i = 0; $i <= $steps; $i++) {
            $ratio = $i / $steps;
            $lat = $startLat + ($endLat - $startLat) * $ratio;
            $lon = $startLon + ($endLon - $startLon) * $ratio;
            $coordinates[] = [$lat, $lon];
        }

        return new RouteResult($distance, $duration, $coordinates, $this->getProviderName());
    }
}
