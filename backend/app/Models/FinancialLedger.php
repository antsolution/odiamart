<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use LogicException;

class FinancialLedger extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $table = 'financial_ledger';

    protected $fillable = [
        'entry_number',
        'transaction_reference',
        'source_event',
        'debit_account_id',
        'credit_account_id',
        'amount',
        'currency',
        'description',
        'is_reversal',
        'reversed_entry_id',
        'recorded_by',
        'created_at',
    ];

    protected $casts = [
        'amount' => 'float',
        'is_reversal' => 'boolean',
        'created_at' => 'datetime',
    ];

    protected static function boot()
    {
        parent::boot();

        // Enforce strict immutability
        static::updating(function () {
            throw new LogicException('Financial ledger entries are strictly immutable and cannot be updated. Use a reversal entry instead.');
        });

        static::deleting(function () {
            throw new LogicException('Financial ledger entries are strictly immutable and cannot be deleted.');
        });
    }

    public function debitAccount(): BelongsTo
    {
        return $this->belongsTo(FinancialAccount::class, 'debit_account_id');
    }

    public function creditAccount(): BelongsTo
    {
        return $this->belongsTo(FinancialAccount::class, 'credit_account_id');
    }

    public function reversedEntry(): BelongsTo
    {
        return $this->belongsTo(self::class, 'reversed_entry_id');
    }

    public function recordedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
