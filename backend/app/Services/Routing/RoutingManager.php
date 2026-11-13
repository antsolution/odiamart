<?php

namespace App\Services\Routing;

class RoutingManager
{
    protected array $services = [];

    public function __construct()
    {
        $this->services['haversine'] = new HaversineRoutingService();
        $this->services['osrm'] = new OsrmRoutingService();
    }

    public function getService(?string $name = null): RoutingServiceInterface
    {
        $name = $name ?? config('services.routing.default', 'haversine');
        return $this->services[$name] ?? $this->services['haversine'];
    }
}
