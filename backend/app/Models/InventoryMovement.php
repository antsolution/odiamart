<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class InventoryMovement extends Model
{
    use HasFactory;

    protected $table = 'inventory_movements';

    protected $fillable = [
        'uuid',
        'store_id',
        'branch_id',
        'store_product_id',
        'batch_id',
        'movement_type',
        'quantity',
        'direction',
        'physical_stock_before',
        'physical_stock_after',
        'reserved_stock_before',
        'reserved_stock_after',
        'available_stock_before',
        'available_stock_after',
        'unit_cost',
        'reference_type',
        'reference_id',
        'user_id',
        'notes',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'physical_stock_before' => 'decimal:2',
        'physical_stock_after' => 'decimal:2',
        'reserved_stock_before' => 'decimal:2',
        'reserved_stock_after' => 'decimal:2',
        'available_stock_before' => 'decimal:2',
        'available_stock_after' => 'decimal:2',
        'unit_cost' => 'decimal:2',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($movement) {
            if (empty($movement->uuid)) {
                $movement->uuid = (string) Str::uuid();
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

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
