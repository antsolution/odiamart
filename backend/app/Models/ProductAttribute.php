<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class ProductAttribute extends Model
{
    use HasFactory;

    protected $table = 'product_attributes';

    protected $fillable = [
        'uuid',
        'product_id',
        'attribute_name',
        'attribute_value',
        'attribute_name_or',
        'attribute_value_or',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($attr) {
            if (empty($attr->uuid)) {
                $attr->uuid = (string) Str::uuid();
            }
        });
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }
}
