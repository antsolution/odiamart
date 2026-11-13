<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DeliveryPricing extends Model
{
    use HasFactory;

    protected $table = 'delivery_pricing';

    protected $fillable = [
        'city',
        'base_fare',
        'base_distance_km',
        'per_km_rate',
        'surge_multiplier',
        'night_allowance',
        'rain_allowance',
        'min_payout_guarantee',
        'currency',
        'is_active',
    ];

    protected $casts = [
        'base_fare' => 'float',
        'base_distance_km' => 'float',
        'per_km_rate' => 'float',
        'surge_multiplier' => 'float',
        'night_allowance' => 'float',
        'rain_allowance' => 'float',
        'min_payout_guarantee' => 'float',
        'is_active' => 'boolean',
    ];

    /**
     * Calculate payout for a given distance in kilometers.
     */
    public function calculatePayout(float $distanceKm): float
    {
        $fare = $this->base_fare;

        if ($distanceKm > $this->base_distance_km) {
            $extraKm = $distanceKm - $this->base_distance_km;
            $fare += ($extraKm * $this->per_km_rate);
        }

        $fare *= $this->surge_multiplier;
        $fare += $this->night_allowance;
        $fare += $this->rain_allowance;

        return round(max($fare, $this->min_payout_guarantee), 2);
    }
}
