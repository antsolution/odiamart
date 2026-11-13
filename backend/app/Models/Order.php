<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'uuid',
        'order_number',
        'customer_id',
        'store_id',
        'branch_id',
        'delivery_address_id',
        'customer_name',
        'customer_phone',
        'delivery_address_snapshot',
        'delivery_pincode',
        'status',
        'payment_method',
        'payment_status',
        'payment_reference',
        'subtotal',
        'delivery_fee',
        'packaging_fee',
        'tax_amount',
        'discount_amount',
        'coupon_code',
        'tip_amount',
        'total_amount',
        'delivery_otp',
        'estimated_delivery_minutes',
        'special_instructions',
        'cancellation_reason',
        'placed_at',
        'confirmed_at',
        'delivered_at',
        'cancelled_at',
    ];

    protected $casts = [
        'delivery_address_snapshot' => 'array',
        'subtotal' => 'decimal:2',
        'delivery_fee' => 'decimal:2',
        'packaging_fee' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'tip_amount' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'estimated_delivery_minutes' => 'integer',
        'placed_at' => 'datetime',
        'confirmed_at' => 'datetime',
        'delivered_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($order) {
            if (empty($order->uuid)) {
                $order->uuid = (string) Str::uuid();
            }
            if (empty($order->order_number)) {
                $order->order_number = 'OM-ORD-' . date('Ymd') . '-' . strtoupper(Str::random(6));
            }
            if (empty($order->delivery_otp)) {
                $order->delivery_otp = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            }
        });
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'store_id');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(StoreBranch::class, 'branch_id');
    }

    public function deliveryAddress(): BelongsTo
    {
        return $this->belongsTo(UserAddress::class, 'delivery_address_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class, 'order_id');
    }

    public function statusLogs(): HasMany
    {
        return $this->hasMany(OrderStatusLog::class, 'order_id')->orderBy('created_at', 'asc');
    }
}
