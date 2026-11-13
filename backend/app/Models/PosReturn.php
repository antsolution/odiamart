<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class PosReturn extends Model
{
    use HasFactory;

    protected $table = 'pos_returns';

    protected $fillable = [
        'uuid',
        'return_number',
        'pos_sale_id',
        'store_id',
        'branch_id',
        'pos_shift_id',
        'cashier_user_id',
        'total_refund_amount',
        'refund_payment_method',
        'reason',
        'restock_inventory',
    ];

    protected $casts = [
        'total_refund_amount' => 'decimal:2',
        'restock_inventory' => 'boolean',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($ret) {
            if (empty($ret->uuid)) {
                $ret->uuid = (string) Str::uuid();
            }
            if (empty($ret->return_number)) {
                $ret->return_number = 'RET-' . date('Ymd') . '-' . strtoupper(Str::random(6));
            }
        });
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(PosSale::class, 'pos_sale_id');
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

    public function items(): HasMany
    {
        return $this->hasMany(PosReturnItem::class, 'pos_return_id');
    }
}
