<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class PosSale extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'pos_sales';

    protected $fillable = [
        'uuid',
        'invoice_number',
        'client_sale_uuid',
        'store_id',
        'branch_id',
        'pos_shift_id',
        'cashier_user_id',
        'customer_user_id',
        'customer_name',
        'customer_phone',
        'subtotal',
        'discount_type',
        'discount_value',
        'discount_amount',
        'discount_authorized_by',
        'tax_amount',
        'cgst_amount',
        'sgst_amount',
        'igst_amount',
        'rounding_adjustment',
        'total_amount',
        'payment_status',
        'sale_channel',
        'synced_at',
        'has_conflict',
        'conflict_notes',
        'notes',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'discount_value' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'cgst_amount' => 'decimal:2',
        'sgst_amount' => 'decimal:2',
        'igst_amount' => 'decimal:2',
        'rounding_adjustment' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'has_conflict' => 'boolean',
        'synced_at' => 'datetime',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($sale) {
            if (empty($sale->uuid)) {
                $sale->uuid = (string) Str::uuid();
            }
            if (empty($sale->client_sale_uuid)) {
                $sale->client_sale_uuid = (string) Str::uuid();
            }
            if (empty($sale->invoice_number)) {
                $sale->invoice_number = 'INV-' . date('Ymd') . '-' . strtoupper(Str::random(6));
            }
        });
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'store_id');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(StoreBranch::class, 'branch_id');
    }

    public function shift(): BelongsTo
    {
        return $this->belongsTo(PosShift::class, 'pos_shift_id');
    }

    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cashier_user_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_user_id');
    }

    public function discountAuthorizer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'discount_authorized_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(PosSaleItem::class, 'pos_sale_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(PosPayment::class, 'pos_sale_id');
    }

    public function returns(): HasMany
    {
        return $this->hasMany(PosReturn::class, 'pos_sale_id');
    }
}
