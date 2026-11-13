<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Coupon extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'title',
        'title_or',
        'description',
        'discount_type',
        'discount_value',
        'min_order_amount',
        'max_discount_amount',
        'valid_from',
        'valid_to',
        'usage_limit',
        'used_count',
        'is_active',
        'store_id',
        'category_id',
        'per_user_limit',
        'is_free_delivery',
    ];

    protected $casts = [
        'discount_value' => 'decimal:2',
        'min_order_amount' => 'decimal:2',
        'max_discount_amount' => 'decimal:2',
        'valid_from' => 'datetime',
        'valid_to' => 'datetime',
        'usage_limit' => 'integer',
        'used_count' => 'integer',
        'is_active' => 'boolean',
        'per_user_limit' => 'integer',
        'is_free_delivery' => 'boolean',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'store_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function redemptions(): HasMany
    {
        return $this->hasMany(CouponRedemption::class, 'coupon_id');
    }

    public function isValidForAmount(float $subtotal, ?int $userId = null, ?int $storeId = null): bool
    {
        if (!$this->is_active) {
            return false;
        }

        if ($this->valid_from && now()->lt($this->valid_from)) {
            return false;
        }

        if ($this->valid_to && now()->gt($this->valid_to)) {
            return false;
        }

        if ($this->usage_limit !== null && $this->used_count >= $this->usage_limit) {
            return false;
        }

        if ($this->store_id !== null && $storeId !== null && $this->store_id !== $storeId) {
            return false;
        }

        if ($subtotal < (float)$this->min_order_amount) {
            return false;
        }

        if ($userId !== null && $this->per_user_limit !== null) {
            $userRedemptions = $this->redemptions()->where('user_id', $userId)->count();
            if ($userRedemptions >= $this->per_user_limit) {
                return false;
            }
        }

        return true;
    }

    public function calculateDiscount(float $subtotal): float
    {
        if ($this->is_free_delivery) {
            return 0.00; // Handled as shipping fee waiver
        }

        if ($this->discount_type === 'percentage') {
            $discount = ($subtotal * (float)$this->discount_value) / 100.0;
            if ($this->max_discount_amount !== null) {
                $discount = min($discount, (float)$this->max_discount_amount);
            }
            return round($discount, 2);
        }

        return min((float)$this->discount_value, $subtotal);
    }
}
