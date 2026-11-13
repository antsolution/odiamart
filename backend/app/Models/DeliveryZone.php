<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class DeliveryZone extends Model
{
    use HasFactory;

    protected $table = 'delivery_zones';

    protected $fillable = [
        'uuid',
        'branch_id',
        'name',
        'max_delivery_distance_km',
        'base_delivery_fee',
        'free_delivery_threshold',
        'estimated_delivery_minutes_min',
        'estimated_delivery_minutes_max',
        'is_active',
    ];

    protected $casts = [
        'max_delivery_distance_km' => 'decimal:1',
        'base_delivery_fee' => 'decimal:2',
        'free_delivery_threshold' => 'decimal:2',
        'estimated_delivery_minutes_min' => 'integer',
        'estimated_delivery_minutes_max' => 'integer',
        'is_active' => 'boolean',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($zone) {
            if (empty($zone->uuid)) {
                $zone->uuid = (string) Str::uuid();
            }
        });
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(StoreBranch::class, 'branch_id');
    }

    public function pincodes(): HasMany
    {
        return $this->hasMany(DeliveryZonePincode::class, 'delivery_zone_id');
    }
}
