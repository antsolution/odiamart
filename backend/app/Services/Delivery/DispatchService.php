<?php

namespace App\Services\Delivery;

use App\Models\StoreBranch;
use App\Models\DeliveryAssignment;
use App\Models\DeliveryEvent;
use App\Models\DeliveryPartner;
use App\Models\DeliveryPricing;
use App\Models\DeliveryProof;
use App\Models\Order;
use App\Models\Store;
use App\Models\User;
use App\Services\OrderStateMachine;
use App\Services\Routing\RoutingManager;
use App\Services\Routing\RoutingServiceInterface;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class DispatchService
{
    protected RoutingServiceInterface $routing;
    protected OrderStateMachine $stateMachine;

    public function __construct(
        ?RoutingServiceInterface $routing = null,
        ?OrderStateMachine $stateMachine = null
    ) {
        $this->routing = $routing ?? (new RoutingManager())->getService();
        $this->stateMachine = $stateMachine ?? new OrderStateMachine();
    }

    /**
     * Find eligible online riders near a store branch, sorted by distance.
     */
    public function findCandidates(Order $order, float $maxRadiusKm = 10.0, array $excludeRiderIds = []): Collection
    {
        $branch = $order->branch ?? StoreBranch::find($order->branch_id);
        $storeLat = $branch ? (float) $branch->latitude : 20.2961;
        $storeLon = $branch ? (float) $branch->longitude : 85.8245;

        $riders = DeliveryPartner::query()
            ->where('is_online', true)
            ->where('verification_status', 'verified')
            ->where('active_status', 'active')
            ->whereNotNull('current_latitude')
            ->whereNotNull('current_longitude')
            ->whereColumn('active_assignments_count', '<', 'max_concurrent_orders')
            ->when(!empty($excludeRiderIds), fn ($q) => $q->whereNotIn('id', $excludeRiderIds))
            ->with('user')
            ->get();

        $candidates = $riders->map(function (DeliveryPartner $rider) use ($storeLat, $storeLon) {
            $distKm = $this->routing->calculateDistance(
                (float) $rider->current_latitude,
                (float) $rider->current_longitude,
                $storeLat,
                $storeLon
            );

            return [
                'rider' => $rider,
                'distance_to_store_km' => $distKm,
                'estimated_reach_minutes' => $this->routing->calculateDuration($distKm, $rider->vehicle_type),
                'rating' => (float) $rider->rating,
                'total_completed' => (int) $rider->total_deliveries_completed,
            ];
        })->filter(function ($item) use ($maxRadiusKm) {
            return $item['distance_to_store_km'] <= $maxRadiusKm;
        })->sortBy([
            ['distance_to_store_km', 'asc'],
            ['rating', 'desc'],
        ])->values();

        return $candidates;
    }

    /**
     * Assign an order manually to a specific delivery partner.
     */
    public function assignManually(
        Order $order,
        int $deliveryPartnerId,
        int $timeoutSeconds = 90
    ): DeliveryAssignment {
        $rider = DeliveryPartner::findOrFail($deliveryPartnerId);

        if (!$rider->isAvailableForDispatch()) {
            throw new InvalidArgumentException("Rider {$rider->rider_code} is not available for dispatch (offline, unverified, or busy).");
        }

        return DB::transaction(function () use ($order, $rider, $timeoutSeconds) {
            // Cancel any previously active offered assignments for this order
            DeliveryAssignment::where('order_id', $order->id)
                ->where('status', 'offered')
                ->update(['status' => 'cancelled']);

            // Calculate distance & payout
            $branch = $order->branch ?? StoreBranch::find($order->branch_id);
            $storeLat = $branch ? (float) $branch->latitude : 20.2961;
            $storeLon = $branch ? (float) $branch->longitude : 85.8245;

            $addr = $order->addresses()->latest()->first();
            $custLat = $addr ? (float) $addr->latitude : ($storeLat + 0.02);
            $custLon = $addr ? (float) $addr->longitude : ($storeLon + 0.02);

            $distanceKm = $this->routing->calculateDistance($storeLat, $storeLon, $custLat, $custLon);

            $pricing = DeliveryPricing::where('is_active', true)->first() ?? new DeliveryPricing();
            $payout = $pricing->calculatePayout($distanceKm);

            $assignment = DeliveryAssignment::create([
                'order_id' => $order->id,
                'delivery_partner_id' => $rider->id,
                'status' => 'offered',
                'offered_at' => Carbon::now(),
                'expires_at' => Carbon::now()->addSeconds($timeoutSeconds),
                'distance_km' => $distanceKm,
                'estimated_payout' => $payout,
            ]);

            DeliveryEvent::create([
                'order_id' => $order->id,
                'delivery_assignment_id' => $assignment->id,
                'event_type' => 'assignment_offered',
                'latitude' => $rider->current_latitude,
                'longitude' => $rider->current_longitude,
                'notes' => "Manually assigned to rider {$rider->rider_code} with {$timeoutSeconds}s timeout.",
                'created_at' => Carbon::now(),
            ]);

            return $assignment;
        });
    }

    /**
     * Automatically find the closest available candidate and create an offered assignment.
     */
    public function autoAssign(Order $order, int $timeoutSeconds = 60): ?DeliveryAssignment
    {
        // Find previously rejected riders for this order to avoid immediate repeats
        $previousRiderIds = DeliveryAssignment::where('order_id', $order->id)
            ->whereIn('status', ['rejected', 'expired'])
            ->pluck('delivery_partner_id')
            ->toArray();

        $candidates = $this->findCandidates($order, 10.0, $previousRiderIds);

        if ($candidates->isEmpty()) {
            return null;
        }

        $top = $candidates->first();
        /** @var DeliveryPartner $rider */
        $rider = $top['rider'];

        $reassignCount = DeliveryAssignment::where('order_id', $order->id)->count();

        return DB::transaction(function () use ($order, $rider, $timeoutSeconds, $top, $reassignCount) {
            $branch = $order->branch ?? StoreBranch::find($order->branch_id);
            $storeLat = $branch ? (float) $branch->latitude : 20.2961;
            $storeLon = $branch ? (float) $branch->longitude : 85.8245;

            $addr = $order->addresses()->latest()->first();
            $custLat = $addr ? (float) $addr->latitude : ($storeLat + 0.02);
            $custLon = $addr ? (float) $addr->longitude : ($storeLon + 0.02);

            $distanceKm = $this->routing->calculateDistance($storeLat, $storeLon, $custLat, $custLon);
            $pricing = DeliveryPricing::where('is_active', true)->first() ?? new DeliveryPricing();
            $payout = $pricing->calculatePayout($distanceKm);

            $assignment = DeliveryAssignment::create([
                'order_id' => $order->id,
                'delivery_partner_id' => $rider->id,
                'status' => 'offered',
                'offered_at' => Carbon::now(),
                'expires_at' => Carbon::now()->addSeconds($timeoutSeconds),
                'reassignment_count' => $reassignCount,
                'distance_km' => $distanceKm,
                'estimated_payout' => $payout,
            ]);

            DeliveryEvent::create([
                'order_id' => $order->id,
                'delivery_assignment_id' => $assignment->id,
                'event_type' => 'assignment_offered',
                'latitude' => $rider->current_latitude,
                'longitude' => $rider->current_longitude,
                'notes' => "Auto-dispatched to nearest rider {$rider->rider_code} ({$top['distance_to_store_km']} km away).",
                'created_at' => Carbon::now(),
            ]);

            return $assignment;
        });
    }

    /**
     * Rider accepts an offered assignment.
     */
    public function acceptAssignment(DeliveryAssignment $assignment, DeliveryPartner $rider): DeliveryAssignment
    {
        if ($assignment->delivery_partner_id !== $rider->id) {
            throw new InvalidArgumentException("Assignment does not belong to rider {$rider->rider_code}.");
        }

        if ($assignment->status !== 'offered') {
            throw new InvalidArgumentException("Assignment is not in offered state (current: {$assignment->status}).");
        }

        if ($assignment->isExpired()) {
            $assignment->update(['status' => 'expired']);
            throw new InvalidArgumentException("Assignment offer has expired.");
        }

        return DB::transaction(function () use ($assignment, $rider) {
            $assignment->update([
                'status' => 'accepted',
                'accepted_at' => Carbon::now(),
            ]);

            $rider->increment('active_assignments_count');

            $order = $assignment->order;
            $order->update([
                'rider_id' => $rider->id,
                'rider_assigned_at' => Carbon::now(),
            ]);

            // Transition Order State Machine to rider_assigned if order is ready
            if (in_array($order->order_lifecycle_status, ['packed', 'accepted', 'picking', 'confirmed'])) {
                $user = $rider->user ?? User::find($rider->user_id);
                $this->stateMachine->transition(
                    $order,
                    'rider_assigned',
                    $user,
                    "Rider {$rider->rider_code} accepted delivery assignment."
                );
            }

            DeliveryEvent::create([
                'order_id' => $order->id,
                'delivery_assignment_id' => $assignment->id,
                'event_type' => 'assignment_accepted',
                'latitude' => $rider->current_latitude,
                'longitude' => $rider->current_longitude,
                'notes' => "Rider {$rider->rider_code} accepted assignment.",
                'created_at' => Carbon::now(),
            ]);

            return $assignment;
        });
    }

    /**
     * Rider rejects an offered assignment, triggering auto-reassignment to next candidate.
     */
    public function rejectAssignment(
        DeliveryAssignment $assignment,
        DeliveryPartner $rider,
        ?string $reason = null
    ): DeliveryAssignment {
        if ($assignment->delivery_partner_id !== $rider->id) {
            throw new InvalidArgumentException("Assignment does not belong to rider {$rider->rider_code}.");
        }

        if ($assignment->status !== 'offered') {
            throw new InvalidArgumentException("Assignment is not in offered state.");
        }

        return DB::transaction(function () use ($assignment, $rider, $reason) {
            $assignment->update([
                'status' => 'rejected',
                'rejected_at' => Carbon::now(),
                'rejection_reason' => $reason ?? 'Rider declined offer',
            ]);

            DeliveryEvent::create([
                'order_id' => $assignment->order_id,
                'delivery_assignment_id' => $assignment->id,
                'event_type' => 'assignment_rejected',
                'latitude' => $rider->current_latitude,
                'longitude' => $rider->current_longitude,
                'notes' => "Rider {$rider->rider_code} rejected: {$reason}",
                'created_at' => Carbon::now(),
            ]);

            // Automatically attempt reassignment to next candidate
            $this->autoAssign($assignment->order);

            return $assignment;
        });
    }

    /**
     * Scan and expire assignments that have surpassed their offer timeout.
     */
    public function expireTimedOutAssignments(): int
    {
        $expired = DeliveryAssignment::where('status', 'offered')
            ->where('expires_at', '<', Carbon::now())
            ->get();

        $count = 0;
        foreach ($expired as $assignment) {
            DB::transaction(function () use ($assignment) {
                $assignment->update(['status' => 'expired']);

                DeliveryEvent::create([
                    'order_id' => $assignment->order_id,
                    'delivery_assignment_id' => $assignment->id,
                    'event_type' => 'assignment_expired',
                    'notes' => 'Assignment timed out without rider response.',
                    'created_at' => Carbon::now(),
                ]);

                // Auto-reassign to next candidate
                $this->autoAssign($assignment->order);
            });
            $count++;
        }

        return $count;
    }

    /**
     * Rider confirms order pickup at store.
     */
    public function confirmPickup(
        Order $order,
        DeliveryPartner $rider,
        ?float $lat = null,
        ?float $lon = null
    ): Order {
        if ($order->rider_id !== $rider->id) {
            throw new InvalidArgumentException("Rider is not assigned to order {$order->order_number}.");
        }

        return DB::transaction(function () use ($order, $rider, $lat, $lon) {
            $order->update(['picked_up_at' => Carbon::now()]);

            $user = $rider->user ?? User::find($rider->user_id);

            // Transition state machine: picked_up -> out_for_delivery
            $this->stateMachine->transition(
                $order,
                'picked_up',
                $user,
                "Rider {$rider->rider_code} picked up order from supermarket."
            );

            $this->stateMachine->transition(
                $order,
                'out_for_delivery',
                $user,
                "Rider {$rider->rider_code} in transit to customer."
            );

            DeliveryEvent::create([
                'order_id' => $order->id,
                'delivery_assignment_id' => $order->activeAssignment?->id,
                'event_type' => 'order_picked_up',
                'latitude' => $lat ?? $rider->current_latitude,
                'longitude' => $lon ?? $rider->current_longitude,
                'notes' => "Order picked up from store branch.",
                'created_at' => Carbon::now(),
            ]);

            DeliveryEvent::create([
                'order_id' => $order->id,
                'delivery_assignment_id' => $order->activeAssignment?->id,
                'event_type' => 'in_transit',
                'latitude' => $lat ?? $rider->current_latitude,
                'longitude' => $lon ?? $rider->current_longitude,
                'notes' => "Rider en route to delivery address.",
                'created_at' => Carbon::now(),
            ]);

            return $order;
        });
    }

    /**
     * Validate customer 4-digit OTP at doorstep, submit proof of delivery, and mark delivered.
     */
    public function verifyDeliveryOtpAndComplete(
        Order $order,
        DeliveryPartner $rider,
        string $otp,
        ?string $photoUrl = null,
        ?string $signatureUrl = null,
        ?string $notes = null,
        ?float $lat = null,
        ?float $lon = null
    ): array {
        if ($order->rider_id !== $rider->id) {
            throw new InvalidArgumentException("Rider {$rider->rider_code} is not assigned to order {$order->order_number}.");
        }

        // Validate Delivery OTP
        if (trim($order->delivery_otp) !== trim($otp)) {
            throw new InvalidArgumentException("Invalid delivery OTP provided. Please ask the customer for the 4-digit handover code.");
        }

        return DB::transaction(function () use ($order, $rider, $otp, $photoUrl, $signatureUrl, $notes, $lat, $lon) {
            // Create DeliveryProof
            $proof = DeliveryProof::create([
                'order_id' => $order->id,
                'delivery_partner_id' => $rider->id,
                'proof_type' => 'otp',
                'otp_code' => $otp,
                'photo_url' => $photoUrl,
                'signature_url' => $signatureUrl,
                'notes' => $notes ?? 'Doorstep handover verified with customer OTP.',
                'verified_at' => Carbon::now(),
            ]);

            $user = $rider->user ?? User::find($rider->user_id);

            // Transition Order to delivered
            $this->stateMachine->transition(
                $order,
                'delivered',
                $user,
                "Delivered successfully to customer by rider {$rider->rider_code}."
            );

            // Mark assignment completed
            $assignment = DeliveryAssignment::where('order_id', $order->id)
                ->where('delivery_partner_id', $rider->id)
                ->where('status', 'accepted')
                ->latest()
                ->first();

            $payout = $assignment ? (float) $assignment->estimated_payout : 35.00;

            if ($assignment) {
                $assignment->update(['status' => 'completed']);
            }

            // Update rider metrics
            $rider->decrement('active_assignments_count');
            $rider->increment('total_deliveries_completed');
            $rider->increment('total_earnings', $payout);

            DeliveryEvent::create([
                'order_id' => $order->id,
                'delivery_assignment_id' => $assignment?->id,
                'event_type' => 'otp_verified',
                'latitude' => $lat ?? $rider->current_latitude,
                'longitude' => $lon ?? $rider->current_longitude,
                'notes' => "Customer OTP verified successfully.",
                'created_at' => Carbon::now(),
            ]);

            DeliveryEvent::create([
                'order_id' => $order->id,
                'delivery_assignment_id' => $assignment?->id,
                'event_type' => 'delivered',
                'latitude' => $lat ?? $rider->current_latitude,
                'longitude' => $lon ?? $rider->current_longitude,
                'notes' => "Order marked as delivered. Payout ₹{$payout} credited.",
                'created_at' => Carbon::now(),
            ]);

            return [
                'success' => true,
                'order_number' => $order->order_number,
                'status' => 'delivered',
                'payout' => $payout,
                'proof_id' => $proof->id,
            ];
        });
    }

    /**
     * Record live geolocation breadcrumb during active delivery.
     */
    public function recordTrackingBreadcrumb(
        Order $order,
        DeliveryPartner $rider,
        float $lat,
        float $lon,
        ?float $speed = null,
        ?float $heading = null,
        ?float $accuracy = null,
        ?int $battery = null
    ): void {
        DB::transaction(function () use ($order, $rider, $lat, $lon, $speed, $heading, $accuracy, $battery) {
            $rider->update([
                'current_latitude' => $lat,
                'current_longitude' => $lon,
                'last_location_updated_at' => Carbon::now(),
            ]);

            $order->deliveryTracking()->create([
                'delivery_partner_id' => $rider->id,
                'latitude' => $lat,
                'longitude' => $lon,
                'speed_mps' => $speed,
                'heading_deg' => $heading,
                'accuracy_meters' => $accuracy,
                'battery_level' => $battery,
                'recorded_at' => Carbon::now(),
            ]);
        });
    }
}
