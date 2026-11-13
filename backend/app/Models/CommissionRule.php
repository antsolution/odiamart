<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CommissionRule extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'store_id',
        'category_id',
        'product_id',
        'rate_type',
        'commission_percentage',
        'fixed_commission_amount',
        'min_commission_amount',
        'max_commission_amount',
        'priority',
        'effective_from',
        'effective_to',
        'is_active',
    ];

    protected $casts = [
        'commission_percentage' => 'float',
        'fixed_commission_amount' => 'float',
        'min_commission_amount' => 'float',
        'max_commission_amount' => 'float',
        'priority' => 'integer',
        'effective_from' => 'datetime',
        'effective_to' => 'datetime',
        'is_active' => 'boolean',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function settlementItems(): HasMany
    {
        return $this->hasMany(SettlementItem::class);
    }

    /**
     * Calculate commission for a given item sales amount.
     */
    public function calculateCommission(float $amount): float
    {
        $commission = 0.00;

        if ($this->rate_type === 'percentage') {
            $commission = ($amount * ($this->commission_percentage / 100.0));
        } elseif ($this->rate_type === 'fixed') {
            $commission = $this->fixed_commission_amount;
        } elseif ($this->rate_type === 'hybrid') {
            $commission = ($amount * ($this->commission_percentage / 100.0)) + $this->fixed_commission_amount;
        }

        if ($this->min_commission_amount !== null) {
            $commission = max($commission, $this->min_commission_amount);
        }
        if ($this->max_commission_amount !== null) {
            $commission = min($commission, $this->max_commission_amount);
        }

        return round(max(0.00, $commission), 2);
    }
}
