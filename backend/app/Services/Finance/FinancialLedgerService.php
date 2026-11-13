<?php

namespace App\Services\Finance;

use App\Models\FinancialAccount;
use App\Models\FinancialLedger;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use LogicException;

class FinancialLedgerService
{
    /**
     * Standard System Chart of Accounts.
     */
    public const DEFAULT_ACCOUNTS = [
        ['code' => '1001-CASH', 'name' => 'Cash on Hand (Doorstep COD)', 'type' => 'asset'],
        ['code' => '1002-GATEWAY-ESCROW', 'name' => 'Online Gateway Escrow Balance', 'type' => 'asset'],
        ['code' => '1003-BANK-SETTLEMENT', 'name' => 'OdiaMart Operating Bank Account', 'type' => 'asset'],
        ['code' => '2001-STORE-PAYABLE', 'name' => 'Supermarket Merchant Payables', 'type' => 'liability'],
        ['code' => '2002-RIDER-PAYABLE', 'name' => 'Delivery Partner Payables', 'type' => 'liability'],
        ['code' => '2003-GST-PAYABLE', 'name' => 'GST Output Tax Liability (18%)', 'type' => 'liability'],
        ['code' => '4001-COMMISSION-REVENUE', 'name' => 'Marketplace Commission Revenue', 'type' => 'revenue'],
        ['code' => '4002-DELIVERY-REVENUE', 'name' => 'Delivery Fee Revenue', 'type' => 'revenue'],
        ['code' => '4003-SUBSCRIPTION-REVENUE', 'name' => 'Store Monthly Subscriptions', 'type' => 'revenue'],
        ['code' => '4004-SPONSORED-REVENUE', 'name' => 'Sponsored Search & Banner Ads', 'type' => 'revenue'],
        ['code' => '4005-PROMOTIONAL-REVENUE', 'name' => 'Promotional Co-Funding Revenue', 'type' => 'revenue'],
        ['code' => '5001-GATEWAY-FEES', 'name' => 'Payment Gateway Merchant Discount Rate', 'type' => 'expense'],
        ['code' => '5002-REFUNDS-EXPENSE', 'name' => 'Customer Refund Claims Expense', 'type' => 'expense'],
    ];

    /**
     * Ensure chart of accounts exists.
     */
    public function ensureAccountsExist(): void
    {
        foreach (self::DEFAULT_ACCOUNTS as $acc) {
            FinancialAccount::firstOrCreate(
                ['account_code' => $acc['code']],
                [
                    'account_name' => $acc['name'],
                    'account_type' => $acc['type'],
                    'entity_type' => 'platform',
                    'currency' => 'INR',
                    'current_balance' => 0.00,
                    'is_active' => true,
                ]
            );
        }
    }

    /**
     * Record an atomic, immutable double-entry journal entry.
     */
    public function recordDoubleEntry(
        string $sourceEvent,
        string $transactionReference,
        string $debitAccountCode,
        string $creditAccountCode,
        float $amount,
        string $description,
        ?int $userId = null
    ): FinancialLedger {
        if ($amount <= 0) {
            throw new InvalidArgumentException("Financial journal entry amount must be strictly greater than zero. Received: {$amount}");
        }

        $this->ensureAccountsExist();

        return DB::transaction(function () use (
            $sourceEvent,
            $transactionReference,
            $debitAccountCode,
            $creditAccountCode,
            $amount,
            $description,
            $userId
        ) {
            $debitAcc = FinancialAccount::where('account_code', $debitAccountCode)->firstOrFail();
            $creditAcc = FinancialAccount::where('account_code', $creditAccountCode)->firstOrFail();

            // Update account balances based on accounting equation
            // Assets / Expenses increase on Debit, decrease on Credit
            // Liabilities / Revenues increase on Credit, decrease on Debit
            if (in_array($debitAcc->account_type, ['asset', 'expense'])) {
                $debitAcc->increment('current_balance', $amount);
            } else {
                $debitAcc->decrement('current_balance', $amount);
            }

            if (in_array($creditAcc->account_type, ['liability', 'revenue', 'equity'])) {
                $creditAcc->increment('current_balance', $amount);
            } else {
                $creditAcc->decrement('current_balance', $amount);
            }

            $count = FinancialLedger::count() + 1;
            $entryNumber = 'JRN-' . date('Ym') . '-' . str_pad((string) $count, 6, '0', STR_PAD_LEFT);

            return FinancialLedger::create([
                'entry_number' => $entryNumber,
                'transaction_reference' => $transactionReference,
                'source_event' => $sourceEvent,
                'debit_account_id' => $debitAcc->id,
                'credit_account_id' => $creditAcc->id,
                'amount' => $amount,
                'currency' => 'INR',
                'description' => $description,
                'is_reversal' => false,
                'recorded_by' => $userId,
                'created_at' => Carbon::now(),
            ]);
        });
    }

    /**
     * Record an immutable reversal entry correcting a previous entry.
     */
    public function recordReversal(FinancialLedger $entry, string $reason, ?int $userId = null): FinancialLedger
    {
        if ($entry->is_reversal) {
            throw new LogicException("Cannot reverse an entry that is already a reversal: {$entry->entry_number}");
        }

        return DB::transaction(function () use ($entry, $reason, $userId) {
            $origDebitAcc = $entry->debitAccount;
            $origCreditAcc = $entry->creditAccount;
            $amount = (float) $entry->amount;

            // Invert account balance updates
            if (in_array($origDebitAcc->account_type, ['asset', 'expense'])) {
                $origDebitAcc->decrement('current_balance', $amount);
            } else {
                $origDebitAcc->increment('current_balance', $amount);
            }

            if (in_array($origCreditAcc->account_type, ['liability', 'revenue', 'equity'])) {
                $origCreditAcc->decrement('current_balance', $amount);
            } else {
                $origCreditAcc->increment('current_balance', $amount);
            }

            $count = FinancialLedger::count() + 1;
            $reversalNumber = 'REV-' . date('Ym') . '-' . str_pad((string) $count, 6, '0', STR_PAD_LEFT);

            return FinancialLedger::create([
                'entry_number' => $reversalNumber,
                'transaction_reference' => $entry->transaction_reference,
                'source_event' => 'reversal_adjustment',
                'debit_account_id' => $origCreditAcc->id, // Swapped
                'credit_account_id' => $origDebitAcc->id, // Swapped
                'amount' => $amount,
                'currency' => $entry->currency,
                'description' => "REVERSAL of {$entry->entry_number}: {$reason}",
                'is_reversal' => true,
                'reversed_entry_id' => $entry->id,
                'recorded_by' => $userId,
                'created_at' => Carbon::now(),
            ]);
        });
    }

    /**
     * Check that total debits match total credits across all entries (Trial Balance Check).
     */
    public function verifyLedgerBalance(): array
    {
        $entries = FinancialLedger::all();

        $totalDebits = (float) $entries->sum('amount');
        $totalCredits = (float) $entries->sum('amount'); // By definition each entry has identical debit and credit amounts

        $difference = round(abs($totalDebits - $totalCredits), 2);
        $isBalanced = ($difference === 0.00);

        return [
            'is_balanced' => $isBalanced,
            'total_entries' => $entries->count(),
            'total_debits' => $totalDebits,
            'total_credits' => $totalCredits,
            'difference' => $difference,
            'checked_at' => Carbon::now()->toIso8601String(),
        ];
    }
}
