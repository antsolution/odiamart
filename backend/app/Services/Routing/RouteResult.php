<?php

namespace App\Services\Routing;

class RouteResult
{
    public function __construct(
        public readonly float $distanceKm,
        public readonly float $durationMinutes,
        public readonly array $coordinates = [],
        public readonly string $provider = 'haversine'
    ) {}

    public function toArray(): array
    {
        return [
            'distance_km' => round($this->distanceKm, 2),
            'duration_minutes' => round($this->durationMinutes, 1),
            'coordinates' => $this->coordinates,
            'provider' => $this->provider,
        ];
    }
}
