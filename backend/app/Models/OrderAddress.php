<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderAddress extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'address_type',
        'recipient_name',
        'recipient_phone',
        'address_line1',
        'address_line2',
        'landmark',
        'city',
        'district',
        'state',
        'pincode',
        'latitude',
        'longitude',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
