<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class ProductTaxRate extends Model
{
    use HasFactory;

    protected $table = 'product_tax_rates';

    protected $fillable = [
        'uuid',
        'name',
        'rate',
        'hsn_code',
        'description',
        'is_active',
    ];

    protected $casts = [
        'rate' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($taxRate) {
            if (empty($taxRate->uuid)) {
                $taxRate->uuid = (string) Str::uuid();
            }
        });
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class, 'tax_rate_id');
    }
}
