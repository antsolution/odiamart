<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SettlementItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'store_settlement_id',
        'order_id',
        'refund_id',
        'commission_rule_id',
        'item_type',
        'gross_amount',
        'commission_amount',
        'commission_gst',
        'net_amount',
        'description',
        'applied_rule_snapshot',
    ];

    protected $casts = [
        'gross_amount' => 'float',
        'commission_amount' => 'float',
        'commission_gst' => 'float',
        'net_amount' => 'float',
        'applied_rule_snapshot' => 'array',
    ];

    public function settlement(): BelongsTo
    {
        return $this->belongsTo(StoreSettlement::class, 'store_settlement_id');
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function refund(): BelongsTo
    {
        return $this->belongsTo(Refund::class);
    }

    public function commissionRule(): BelongsTo
    {
        return $this->belongsTo(CommissionRule::class);
    }
}
