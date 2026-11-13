<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PayoutTransaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'payout_number',
        'store_settlement_id',
        'beneficiary_type',
        'beneficiary_id',
        'beneficiary_name',
        'bank_account_name',
        'bank_account_number',
        'bank_ifsc',
        'bank_name',
        'payout_method',
        'amount',
        'currency',
        'status',
        'gateway_payout_id',
        'gateway_reference',
        'failure_reason',
        'initiated_by',
        'initiated_at',
        'completed_at',
        'raw_response',
    ];

    protected $casts = [
        'amount' => 'float',
        'initiated_at' => 'datetime',
        'completed_at' => 'datetime',
        'raw_response' => 'array',
    ];

    public function settlement(): BelongsTo
    {
        return $this->belongsTo(StoreSettlement::class, 'store_settlement_id');
    }

    public function initiatedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'initiated_by');
    }
}
