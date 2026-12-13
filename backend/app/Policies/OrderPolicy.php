<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\Store;
use App\Models\User;

class OrderPolicy
{
    /**
     * Check whether the user is active staff for the order's store.
     */
    public function belongsToOrderStore(User $user, Order $order): bool
    {
        if ($user->storeStaff()
            ->where('store_id', $order->store_id)
            ->where('is_active', true)
            ->exists()) {
            return true;
        }

        // Legacy StoreUser fallback via store slug
        $store = $order->store;
        if ($store) {
            return $user->storeUsers()
                ->whereHas('supermarket', fn ($q) => $q->where('slug', $store->slug))
                ->exists();
        }

        return false;
    }

    /**
     * Check whether the user is the assigned delivery rider for this order.
     */
    public function isAssignedRider(User $user, Order $order): bool
    {
        if (empty($order->rider_id)) {
            return false;
        }

        $partnerId = $user->deliveryPartner?->id;

        return (int) $order->rider_id === (int) $user->id
            || ($partnerId !== null && (int) $order->rider_id === (int) $partnerId);
    }

    public function view(User $user, Order $order): bool
    {
        if ($user->isPlatformStaff()) {
            return true;
        }

        if ((int) $order->customer_id === (int) $user->id) {
            return true;
        }

        if ($this->belongsToOrderStore($user, $order)) {
            return true;
        }

        return $this->isAssignedRider($user, $order);
    }

    public function transition(User $user, Order $order, string $toStatus): bool
    {
        if ($user->isSuperAdmin() || $user->isOperationsAdmin()) {
            return true;
        }

        // Store staff transitions for their own store's orders
        if ($user->isStoreStaff() && $this->belongsToOrderStore($user, $order)) {
            return in_array($toStatus, [
                'confirmed',
                'accepted',
                'picking',
                'packed',
                'rider_assigned',
                'rejected',
                'cancelled',
            ], true);
        }

        // Assigned delivery partner transitions
        if ($user->isDeliveryPartner() && $this->isAssignedRider($user, $order)) {
            return in_array($toStatus, [
                'picked_up',
                'out_for_delivery',
                'delivered',
            ], true);
        }

        // Customers may only cancel their own unshipped orders
        if ((int) $order->customer_id === (int) $user->id) {
            return $toStatus === 'cancelled';
        }

        return false;
    }

    public function refund(User $user, Order $order): bool
    {
        if ($user->isSuperAdmin() || $user->isOperationsAdmin() || $user->isFinanceAdmin()) {
            return true;
        }

        if (in_array($user->role, ['store_owner', 'store_manager'], true) && $this->belongsToOrderStore($user, $order)) {
            return true;
        }

        return false;
    }

    public function proposeSubstitution(User $user, Order $order): bool
    {
        if ($user->isSuperAdmin() || $user->isOperationsAdmin()) {
            return true;
        }

        return $user->isStoreStaff() && $this->belongsToOrderStore($user, $order);
    }

    public function respondSubstitution(User $user, Order $order): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        return (int) $order->customer_id === (int) $user->id;
    }
}
