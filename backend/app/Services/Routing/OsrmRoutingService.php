<?php

namespace App\Services\Routing;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class OsrmRoutingService implements RoutingServiceInterface
{
    protected string $baseUrl;
    protected HaversineRoutingService $fallbackService;

    public function __construct(?string $baseUrl = null)
    {
        $this->baseUrl = rtrim($baseUrl ?? config('services.osrm.url', 'https://router.project-osrm.org'), '/');
        $this->fallbackService = new HaversineRoutingService();
    }

    public function getProviderName(): string
    {
        return 'osrm';
    }

    public function calculateDistance(float $startLat, float $startLon, float $endLat, float $endLon): float
    {
        $route = $this->calculateRoute($startLat, $startLon, $endLat, $endLon);
        return $route->distanceKm;
    }

    public function calculateDuration(float $distanceKm, string $vehicleType = 'bike'): float
    {
        return $this->fallbackService->calculateDuration($distanceKm, $vehicleType);
    }

    public function calculateRoute(float $startLat, float $startLon, float $endLat, float $endLon, string $vehicleType = 'bike'): RouteResult
    {
        try {
            // OSRM expects coordinates in {lon},{lat} format
            $url = "{$this->baseUrl}/route/v1/driving/{$startLon},{$startLat};{$endLon},{$endLat}?overview=full&geometries=geojson";
            $response = Http::timeout(3)->get($url);

            if ($response->successful()) {
                $data = $response->json();
                if (!empty($data['routes'][0])) {
                    $route = $data['routes'][0];
                    $distanceKm = round($route['distance'] / 1000.0, 2);
                    $durationMins = round($route['duration'] / 60.0, 1);

                    // Convert GeoJSON [lon, lat] coordinates to Leaflet [lat, lon]
                    $coordinates = [];
                    if (!empty($route['geometry']['coordinates'])) {
                        foreach ($route['geometry']['coordinates'] as $point) {
                            $coordinates[] = [$point[1], $point[0]];
                        }
                    }

                    return new RouteResult($distanceKm, $durationMins, $coordinates, 'osrm');
                }
            }
        } catch (\Throwable $e) {
            Log::warning('OSRM routing request failed, falling back to Haversine: ' . $e->getMessage());
        }

        // Graceful fallback to Haversine if external OSRM service is down or unconfigured
        return $this->fallbackService->calculateRoute($startLat, $startLon, $endLat, $endLon, $vehicleType);
    }
}
