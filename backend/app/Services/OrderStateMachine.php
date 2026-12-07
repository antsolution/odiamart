<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderStateMachine
{
    /**
     * Strict state transition matrix.
     */
    public const TRANSITIONS = [
        'placed' => ['confirmed', 'accepted', 'rejected', 'cancelled'],
        'pending_payment' => ['confirmed', 'payment_failed', 'cancelled'],
        'confirmed' => ['accepted', 'rejected', 'cancelled'],
        'accepted' => ['picking', 'cancelled'],
        'picking' => ['packed', 'cancelled'],
        'packed' => ['rider_assigned', 'cancelled'],
        'rider_assigned' => ['picked_up', 'cancelled'],
        'picked_up' => ['out_for_delivery'],
        'out_for_delivery' => ['delivered'],
        'rejected' => [],
        'cancelled' => [],
        'delivered' => [],
        'payment_failed' => ['pending_payment', 'cancelled'],
    ];

    public function canTransition(string $from, string $to): bool
    {
        if ($from === $to) {
            return true;
        }

        return in_array($to, self::TRANSITIONS[$from] ?? [], true);
    }

    public function validateTransition(string $from, string $to): void
    {
        if (!$this->canTransition($from, $to)) {
            $allowed = implode(', ', self::TRANSITIONS[$from] ?? ['none (terminal state)']);
            throw ValidationException::withMessages([
                'status' => "Invalid order state transition from '{$from}' to '{$to}'. Allowed transitions from '{$from}': [{$allowed}].",
            ]);
        }
    }

    /**
     * Execute atomic transition, update timestamps, release stock if rejected/cancelled, and record audit history.
     */
    public function transition(
        Order $order,
        string $toStatus,
        ?User $actor = null,
        ?string $reason = null,
        array $metadata = []
    ): Order {
        $fromStatus = $order->order_lifecycle_status ?? $order->status ?? 'confirmed';

        $this->validateTransition($fromStatus, $toStatus);

        return DB::transaction(function () use ($order, $fromStatus, $toStatus, $actor, $reason, $metadata) {
            $updateData = [
                'order_lifecycle_status' => $toStatus,
                'status' => $toStatus,
            ];

            $now = now();

            // Set milestone timestamps
            switch ($toStatus) {
                case 'confirmed':
                    $updateData['confirmed_at'] = $now;
                    break;
                case 'accepted':
                    $updateData['accepted_at'] = $now;
                    break;
                case 'picking':
                    $updateData['picking_at'] = $now;
                    break;
                case 'packed':
                    $updateData['packed_at'] = $now;
                    break;
                case 'rider_assigned':
                    $updateData['rider_assigned_at'] = $now;
                    if (!empty($metadata['rider_id'])) {
                        $updateData['rider_id'] = $metadata['rider_id'];
                    }
                    break;
                case 'picked_up':
                    $updateData['picked_up_at'] = $now;
                    break;
                case 'delivered':
                    $updateData['delivered_at'] = $now;
                    break;
                case 'rejected':
                    $updateData['rejection_reason'] = $reason;
                    break;
                case 'cancelled':
                    $updateData['cancelled_at'] = $now;
                    $updateData['cancellation_reason'] = $reason;
                    break;
            }

            $order->update($updateData);

            // Commit stock on successful delivery
            if ($toStatus === 'delivered') {
                $order->loadMissing('items.storeProduct');
                foreach ($order->items as $item) {
                    if ($item->storeProduct) {
                        $qty = (float)$item->quantity;
                        $sp = $item->storeProduct;

                        // Deduct physical stock
                        $sp->decrement('physical_stock', $qty);

                        // Deduct reserved stock
                        $reserved = (float)$sp->reserved_stock;
                        if ($reserved > 0) {
                            $sp->decrement('reserved_stock', min($qty, $reserved));
                        }

                        // Update availability & status
                        $available = (float)$sp->physical_stock - (float)$sp->reserved_stock;
                        if ($available <= 0) {
                            $sp->update(['stock_status' => 'out_of_stock', 'is_available' => false]);
                        } elseif ($available <= (float)$sp->low_stock_threshold) {
                            $sp->update(['stock_status' => 'low_stock']);
                        }
                    }
                }

                // If Cash on Delivery, mark payment as paid upon successful delivery
                if ($order->payment_method === 'cash_on_delivery' && $order->payment_status !== 'paid') {
                    $order->update(['payment_status' => 'paid']);
                }

                // Mark any active stock reservations as committed
                \App\Models\StockReservation::where('reference_type', 'order')
                    ->where(function ($q) use ($order) {
                        $q->where('reference_id', (string)$order->id)
                          ->orWhere('reference_id', $order->order_number);
                    })
                    ->where('status', 'active')
                    ->update([
                        'status' => 'committed',
                        'committed_at' => $now,
                    ]);
            }

            // Release reserved stock on terminal failure states
            if (in_array($toStatus, ['rejected', 'cancelled', 'payment_failed'])) {
                $order->loadMissing('items.storeProduct');
                foreach ($order->items as $item) {
                    if ($item->storeProduct) {
                        $reserved = (float)$item->storeProduct->reserved_stock;
                        $decrementAmount = min((float)$item->quantity, $reserved);
                        if ($decrementAmount > 0) {
                            $item->storeProduct->decrement('reserved_stock', $decrementAmount);
                        }
                    }
                }

                // Mark any active stock reservations as released
                \App\Models\StockReservation::where('reference_type', 'order')
                    ->where(function ($q) use ($order) {
                        $q->where('reference_id', (string)$order->id)
                          ->orWhere('reference_id', $order->order_number);
                    })
                    ->where('status', 'active')
                    ->update([
                        'status' => 'released',
                        'released_at' => $now,
                    ]);
            }

            // Create record in order_status_history
            OrderStatusHistory::create([
                'order_id' => $order->id,
                'from_status' => $fromStatus,
                'to_status' => $toStatus,
                'changed_by_user_id' => $actor?->id,
                'changed_by_role' => $actor?->role ?? 'system',
                'reason' => $reason,
                'notes' => $metadata['notes'] ?? null,
                'metadata' => $metadata,
                'created_at' => $now,
            ]);

            return $order->fresh(['items', 'statusHistory', 'store', 'branch', 'rider']);
        });
    }
}
