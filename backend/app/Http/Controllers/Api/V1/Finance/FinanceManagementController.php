<?php

namespace App\Http\Controllers\Api\V1\Finance;

use App\Http\Controllers\Controller;
use App\Models\CommissionRule;
use App\Models\FinancialAccount;
use App\Models\FinancialLedger;
use App\Models\Order;
use App\Models\PayoutTransaction;
use App\Models\Refund;
use App\Models\Store;
use App\Models\StoreSettlement;
use App\Services\Finance\CommissionEngine;
use App\Services\Finance\FinancialLedgerService;
use App\Services\Finance\SettlementService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FinanceManagementController extends Controller
{
    protected CommissionEngine $commissionEngine;
    protected FinancialLedgerService $ledgerService;
    protected SettlementService $settlementService;

    public function __construct(
        CommissionEngine $commissionEngine,
        FinancialLedgerService $ledgerService,
        SettlementService $settlementService
    ) {
        $this->commissionEngine = $commissionEngine;
        $this->ledgerService = $ledgerService;
        $this->settlementService = $settlementService;
    }

    // ==========================================
    // 1. COMMISSION RULES MANAGEMENT
    // ==========================================

    public function getCommissionRules(Request $request): JsonResponse
    {
        $query = CommissionRule::with(['store', 'category', 'product']);

        if ($request->has('store_id')) {
            $query->where('store_id', $request->query('store_id'));
        }
        if ($request->has('category_id')) {
            $query->where('category_id', $request->query('category_id'));
        }
        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        $rules = $query->orderBy('priority', 'desc')->paginate(20);

        return response()->json([
            'success' => true,
            'data' => $rules,
        ]);
    }

    public function createCommissionRule(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'store_id' => 'nullable|exists:stores,id',
            'category_id' => 'nullable|exists:categories,id',
            'product_id' => 'nullable|exists:products,id',
            'rate_type' => 'required|in:percentage,fixed,hybrid',
            'commission_percentage' => 'nullable|numeric|min:0|max:100',
            'fixed_commission_amount' => 'nullable|numeric|min:0',
            'min_commission_amount' => 'nullable|numeric|min:0',
            'max_commission_amount' => 'nullable|numeric|min:0',
            'priority' => 'nullable|integer',
            'effective_from' => 'nullable|date',
            'effective_to' => 'nullable|date|after_or_equal:effective_from',
            'is_active' => 'nullable|boolean',
        ]);

        $rule = CommissionRule::create(array_merge($validated, [
            'effective_from' => $validated['effective_from'] ?? Carbon::now(),
            'is_active' => $validated['is_active'] ?? true,
        ]));

        return response()->json([
            'success' => true,
            'message' => 'Commission rule created successfully.',
            'data' => $rule,
        ], 201);
    }

    public function updateCommissionRule(Request $request, int $id): JsonResponse
    {
        $rule = CommissionRule::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:150',
            'rate_type' => 'sometimes|in:percentage,fixed,hybrid',
            'commission_percentage' => 'sometimes|numeric|min:0|max:100',
            'fixed_commission_amount' => 'sometimes|numeric|min:0',
            'min_commission_amount' => 'nullable|numeric|min:0',
            'max_commission_amount' => 'nullable|numeric|min:0',
            'priority' => 'sometimes|integer',
            'effective_from' => 'sometimes|date',
            'effective_to' => 'nullable|date',
            'is_active' => 'sometimes|boolean',
        ]);

        $rule->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Commission rule updated successfully.',
            'data' => $rule,
        ]);
    }

    public function deleteCommissionRule(int $id): JsonResponse
    {
        $rule = CommissionRule::findOrFail($id);
        $rule->update(['is_active' => false]);

        return response()->json([
            'success' => true,
            'message' => 'Commission rule deactivated successfully.',
        ]);
    }

    // ==========================================
    // 2. STORE SETTLEMENTS & PAYOUTS
    // ==========================================

    public function getSettlements(Request $request): JsonResponse
    {
        $query = StoreSettlement::with(['store', 'approvedByUser']);

        if ($request->has('store_id')) {
            $query->where('store_id', $request->query('store_id'));
        }
        if ($request->has('status')) {
            $query->where('status', $request->query('status'));
        }

        $settlements = $query->latest()->paginate(20);

        return response()->json([
            'success' => true,
            'data' => $settlements,
        ]);
    }

    public function getSettlement(int $id): JsonResponse
    {
        $settlement = StoreSettlement::with([
            'store',
            'approvedByUser',
            'items.order',
            'items.commissionRule',
            'payouts',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $settlement,
        ]);
    }

    public function generateSettlement(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'store_id' => 'required|exists:stores,id',
            'period_start' => 'required|date',
            'period_end' => 'required|date|after_or_equal:period_start',
            'subscription_deduction' => 'nullable|numeric|min:0',
            'sponsored_deduction' => 'nullable|numeric|min:0',
            'promotional_deduction' => 'nullable|numeric|min:0',
            'adjustments' => 'nullable|numeric',
        ]);

        $store = Store::findOrFail($validated['store_id']);

        $settlement = $this->settlementService->generateStoreSettlement(
            $store,
            $validated['period_start'],
            $validated['period_end'],
            $request->user()?->id,
            [
                'subscription' => $validated['subscription_deduction'] ?? 0.00,
                'sponsored_ads' => $validated['sponsored_deduction'] ?? 0.00,
                'promotions' => $validated['promotional_deduction'] ?? 0.00,
                'adjustments' => $validated['adjustments'] ?? 0.00,
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Store settlement batch generated successfully.',
            'data' => $settlement,
        ], 201);
    }

    public function approveSettlement(Request $request, int $id): JsonResponse
    {
        $settlement = StoreSettlement::findOrFail($id);

        try {
            $approved = $this->settlementService->approveSettlement($settlement, $request->user());
            return response()->json([
                'success' => true,
                'message' => 'Settlement batch approved for payout.',
                'data' => $approved,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function initiateSettlementPayout(Request $request, int $id): JsonResponse
    {
        $settlement = StoreSettlement::findOrFail($id);

        try {
            $payout = $this->settlementService->initiatePayout($settlement, $request->user());
            return response()->json([
                'success' => true,
                'message' => 'Settlement payout processed successfully.',
                'data' => $payout,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function getPayouts(Request $request): JsonResponse
    {
        $payouts = PayoutTransaction::with(['settlement.store', 'initiatedByUser'])
            ->latest()
            ->paginate(20);

        return response()->json([
            'success' => true,
            'data' => $payouts,
        ]);
    }

    // ==========================================
    // 3. FINANCIAL LEDGER & ACCOUNTS
    // ==========================================

    public function getLedger(Request $request): JsonResponse
    {
        $this->ledgerService->ensureAccountsExist();

        $query = FinancialLedger::with(['debitAccount', 'creditAccount', 'reversedEntry', 'recordedByUser']);

        if ($request->has('source_event')) {
            $query->where('source_event', $request->query('source_event'));
        }
        if ($request->has('transaction_reference')) {
            $query->where('transaction_reference', 'like', '%' . $request->query('transaction_reference') . '%');
        }

        $ledger = $query->latest('id')->paginate(25);

        return response()->json([
            'success' => true,
            'data' => $ledger,
        ]);
    }

    public function getAccounts(Request $request): JsonResponse
    {
        $this->ledgerService->ensureAccountsExist();
        $accounts = FinancialAccount::where('is_active', true)->get();

        return response()->json([
            'success' => true,
            'data' => $accounts,
        ]);
    }

    public function reverseLedgerEntry(Request $request, int $id): JsonResponse
    {
        $entry = FinancialLedger::findOrFail($id);

        $validated = $request->validate([
            'reason' => 'required|string|max:255',
        ]);

        try {
            $reversal = $this->ledgerService->recordReversal($entry, $validated['reason'], $request->user()?->id);
            return response()->json([
                'success' => true,
                'message' => 'Journal entry reversed successfully.',
                'data' => $reversal,
            ], 201);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function verifyTrialBalance(): JsonResponse
    {
        $audit = $this->ledgerService->verifyLedgerBalance();

        return response()->json([
            'success' => true,
            'data' => $audit,
        ]);
    }

    // ==========================================
    // 4. FINANCE DASHBOARD & REVENUE METRICS
    // ==========================================

    public function getDashboardMetrics(): JsonResponse
    {
        $this->ledgerService->ensureAccountsExist();

        // GMV: Total value of all customer orders delivered or confirmed
        $totalGmv = (float) Order::whereIn('order_lifecycle_status', ['delivered', 'confirmed', 'out_for_delivery'])
            ->sum('total_amount');

        // Revenue breakdown from financial accounts
        $commAccount = FinancialAccount::where('account_code', '4001-COMMISSION-REVENUE')->first();
        $delivAccount = FinancialAccount::where('account_code', '4002-DELIVERY-REVENUE')->first();
        $subAccount = FinancialAccount::where('account_code', '4003-SUBSCRIPTION-REVENUE')->first();
        $sponsAccount = FinancialAccount::where('account_code', '4004-SPONSORED-REVENUE')->first();
        $promoAccount = FinancialAccount::where('account_code', '4005-PROMOTIONAL-REVENUE')->first();

        $commissionRevenue = $commAccount ? (float) $commAccount->current_balance : 0.00;
        $deliveryRevenue = $delivAccount ? (float) $delivAccount->current_balance : 0.00;
        $subscriptionRevenue = $subAccount ? (float) $subAccount->current_balance : 0.00;
        $sponsoredRevenue = $sponsAccount ? (float) $sponsAccount->current_balance : 0.00;
        $promotionalRevenue = $promoAccount ? (float) $promoAccount->current_balance : 0.00;

        $totalRevenue = $commissionRevenue + $deliveryRevenue + $subscriptionRevenue + $sponsoredRevenue + $promotionalRevenue;

        // Pending payouts
        $pendingPayoutsAmount = (float) StoreSettlement::where('status', 'approved')->sum('net_payable_amount');
        $totalSettledAmount = (float) StoreSettlement::where('status', 'settled')->sum('paid_amount');

        // Total refunds
        $totalRefundsAmount = (float) Refund::where('status', 'processed')->sum('amount');

        // Store-wise sales
        $storeSales = Store::withCount('orders')
            ->withSum('orders as total_sales', 'total_amount')
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'name' => $s->name,
                'orders_count' => (int) $s->orders_count,
                'total_sales' => (float) ($s->total_sales ?? 0.00),
                'commission_rate' => (float) $s->commission_rate,
            ]);

        return response()->json([
            'success' => true,
            'data' => [
                'total_gmv' => round($totalGmv, 2),
                'total_revenue' => round($totalRevenue, 2),
                'revenue_sources' => [
                    'store_commissions' => round($commissionRevenue, 2),
                    'delivery_charges' => round($deliveryRevenue, 2),
                    'store_subscriptions' => round($subscriptionRevenue, 2),
                    'sponsored_placements' => round($sponsoredRevenue, 2),
                    'promotional_charges' => round($promotionalRevenue, 2),
                ],
                'pending_payouts' => round($pendingPayoutsAmount, 2),
                'total_settled' => round($totalSettledAmount, 2),
                'total_refunds' => round($totalRefundsAmount, 2),
                'store_sales' => $storeSales,
            ],
        ]);
    }
}
