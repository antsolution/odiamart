<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class StockAdjustment extends Model
{
    use HasFactory;

    protected $table = 'stock_adjustments';

    protected $fillable = [
        'uuid',
        'adjustment_number',
        'store_id',
        'branch_id',
        'store_product_id',
        'batch_id',
        'adjustment_type',
        'quantity_before',
        'quantity_adjusted',
        'quantity_after',
        'unit_cost',
        'reason',
        'adjusted_by',
        'approved_by',
    ];

    protected $casts = [
        'quantity_before' => 'decimal:2',
        'quantity_adjusted' => 'decimal:2',
        'quantity_after' => 'decimal:2',
        'unit_cost' => 'decimal:2',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($adj) {
            if (empty($adj->uuid)) {
                $adj->uuid = (string) Str::uuid();
            }
            if (empty($adj->adjustment_number)) {
                $adj->adjustment_number = 'ADJ-' . date('Ym') . '-' . strtoupper(Str::random(6));
            }
        });
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(StoreBranch::class, 'branch_id');
    }

    public function storeProduct(): BelongsTo
    {
        return $this->belongsTo(StoreProduct::class);
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(InventoryBatch::class, 'batch_id');
    }

    public function adjuster(): BelongsTo
    {
        return $this->belongsTo(User::class, 'adjusted_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
