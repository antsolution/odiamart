<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StoreSettlement extends Model
{
    use HasFactory;

    protected $fillable = [
        'settlement_number',
        'store_id',
        'period_start',
        'period_end',
        'status',
        'currency',
        'orders_count',
        'gross_order_value',
        'eligible_product_sales',
        'store_discount_share',
        'platform_discount_share',
        'commission_total',
        'commission_gst',
        'delivery_fee_allocation',
        'packaging_fee_total',
        'refunds_total',
        'adjustments_total',
        'subscription_deduction',
        'sponsored_deduction',
        'promotional_deduction',
        'net_payable_amount',
        'paid_amount',
        'remaining_balance',
        'approved_by',
        'approved_at',
        'settled_at',
        'notes',
    ];

    protected $casts = [
        'period_start' => 'date',
        'period_end' => 'date',
        'orders_count' => 'integer',
        'gross_order_value' => 'float',
        'eligible_product_sales' => 'float',
        'store_discount_share' => 'float',
        'platform_discount_share' => 'float',
        'commission_total' => 'float',
        'commission_gst' => 'float',
        'delivery_fee_allocation' => 'float',
        'packaging_fee_total' => 'float',
        'refunds_total' => 'float',
        'adjustments_total' => 'float',
        'subscription_deduction' => 'float',
        'sponsored_deduction' => 'float',
        'promotional_deduction' => 'float',
        'net_payable_amount' => 'float',
        'paid_amount' => 'float',
        'remaining_balance' => 'float',
        'approved_at' => 'datetime',
        'settled_at' => 'datetime',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(SettlementItem::class);
    }

    public function payouts(): HasMany
    {
        return $this->hasMany(PayoutTransaction::class);
    }

    public function approvedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
