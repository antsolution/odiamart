<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DeliveryZonePincode extends Model
{
    use HasFactory;

    protected $table = 'delivery_zone_pincodes';

    protected $fillable = [
        'delivery_zone_id',
        'pincode',
        'locality_name',
        'is_serviceable',
    ];

    protected $casts = [
        'is_serviceable' => 'boolean',
    ];

    public function deliveryZone(): BelongsTo
    {
        return $this->belongsTo(DeliveryZone::class, 'delivery_zone_id');
    }
}
