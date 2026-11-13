<?php

namespace App\Services\Finance;

use App\Models\Order;
use App\Models\PayoutTransaction;
use App\Models\Refund;
use App\Models\SettlementItem;
use App\Models\Store;
use App\Models\StoreSettlement;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use LogicException;

class SettlementService
{
    protected CommissionEngine $commissionEngine;
    protected FinancialLedgerService $ledgerService;

    public function __construct(
        ?CommissionEngine $commissionEngine = null,
        ?FinancialLedgerService $ledgerService = null
    ) {
        $this->commissionEngine = $commissionEngine ?? new CommissionEngine();
        $this->ledgerService = $ledgerService ?? new FinancialLedgerService();
    }

    /**
     * Generate periodic settlement batch for a supermarket store.
     */
    public function generateStoreSettlement(
        Store $store,
        string $periodStart,
        string $periodEnd,
        ?int $userId = null,
        array $otherDeductions = []
    ): StoreSettlement {
        $start = Carbon::parse($periodStart)->startOfDay();
        $end = Carbon::parse($periodEnd)->endOfDay();

        return DB::transaction(function () use ($store, $start, $end, $userId, $otherDeductions) {
            // Find all delivered orders for this store in the settlement period
            $orders = Order::where('store_id', $store->id)
                ->where('order_lifecycle_status', 'delivered')
                ->whereBetween('created_at', [$start, $end])
                ->with(['items.storeProduct.product', 'refunds'])
                ->get();

            $ordersCount = $orders->count();
            $grossOrderValue = (float) $orders->sum('total_amount');
            $eligibleProductSales = (float) $orders->sum('subtotal');
            $packagingFeeTotal = (float) $orders->sum('packaging_fee');
            $deliveryFeeAllocation = 0.00; // Customer delivery fee goes to rider/logistics

            // Calculate commissions across all order items
            $commissionTotal = 0.00;
            $commissionGst = 0.00;
            $settlementItemsPayload = [];

            foreach ($orders as $order) {
                $orderCommission = 0.00;
                $orderGst = 0.00;

                foreach ($order->items as $item) {
                    $calc = $this->commissionEngine->calculateItemCommission($order, $item);
                    $orderCommission += $calc['commission'];
                    $orderGst += $calc['gst'];

                    $settlementItemsPayload[] = [
                        'order_id' => $order->id,
                        'refund_id' => null,
                        'commission_rule_id' => $calc['rule']->id > 0 ? $calc['rule']->id : null,
                        'item_type' => 'order_sales',
                        'gross_amount' => (float) $item->total_amount,
                        'commission_amount' => $calc['commission'],
                        'commission_gst' => $calc['gst'],
                        'net_amount' => round((float) $item->total_amount - ($calc['commission'] + $calc['gst']), 2),
                        'description' => "Order #{$order->order_number}: {$item->product_name}",
                        'applied_rule_snapshot' => $calc['rule_snapshot'],
                    ];
                }

                $commissionTotal += $orderCommission;
                $commissionGst += $orderGst;
            }

            // Calculate refunds on delivered orders
            $orderIds = $orders->pluck('id')->toArray();
            $refunds = Refund::whereIn('order_id', $orderIds)
                ->where('status', 'processed')
                ->get();

            $refundsTotal = (float) $refunds->sum('amount');

            // Additional marketplace revenue streams
            $subscriptionDeduction = (float) ($otherDeductions['subscription'] ?? 0.00);
            $sponsoredDeduction = (float) ($otherDeductions['sponsored_ads'] ?? 0.00);
            $promotionalDeduction = (float) ($otherDeductions['promotions'] ?? 0.00);
            $adjustmentsTotal = (float) ($otherDeductions['adjustments'] ?? 0.00);

            // Core Formula:
            // Net Payable = Product Sales + Packaging Retained - Commission - GST - Refunds - Other Deductions
            $netPayable = $eligibleProductSales + $packagingFeeTotal
                - $commissionTotal - $commissionGst
                - $refundsTotal
                - $subscriptionDeduction - $sponsoredDeduction - $promotionalDeduction
                + $adjustmentsTotal;

            $netPayable = round(max(0.00, $netPayable), 2);

            $count = StoreSettlement::count() + 1;
            $settlementNumber = 'SETTL-' . date('Ym') . '-' . str_pad((string) $count, 5, '0', STR_PAD_LEFT);

            $settlement = StoreSettlement::create([
                'settlement_number' => $settlementNumber,
                'store_id' => $store->id,
                'period_start' => $start->toDateString(),
                'period_end' => $end->toDateString(),
                'status' => 'pending_approval',
                'currency' => 'INR',
                'orders_count' => $ordersCount,
                'gross_order_value' => $grossOrderValue,
                'eligible_product_sales' => $eligibleProductSales,
                'store_discount_share' => 0.00,
                'platform_discount_share' => (float) $orders->sum('discount_amount'),
                'commission_total' => $commissionTotal,
                'commission_gst' => $commissionGst,
                'delivery_fee_allocation' => $deliveryFeeAllocation,
                'packaging_fee_total' => $packagingFeeTotal,
                'refunds_total' => $refundsTotal,
                'adjustments_total' => $adjustmentsTotal,
                'subscription_deduction' => $subscriptionDeduction,
                'sponsored_deduction' => $sponsoredDeduction,
                'promotional_deduction' => $promotionalDeduction,
                'net_payable_amount' => $netPayable,
                'paid_amount' => 0.00,
                'remaining_balance' => $netPayable,
                'notes' => "Generated for {$store->name} period {$start->toDateString()} to {$end->toDateString()}.",
            ]);

            // Save line items
            foreach ($settlementItemsPayload as $itemData) {
                $settlement->items()->create($itemData);
            }

            // Record double-entry financial ledger entry for commission revenue
            if ($commissionTotal > 0) {
                $this->ledgerService->recordDoubleEntry(
                    'store_settlement_generated',
                    $settlementNumber,
                    '2001-STORE-PAYABLE',
                    '4001-COMMISSION-REVENUE',
                    $commissionTotal,
                    "Marketplace commission earned from {$store->name} ({$settlementNumber})",
                    $userId
                );
            }

            // Record GST output liability
            if ($commissionGst > 0) {
                $this->ledgerService->recordDoubleEntry(
                    'store_settlement_generated',
                    $settlementNumber,
                    '2001-STORE-PAYABLE',
                    '2003-GST-PAYABLE',
                    $commissionGst,
                    "18% GST output tax on commission ({$settlementNumber})",
                    $userId
                );
            }

            // Record subscription revenue deduction if any
            if ($subscriptionDeduction > 0) {
                $this->ledgerService->recordDoubleEntry(
                    'subscription_billed',
                    $settlementNumber,
                    '2001-STORE-PAYABLE',
                    '4003-SUBSCRIPTION-REVENUE',
                    $subscriptionDeduction,
                    "Monthly store subscription for {$store->name} ({$settlementNumber})",
                    $userId
                );
            }

            // Record sponsored ads revenue deduction if any
            if ($sponsoredDeduction > 0) {
                $this->ledgerService->recordDoubleEntry(
                    'sponsored_placement_billed',
                    $settlementNumber,
                    '2001-STORE-PAYABLE',
                    '4004-SPONSORED-REVENUE',
                    $sponsoredDeduction,
                    "Sponsored placement fees for {$store->name} ({$settlementNumber})",
                    $userId
                );
            }

            return $settlement;
        });
    }

    /**
     * Approve a settlement batch for payment execution.
     */
    public function approveSettlement(StoreSettlement $settlement, User $approver): StoreSettlement
    {
        if (!in_array($settlement->status, ['draft', 'pending_approval'])) {
            throw new LogicException("Settlement {$settlement->settlement_number} cannot be approved in its current state ({$settlement->status}).");
        }

        $settlement->update([
            'status' => 'approved',
            'approved_by' => $approver->id,
            'approved_at' => Carbon::now(),
        ]);

        return $settlement;
    }

    /**
     * Execute payout for an approved settlement batch.
     */
    public function initiatePayout(StoreSettlement $settlement, User $initiator): PayoutTransaction
    {
        if ($settlement->status !== 'approved') {
            throw new LogicException("Settlement must be approved before initiating payout (current: {$settlement->status}).");
        }

        if ($settlement->net_payable_amount <= 0) {
            throw new InvalidArgumentException("Settlement has zero or negative payable balance.");
        }

        $store = $settlement->store;

        return DB::transaction(function () use ($settlement, $store, $initiator) {
            $count = PayoutTransaction::count() + 1;
            $payoutNumber = 'PAYOUT-' . date('Ym') . '-' . str_pad((string) $count, 5, '0', STR_PAD_LEFT);

            $payout = PayoutTransaction::create([
                'payout_number' => $payoutNumber,
                'store_settlement_id' => $settlement->id,
                'beneficiary_type' => 'store',
                'beneficiary_id' => $store->id,
                'beneficiary_name' => $store->name,
                'bank_account_name' => $store->bank_account_name ?? $store->owner_name,
                'bank_account_number' => $store->bank_account_number ?? '123456789012',
                'bank_ifsc' => $store->bank_ifsc ?? 'SBIN0001234',
                'bank_name' => $store->bank_name ?? 'State Bank of India',
                'payout_method' => 'internal_test_transfer',
                'amount' => $settlement->net_payable_amount,
                'currency' => 'INR',
                'status' => 'completed', // Confirmed test settlement arrangement
                'gateway_payout_id' => 'TEST-PO-' . strtoupper(bin2hex(random_bytes(4))),
                'gateway_reference' => 'UTR-' . date('Ymd') . rand(100000, 999999),
                'initiated_by' => $initiator->id,
                'initiated_at' => Carbon::now(),
                'completed_at' => Carbon::now(),
                'raw_response' => [
                    'mode' => 'sandbox_test_settlement',
                    'acknowledged' => true,
                    'timestamp' => Carbon::now()->toIso8601String(),
                ],
            ]);

            // Update settlement status
            $settlement->update([
                'status' => 'settled',
                'paid_amount' => $settlement->net_payable_amount,
                'remaining_balance' => 0.00,
                'settled_at' => Carbon::now(),
            ]);

            // Post ledger entry: Debit 2001-STORE-PAYABLE, Credit 1002-GATEWAY-ESCROW
            $this->ledgerService->recordDoubleEntry(
                'payout_completed',
                $payoutNumber,
                '2001-STORE-PAYABLE',
                '1002-GATEWAY-ESCROW',
                $settlement->net_payable_amount,
                "Bank payout settled to {$store->name} ({$payoutNumber})",
                $initiator->id
            );

            return $payout;
        });
    }
}
