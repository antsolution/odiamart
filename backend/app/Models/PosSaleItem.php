<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class PosSaleItem extends Model
{
    use HasFactory;

    protected $table = 'pos_sale_items';

    protected $fillable = [
        'uuid',
        'pos_sale_id',
        'store_product_id',
        'product_id',
        'product_variant_id',
        'batch_id',
        'product_name',
        'product_name_or',
        'sku',
        'barcode',
        'quantity',
        'is_weight_based',
        'unit',
        'unit_price',
        'mrp',
        'discount_amount',
        'tax_rate',
        'tax_amount',
        'total_amount',
        'returned_quantity',
    ];

    protected $casts = [
        'quantity' => 'decimal:3',
        'is_weight_based' => 'boolean',
        'unit_price' => 'decimal:2',
        'mrp' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'tax_rate' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'returned_quantity' => 'decimal:3',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($item) {
            if (empty($item->uuid)) {
                $item->uuid = (string) Str::uuid();
            }
        });
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(PosSale::class, 'pos_sale_id');
    }

    public function storeProduct(): BelongsTo
    {
        return $this->belongsTo(StoreProduct::class, 'store_product_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(InventoryBatch::class, 'batch_id');
    }
}
