<?php

namespace App\Services\Marketing;

use App\Models\LoyaltyAccount;
use App\Models\LoyaltyTransaction;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use LogicException;

class LoyaltyService
{
    /** Rate: Points earned per Rupee spent (e.g. 1 point per 50 rupees) */
    protected float $rupeesPerPoint = 50.0;

    /** Rate: Rupee discount value per point (e.g. 100 points = ₹10 => 0.10 rupee per point) */
    protected float $rupeeValuePerPoint = 0.10;

    /**
     * Get or create loyalty account for user.
     */
    public function getOrCreateAccount(User $user): LoyaltyAccount
    {
        return LoyaltyAccount::firstOrCreate(
            ['user_id' => $user->id],
            [
                'points_balance' => 0,
                'lifetime_points_earned' => 0,
                'tier' => 'bronze',
                'is_active' => true,
            ]
        );
    }

    /**
     * Award loyalty points for a completed order.
     */
    public function awardPointsForOrder(Order $order): ?LoyaltyTransaction
    {
        if ($order->total_amount <= 0 || !$order->customer_id) {
            return null;
        }

        $customer = User::find($order->customer_id);
        if (!$customer) {
            return null;
        }

        $pointsToAward = (int) floor($order->total_amount / $this->rupeesPerPoint);
        if ($pointsToAward <= 0) {
            return null;
        }

        return DB::transaction(function () use ($customer, $order, $pointsToAward) {
            $account = $this->getOrCreateAccount($customer);

            $before = $account->points_balance;
            $after = $before + $pointsToAward;

            $account->points_balance = $after;
            $account->lifetime_points_earned += $pointsToAward;
            $account->recalculateTier();
            $account->save();

            return LoyaltyTransaction::create([
                'loyalty_account_id' => $account->id,
                'user_id' => $customer->id,
                'order_id' => $order->id,
                'type' => 'earned',
                'points' => $pointsToAward,
                'points_before' => $before,
                'points_after' => $after,
                'description' => "Earned {$pointsToAward} OdiaMart coins on Order #{$order->order_number}",
                'expiry_date' => now()->addYear()->toDateString(),
            ]);
        });
    }

    /**
     * Redeem points as discount on an order.
     */
    public function redeemPoints(User $user, int $pointsToRedeem, ?Order $order = null): LoyaltyTransaction
    {
        if ($pointsToRedeem <= 0) {
            throw new LogicException('Points to redeem must be greater than zero.');
        }

        return DB::transaction(function () use ($user, $pointsToRedeem, $order) {
            $account = $this->getOrCreateAccount($user);

            if ($account->points_balance < $pointsToRedeem) {
                throw new LogicException("Insufficient points balance. Available: {$account->points_balance}");
            }

            $before = $account->points_balance;
            $after = $before - $pointsToRedeem;

            $account->points_balance = $after;
            $account->save();

            $discountRupees = $pointsToRedeem * $this->rupeeValuePerPoint;

            return LoyaltyTransaction::create([
                'loyalty_account_id' => $account->id,
                'user_id' => $user->id,
                'order_id' => $order?->id,
                'type' => 'redeemed',
                'points' => -$pointsToRedeem,
                'points_before' => $before,
                'points_after' => $after,
                'description' => "Redeemed {$pointsToRedeem} points for ₹{$discountRupees} discount" . ($order ? " on Order #{$order->order_number}" : ''),
            ]);
        });
    }

    /**
     * Calculate Rupee discount equivalent for points.
     */
    public function calculateDiscountValue(int $points): float
    {
        return round($points * $this->rupeeValuePerPoint, 2);
    }
}
