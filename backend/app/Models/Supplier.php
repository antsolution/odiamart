<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Supplier extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'suppliers';

    protected $fillable = [
        'uuid',
        'store_id',
        'name',
        'contact_person',
        'phone',
        'email',
        'address',
        'city',
        'district',
        'state',
        'pincode',
        'gstin',
        'pan_number',
        'fssai_number',
        'payment_terms_days',
        'bank_name',
        'bank_account_number',
        'bank_ifsc',
        'outstanding_balance',
        'is_active',
    ];

    protected $casts = [
        'payment_terms_days' => 'integer',
        'outstanding_balance' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($supplier) {
            if (empty($supplier->uuid)) {
                $supplier->uuid = (string) Str::uuid();
            }
        });
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function purchaseOrders(): HasMany
    {
        return $this->hasMany(PurchaseOrder::class);
    }

    public function goodsReceipts(): HasMany
    {
        return $this->hasMany(GoodsReceipt::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
