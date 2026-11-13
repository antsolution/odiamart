<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class PosShift extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'pos_shifts';

    protected $fillable = [
        'uuid',
        'store_id',
        'branch_id',
        'cashier_user_id',
        'shift_code',
        'opening_cash',
        'closing_cash',
        'expected_cash',
        'cash_difference',
        'total_sales_amount',
        'total_tax_amount',
        'total_discount_amount',
        'total_cash_amount',
        'total_upi_amount',
        'total_card_amount',
        'total_refunds_amount',
        'sales_count',
        'refunds_count',
        'status',
        'opening_notes',
        'closing_notes',
        'started_at',
        'ended_at',
    ];

    protected $casts = [
        'opening_cash' => 'decimal:2',
        'closing_cash' => 'decimal:2',
        'expected_cash' => 'decimal:2',
        'cash_difference' => 'decimal:2',
        'total_sales_amount' => 'decimal:2',
        'total_tax_amount' => 'decimal:2',
        'total_discount_amount' => 'decimal:2',
        'total_cash_amount' => 'decimal:2',
        'total_upi_amount' => 'decimal:2',
        'total_card_amount' => 'decimal:2',
        'total_refunds_amount' => 'decimal:2',
        'sales_count' => 'integer',
        'refunds_count' => 'integer',
        'started_at' => 'datetime',
        'ended_at' => 'datetime',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($shift) {
            if (empty($shift->uuid)) {
                $shift->uuid = (string) Str::uuid();
            }
            if (empty($shift->shift_code)) {
                $shift->shift_code = 'SHIFT-' . strtoupper(Str::random(6)) . '-' . date('Ymd');
            }
            if (empty($shift->started_at)) {
                $shift->started_at = now();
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

    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cashier_user_id');
    }

    public function sales(): HasMany
    {
        return $this->hasMany(PosSale::class, 'pos_shift_id');
    }

    public function returns(): HasMany
    {
        return $this->hasMany(PosReturn::class, 'pos_shift_id');
    }

    public function scopeOpen($query)
    {
        return $query->where('status', 'open');
    }

    public function scopeClosed($query)
    {
        return $query->where('status', 'closed');
    }
}
