<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class StoreProduct extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'store_products';

    protected $fillable = [
        'uuid',
        'store_id',
        'product_id',
        'product_variant_id',
        'branch_id',
        'selling_price',
        'mrp',
        'physical_stock',
        'reserved_stock',
        'low_stock_threshold',
        'discount_percentage',
        'store_sku',
        'store_barcode',
        'stock_status',
        'is_available',
        'is_visible',
        'is_featured',
        'custom_store_image_url',
    ];

    protected $casts = [
        'selling_price' => 'decimal:2',
        'mrp' => 'decimal:2',
        'physical_stock' => 'decimal:2',
        'reserved_stock' => 'decimal:2',
        'low_stock_threshold' => 'decimal:2',
        'discount_percentage' => 'decimal:2',
        'is_available' => 'boolean',
        'is_visible' => 'boolean',
        'is_featured' => 'boolean',
    ];

    protected $appends = ['available_stock'];

    public function getAvailableStockAttribute(): float
    {
        return round(max(0, (float) $this->physical_stock - (float) $this->reserved_stock), 2);
    }

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($item) {
            if (empty($item->uuid)) {
                $item->uuid = (string) Str::uuid();
            }
        });

        static::saving(function ($item) {
            if ($item->mrp > 0 && $item->selling_price <= $item->mrp) {
                $discount = (($item->mrp - $item->selling_price) / $item->mrp) * 100;
                $item->discount_percentage = round(max(0, $discount), 2);
            } else {
                $item->discount_percentage = 0.00;
            }
        });
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'store_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(StoreBranch::class, 'branch_id');
    }

    public function batches()
    {
        return $this->hasMany(InventoryBatch::class, 'store_product_id');
    }

    public function movements()
    {
        return $this->hasMany(InventoryMovement::class, 'store_product_id');
    }

    public function reservations()
    {
        return $this->hasMany(StockReservation::class, 'store_product_id');
    }

    public function adjustments()
    {
        return $this->hasMany(StockAdjustment::class, 'store_product_id');
    }

    public function scopeAvailable($query)
    {
        return $query->where('is_available', true);
    }

    public function scopeVisible($query)
    {
        return $query->where('is_visible', true);
    }

    public function scopeInStock($query)
    {
        return $query->where('stock_status', 'in_stock');
    }
}
