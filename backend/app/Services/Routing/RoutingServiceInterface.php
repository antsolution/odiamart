<?php

namespace App\Services\Routing;

interface RoutingServiceInterface
{
    /**
     * Get the routing provider name.
     */
    public function getProviderName(): string;

    /**
     * Calculate route distance, duration and geometry between two points.
     */
    public function calculateRoute(float $startLat, float $startLon, float $endLat, float $endLon, string $vehicleType = 'bike'): RouteResult;

    /**
     * Calculate point-to-point road or great-circle distance in kilometers.
     */
    public function calculateDistance(float $startLat, float $startLon, float $endLat, float $endLon): float;

    /**
     * Calculate travel duration in minutes based on distance and vehicle type.
     */
    public function calculateDuration(float $distanceKm, string $vehicleType = 'bike'): float;
}
