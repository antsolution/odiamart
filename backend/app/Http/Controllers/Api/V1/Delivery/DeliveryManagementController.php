<?php

namespace App\Http\Controllers\Api\V1\Delivery;

use App\Http\Controllers\Controller;
use App\Models\DeliveryAssignment;
use App\Models\DeliveryPartner;
use App\Models\DeliveryPricing;
use App\Models\Order;
use App\Models\RiderAvailability;
use App\Models\RiderDocument;
use App\Policies\OrderPolicy;
use App\Services\Delivery\DispatchService;
use App\Services\Delivery\EtaEstimationService;
use App\Services\Routing\RoutingManager;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DeliveryManagementController extends Controller
{
    protected DispatchService $dispatchService;
    protected EtaEstimationService $etaService;

    public function __construct(
        DispatchService $dispatchService,
        EtaEstimationService $etaService
    ) {
        $this->dispatchService = $dispatchService;
        $this->etaService = $etaService;
    }

    /**
     * Get or create delivery partner profile for authenticated user.
     */
    protected function getOrCreateRider(Request $request): DeliveryPartner
    {
        $user = $request->user();
        $rider = DeliveryPartner::where('user_id', $user->id)->first();

        if (!$rider) {
            $code = 'ODIA-RDR-' . str_pad((string) $user->id, 4, '0', STR_PAD_LEFT);
            $rider = DeliveryPartner::firstOrCreate(
                ['user_id' => $user->id],
                [
                    'rider_code' => $code,
                    'phone' => $user->phone ?? '9876543210',
                    'vehicle_type' => 'bike',
                    'verification_status' => 'verified', // Auto-verified for seamless testing/demo
                    'is_online' => true,
                    'active_status' => 'active',
                    'current_latitude' => 20.2961,
                    'current_longitude' => 85.8245,
                ]
            );
        }

        return $rider;
    }

    // ==========================================
    // RIDER ONBOARDING & PROFILE
    // ==========================================

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'vehicle_type' => 'required|in:bike,scooter,ev,bicycle',
            'vehicle_number' => 'nullable|string|max:50',
            'driving_licence_number' => 'nullable|string|max:100',
            'pan_number' => 'nullable|string|max:20',
            'bank_account_name' => 'nullable|string|max:150',
            'bank_account_number' => 'nullable|string|max:50',
            'bank_ifsc' => 'nullable|string|max:20',
        ]);

        $user = $request->user();

        if ($user->deliveryPartner) {
            return response()->json([
                'success' => false,
                'message' => 'Delivery partner profile already exists.',
                'data' => $user->deliveryPartner,
            ], 409);
        }

        $code = 'ODIA-RDR-' . strtoupper(Str::random(6));

        $rider = DeliveryPartner::create(array_merge($validated, [
            'user_id' => $user->id,
            'rider_code' => $code,
            'phone' => $user->phone,
            'verification_status' => 'pending',
            'is_online' => false,
            'active_status' => 'active',
        ]));

        return response()->json([
            'success' => true,
            'message' => 'Delivery partner profile registered successfully. Please submit documents for verification.',
            'data' => $rider,
        ], 201);
    }

    public function getProfile(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);
        $rider->load(['documents', 'activeAssignment.order.addresses', 'activeAssignment.order.branch.store']);

        return response()->json([
            'success' => true,
            'data' => $rider,
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);

        $validated = $request->validate([
            'vehicle_type' => 'sometimes|in:bike,scooter,ev,bicycle',
            'vehicle_number' => 'sometimes|string|max:50',
            'driving_licence_number' => 'sometimes|string|max:100',
            'bank_account_name' => 'sometimes|string|max:150',
            'bank_account_number' => 'sometimes|string|max:50',
            'bank_ifsc' => 'sometimes|string|max:20',
        ]);

        $rider->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'data' => $rider,
        ]);
    }

    public function uploadDocument(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);

        $validated = $request->validate([
            'document_type' => 'required|in:driving_licence,rc_book,aadhaar_card,pan_card,vehicle_insurance',
            'document_number' => 'nullable|string|max:100',
            'document_url' => 'required|string|max:255',
        ]);

        $doc = RiderDocument::updateOrCreate(
            [
                'delivery_partner_id' => $rider->id,
                'document_type' => $validated['document_type'],
            ],
            [
                'document_number' => $validated['document_number'] ?? null,
                'document_url' => $validated['document_url'],
                'verification_status' => 'pending',
                'rejection_reason' => null,
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Document submitted for verification.',
            'data' => $doc,
        ], 201);
    }

    public function getDocuments(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);

        return response()->json([
            'success' => true,
            'data' => $rider->documents,
        ]);
    }

    // ==========================================
    // AVAILABILITY & LIVE LOCATION
    // ==========================================

    public function toggleAvailability(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);

        $validated = $request->validate([
            'is_online' => 'required|boolean',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
            'battery_percentage' => 'nullable|integer|min:0|max:100',
            'app_version' => 'nullable|string|max:20',
        ]);

        $rider->update([
            'is_online' => $validated['is_online'],
            'current_latitude' => $validated['latitude'] ?? $rider->current_latitude,
            'current_longitude' => $validated['longitude'] ?? $rider->current_longitude,
            'last_location_updated_at' => Carbon::now(),
        ]);

        RiderAvailability::create([
            'delivery_partner_id' => $rider->id,
            'is_online' => $validated['is_online'],
            'latitude' => $validated['latitude'] ?? $rider->current_latitude,
            'longitude' => $validated['longitude'] ?? $rider->current_longitude,
            'started_at' => Carbon::now(),
            'battery_percentage' => $validated['battery_percentage'] ?? null,
            'app_version' => $validated['app_version'] ?? '1.0.0',
        ]);

        return response()->json([
            'success' => true,
            'message' => $rider->is_online ? 'You are now ONLINE to receive orders.' : 'You are now OFFLINE.',
            'data' => [
                'is_online' => $rider->is_online,
                'latitude' => $rider->current_latitude,
                'longitude' => $rider->current_longitude,
            ],
        ]);
    }

    public function updateLocation(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);

        $validated = $request->validate([
            'latitude' => 'required|numeric',
            'longitude' => 'required|numeric',
            'speed_mps' => 'nullable|numeric',
            'heading_deg' => 'nullable|numeric',
            'accuracy_meters' => 'nullable|numeric',
            'battery_level' => 'nullable|integer',
            'order_id' => 'nullable|exists:orders,id',
        ]);

        $rider->update([
            'current_latitude' => $validated['latitude'],
            'current_longitude' => $validated['longitude'],
            'last_location_updated_at' => Carbon::now(),
        ]);

        if (!empty($validated['order_id'])) {
            $order = Order::find($validated['order_id']);
            if ($order && $order->rider_id === $rider->id) {
                $this->dispatchService->recordTrackingBreadcrumb(
                    $order,
                    $rider,
                    $validated['latitude'],
                    $validated['longitude'],
                    $validated['speed_mps'] ?? null,
                    $validated['heading_deg'] ?? null,
                    $validated['accuracy_meters'] ?? null,
                    $validated['battery_level'] ?? null
                );
            }
        }

        return response()->json([
            'success' => true,
            'data' => [
                'latitude' => $rider->current_latitude,
                'longitude' => $rider->current_longitude,
                'updated_at' => $rider->last_location_updated_at,
            ],
        ]);
    }

    // ==========================================
    // ASSIGNMENTS & ACTIVE TASKS
    // ==========================================

    public function getAssignments(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);

        // Auto-expire any stale offered assignments
        $this->dispatchService->expireTimedOutAssignments();

        $assignments = DeliveryAssignment::where('delivery_partner_id', $rider->id)
            ->with(['order.branch.store', 'order.addresses', 'order.items'])
            ->latest()
            ->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $assignments,
        ]);
    }

    public function getActiveTask(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);

        $assignment = DeliveryAssignment::where('delivery_partner_id', $rider->id)
            ->whereIn('status', ['offered', 'accepted'])
            ->with(['order.branch.store', 'order.addresses', 'order.items'])
            ->latest()
            ->first();

        if (!$assignment) {
            return response()->json([
                'success' => true,
                'data' => null,
                'message' => 'No active delivery task at the moment.',
            ]);
        }

        $order = $assignment->order;
        $branch = $order->branch;
        $address = $order->addresses()->latest()->first();

        // Generate direct map navigation links
        $pickupLat = $branch ? $branch->latitude : 20.2961;
        $pickupLon = $branch ? $branch->longitude : 85.8245;
        $dropLat = $address ? $address->latitude : 20.3000;
        $dropLon = $address ? $address->longitude : 85.8300;

        $pickupMapUrl = "https://www.google.com/maps/dir/?api=1&destination={$pickupLat},{$pickupLon}";
        $dropMapUrl = "https://www.google.com/maps/dir/?api=1&destination={$dropLat},{$dropLon}";

        return response()->json([
            'success' => true,
            'data' => [
                'assignment' => $assignment,
                'order' => $order,
                'pickup_info' => [
                    'store_name' => $branch?->store?->name ?? 'OdiaMart Supermarket',
                    'branch_name' => $branch?->name ?? 'Main Branch',
                    'address' => $branch?->address_line1 ?? 'Bhubaneswar',
                    'phone' => $branch?->contact_phone ?? '+919876543210',
                    'latitude' => $pickupLat,
                    'longitude' => $pickupLon,
                    'navigation_url' => $pickupMapUrl,
                ],
                'drop_info' => [
                    'recipient_name' => $address?->recipient_name ?? $order->customer_name,
                    'phone' => $address?->phone_number ?? $order->customer_phone,
                    'address_line1' => $address?->address_line1 ?? $order->delivery_address_snapshot['address_line1'] ?? '',
                    'landmark' => $address?->landmark ?? '',
                    'pincode' => $address?->pincode ?? $order->delivery_pincode,
                    'latitude' => $dropLat,
                    'longitude' => $dropLon,
                    'navigation_url' => $dropMapUrl,
                ],
                'items_count' => $order->items->count(),
                'total_amount' => (float) $order->total_amount,
                'payment_method' => $order->payment_method,
                'payment_status' => $order->payment_status,
                'estimated_payout' => (float) $assignment->estimated_payout,
                'distance_km' => (float) $assignment->distance_km,
                'expires_in_seconds' => $assignment->status === 'offered' ? max(0, Carbon::now()->diffInSeconds($assignment->expires_at, false)) : 0,
            ],
        ]);
    }

    public function acceptAssignment(Request $request, int $id): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);
        $assignment = DeliveryAssignment::findOrFail($id);

        try {
            $accepted = $this->dispatchService->acceptAssignment($assignment, $rider);
            return response()->json([
                'success' => true,
                'message' => 'Delivery assignment accepted. Please proceed to the supermarket for order pickup.',
                'data' => $accepted,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function rejectAssignment(Request $request, int $id): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);
        $assignment = DeliveryAssignment::findOrFail($id);

        $validated = $request->validate([
            'reason' => 'nullable|string|max:255',
        ]);

        try {
            $rejected = $this->dispatchService->rejectAssignment($assignment, $rider, $validated['reason'] ?? null);
            return response()->json([
                'success' => true,
                'message' => 'Delivery assignment declined.',
                'data' => $rejected,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    // ==========================================
    // EXECUTION & DOORSTEP OTP
    // ==========================================

    public function confirmPickup(Request $request, string $orderNumber): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);
        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        $validated = $request->validate([
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
        ]);

        try {
            $updatedOrder = $this->dispatchService->confirmPickup(
                $order,
                $rider,
                $validated['latitude'] ?? null,
                $validated['longitude'] ?? null
            );

            return response()->json([
                'success' => true,
                'message' => 'Order picked up from store. Please proceed to the customer address.',
                'data' => [
                    'order_number' => $updatedOrder->order_number,
                    'status' => $updatedOrder->order_lifecycle_status,
                    'picked_up_at' => $updatedOrder->picked_up_at,
                ],
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function verifyDeliveryOtp(Request $request, string $orderNumber): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);
        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        $validated = $request->validate([
            'otp' => 'required|string|size:4',
            'photo_url' => 'nullable|string|max:255',
            'signature_url' => 'nullable|string|max:255',
            'notes' => 'nullable|string',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
        ]);

        try {
            $result = $this->dispatchService->verifyDeliveryOtpAndComplete(
                $order,
                $rider,
                $validated['otp'],
                $validated['photo_url'] ?? null,
                $validated['signature_url'] ?? null,
                $validated['notes'] ?? null,
                $validated['latitude'] ?? null,
                $validated['longitude'] ?? null
            );

            return response()->json([
                'success' => true,
                'message' => 'Customer OTP verified successfully. Delivery completed! Payout has been credited.',
                'data' => $result,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    // ==========================================
    // EARNINGS & HISTORY
    // ==========================================

    public function getHistory(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);

        $history = DeliveryAssignment::where('delivery_partner_id', $rider->id)
            ->where('status', 'completed')
            ->with(['order.branch.store', 'order.addresses'])
            ->latest()
            ->paginate(20);

        return response()->json([
            'success' => true,
            'data' => $history,
        ]);
    }

    public function getEarnings(Request $request): JsonResponse
    {
        $rider = $this->getOrCreateRider($request);

        $today = Carbon::today();
        $thisWeek = Carbon::now()->startOfWeek();

        $todayEarnings = (float) DeliveryAssignment::where('delivery_partner_id', $rider->id)
            ->where('status', 'completed')
            ->whereDate('updated_at', $today)
            ->sum('estimated_payout');

        $weekEarnings = (float) DeliveryAssignment::where('delivery_partner_id', $rider->id)
            ->where('status', 'completed')
            ->where('updated_at', '>=', $thisWeek)
            ->sum('estimated_payout');

        return response()->json([
            'success' => true,
            'data' => [
                'total_earnings' => (float) $rider->total_earnings,
                'today_earnings' => $todayEarnings,
                'week_earnings' => $weekEarnings,
                'total_trips' => (int) $rider->total_deliveries_completed,
                'rating' => (float) $rider->rating,
            ],
        ]);
    }

    // ==========================================
    // DISPATCH MANAGEMENT (STORE / ADMIN)
    // ==========================================

    public function getCandidates(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        $user = $request->user();
        if (!$user->isPlatformStaff() && !(new OrderPolicy())->belongsToOrderStore($user, $order)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You cannot inspect dispatch candidates for another store.',
            ], 403);
        }

        $candidates = $this->dispatchService->findCandidates($order);

        return response()->json([
            'success' => true,
            'order_number' => $order->order_number,
            'candidates_count' => $candidates->count(),
            'data' => $candidates,
        ]);
    }

    public function assignManually(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_number' => 'required|exists:orders,order_number',
            'delivery_partner_id' => 'required|exists:delivery_partners,id',
            'timeout_seconds' => 'nullable|integer|min:30|max:300',
        ]);

        $order = Order::where('order_number', $validated['order_number'])->firstOrFail();

        $user = $request->user();
        if (!$user->isPlatformStaff() && !(new OrderPolicy())->belongsToOrderStore($user, $order)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You cannot assign riders for another store.',
            ], 403);
        }

        try {
            $assignment = $this->dispatchService->assignManually(
                $order,
                $validated['delivery_partner_id'],
                $validated['timeout_seconds'] ?? 90
            );

            return response()->json([
                'success' => true,
                'message' => 'Order assigned to rider successfully.',
                'data' => $assignment,
            ], 201);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function autoAssign(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        $user = $request->user();
        if (!$user->isPlatformStaff() && !(new OrderPolicy())->belongsToOrderStore($user, $order)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You cannot auto-assign riders for another store.',
            ], 403);
        }

        $assignment = $this->dispatchService->autoAssign($order);

        if (!$assignment) {
            return response()->json([
                'success' => false,
                'message' => 'No eligible nearby delivery partners available at this time.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Order automatically offered to closest available rider.',
            'data' => $assignment,
        ]);
    }

    public function getDispatchMonitor(Request $request): JsonResponse
    {
        $activeDeliveries = Order::whereIn('order_lifecycle_status', ['rider_assigned', 'picked_up', 'out_for_delivery'])
            ->with(['deliveryPartner.user', 'branch.store', 'addresses'])
            ->latest()
            ->get();

        $onlineRiders = DeliveryPartner::where('is_online', true)
            ->with('user')
            ->get();

        $pendingDispatch = Order::whereIn('order_lifecycle_status', ['confirmed', 'accepted', 'picking', 'packed'])
            ->whereNull('rider_id')
            ->with(['branch.store', 'addresses'])
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'active_deliveries' => $activeDeliveries,
                'online_riders' => $onlineRiders,
                'pending_dispatch' => $pendingDispatch,
                'stats' => [
                    'active_count' => $activeDeliveries->count(),
                    'online_riders_count' => $onlineRiders->count(),
                    'pending_dispatch_count' => $pendingDispatch->count(),
                ],
            ],
        ]);
    }

    public function calculateEta(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'store_latitude' => 'required|numeric',
            'store_longitude' => 'required|numeric',
            'customer_latitude' => 'required|numeric',
            'customer_longitude' => 'required|numeric',
            'items_count' => 'nullable|integer|min:1',
            'active_orders' => 'nullable|integer|min:0',
            'nearby_riders' => 'nullable|integer|min:0',
            'delay_minutes' => 'nullable|integer|min:0',
        ]);

        $eta = $this->etaService->estimate(
            $validated['store_latitude'],
            $validated['store_longitude'],
            $validated['customer_latitude'],
            $validated['customer_longitude'],
            $validated['items_count'] ?? 3,
            $validated['active_orders'] ?? 0,
            $validated['nearby_riders'] ?? 2,
            $validated['delay_minutes'] ?? 0
        );

        return response()->json([
            'success' => true,
            'data' => $eta,
        ]);
    }
}
