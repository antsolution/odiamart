<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FinancialAccount extends Model
{
    use HasFactory;

    protected $fillable = [
        'account_code',
        'account_name',
        'account_type',
        'entity_type',
        'entity_id',
        'currency',
        'current_balance',
        'is_active',
    ];

    protected $casts = [
        'current_balance' => 'float',
        'is_active' => 'boolean',
    ];

    public function debitEntries(): HasMany
    {
        return $this->hasMany(FinancialLedger::class, 'debit_account_id');
    }

    public function creditEntries(): HasMany
    {
        return $this->hasMany(FinancialLedger::class, 'credit_account_id');
    }
}
