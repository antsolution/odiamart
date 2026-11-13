<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiderAvailability extends Model
{
    use HasFactory;

    protected $table = 'rider_availability';

    protected $fillable = [
        'delivery_partner_id',
        'is_online',
        'latitude',
        'longitude',
        'started_at',
        'ended_at',
        'battery_percentage',
        'app_version',
    ];

    protected $casts = [
        'is_online' => 'boolean',
        'latitude' => 'float',
        'longitude' => 'float',
        'started_at' => 'datetime',
        'ended_at' => 'datetime',
        'battery_percentage' => 'integer',
    ];

    public function deliveryPartner(): BelongsTo
    {
        return $this->belongsTo(DeliveryPartner::class);
    }
}
