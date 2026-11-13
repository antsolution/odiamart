<?php

namespace App\Services\Finance;

use App\Models\CommissionRule;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Store;
use Carbon\Carbon;

class CommissionEngine
{
    /**
     * Resolve the highest-priority applicable commission rule for an order item.
     * Hierarchy:
     * 1. Product-specific rule
     * 2. Category-specific rule
     * 3. Store-specific rule
     * 4. Store default commission rate
     * 5. Platform fallback default (8.0%)
     */
    public function resolveRule(Order $order, OrderItem $item): CommissionRule
    {
        $now = Carbon::now();
        $storeProduct = $item->storeProduct;
        $product = $storeProduct?->product;
        $productId = $product?->id ?? $item->product_id ?? null;
        $categoryId = $product?->category_id ?? null;
        $storeId = $order->store_id;

        // 1. Product-specific rule
        if ($productId) {
            $rule = CommissionRule::where('product_id', $productId)
                ->where('is_active', true)
                ->where('effective_from', '<=', $now)
                ->where(fn ($q) => $q->whereNull('effective_to')->orWhere('effective_to', '>=', $now))
                ->orderBy('priority', 'desc')
                ->first();

            if ($rule) {
                return $rule;
            }
        }

        // 2. Category-specific rule
        if ($categoryId) {
            $rule = CommissionRule::where('category_id', $categoryId)
                ->where('is_active', true)
                ->where('effective_from', '<=', $now)
                ->where(fn ($q) => $q->whereNull('effective_to')->orWhere('effective_to', '>=', $now))
                ->orderBy('priority', 'desc')
                ->first();

            if ($rule) {
                return $rule;
            }
        }

        // 3. Store-specific rule
        if ($storeId) {
            $rule = CommissionRule::where('store_id', $storeId)
                ->whereNull('product_id')
                ->whereNull('category_id')
                ->where('is_active', true)
                ->where('effective_from', '<=', $now)
                ->where(fn ($q) => $q->whereNull('effective_to')->orWhere('effective_to', '>=', $now))
                ->orderBy('priority', 'desc')
                ->first();

            if ($rule) {
                return $rule;
            }
        }

        // 4. Store configured default commission
        $store = $order->store ?? Store::find($storeId);
        $storeRate = $store ? (float) $store->commission_rate : 8.00;

        // 5. In-memory fallback rule representing the store default
        $fallback = new CommissionRule([
            'name' => "Store Default Rate ({$storeRate}%)",
            'store_id' => $storeId,
            'rate_type' => 'percentage',
            'commission_percentage' => $storeRate,
            'fixed_commission_amount' => 0.00,
            'priority' => 0,
            'effective_from' => $now,
            'is_active' => true,
        ]);
        $fallback->id = 0; // Virtual/default rule id

        return $fallback;
    }

    /**
     * Calculate item commission and 18% GST with full rule audit snapshot.
     */
    public function calculateItemCommission(Order $order, OrderItem $item): array
    {
        $rule = $this->resolveRule($order, $item);
        $itemTotal = (float) $item->total_amount;

        $commissionAmount = $rule->calculateCommission($itemTotal);
        // 18% GST applicable on marketplace platform fee
        $commissionGst = round($commissionAmount * 0.18, 2);

        $snapshot = [
            'rule_id' => $rule->id > 0 ? $rule->id : null,
            'rule_name' => $rule->name,
            'rate_type' => $rule->rate_type,
            'commission_percentage' => $rule->commission_percentage,
            'fixed_commission_amount' => $rule->fixed_commission_amount,
            'item_sales_amount' => $itemTotal,
            'calculated_commission' => $commissionAmount,
            'gst_percentage' => 18.0,
            'gst_amount' => $commissionGst,
            'total_platform_deduction' => round($commissionAmount + $commissionGst, 2),
        ];

        return [
            'commission' => $commissionAmount,
            'gst' => $commissionGst,
            'rule' => $rule,
            'rule_snapshot' => $snapshot,
        ];
    }
}
