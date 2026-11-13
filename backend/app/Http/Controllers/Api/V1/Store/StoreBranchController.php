<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\DeliveryZone;
use App\Models\DeliveryZonePincode;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreHour;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StoreBranchController extends Controller
{
    private function resolveCurrentStore(Request $request): ?Store
    {
        $store = $request->attributes->get('current_store');
        if (!$store) {
            $supermarket = $request->attributes->get('current_supermarket');
            $store = $supermarket ? Store::where('slug', $supermarket->slug)->first() : null;
        }
        return $store;
    }

    /**
     * List all branches belonging to the store.
     */
    public function index(Request $request): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $branches = $store->branches()
            ->with(['hours', 'deliveryZones.pincodes'])
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $branches
        ]);
    }

    /**
     * Create a new branch for the supermarket.
     */
    public function store(Request $request): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'branch_code' => 'nullable|string|max:20|unique:store_branches,branch_code',
            'contact_phone' => 'required|string|max:20',
            'contact_email' => 'nullable|email|max:255',
            'address_line1' => 'required|string',
            'address_line2' => 'nullable|string',
            'town' => 'required|string|max:100',
            'district' => 'required|string|max:100',
            'state' => 'nullable|string|max:100',
            'pincode' => ['required', 'string', 'regex:/^[1-9][0-9]{5}$/'],
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'delivery_radius_km' => 'nullable|numeric|min:1|max:30',
            'is_accepting_orders' => 'nullable|boolean',
            'operating_hours' => 'nullable|array',
        ]);

        $branch = DB::transaction(function () use ($store, $validated) {
            $branch = StoreBranch::create([
                'store_id' => $store->id,
                'name' => $validated['name'],
                'branch_code' => $validated['branch_code'] ?? null,
                'contact_phone' => $validated['contact_phone'],
                'contact_email' => $validated['contact_email'] ?? null,
                'address_line1' => $validated['address_line1'],
                'address_line2' => $validated['address_line2'] ?? null,
                'town' => $validated['town'],
                'district' => $validated['district'],
                'state' => $validated['state'] ?? 'Odisha',
                'pincode' => $validated['pincode'],
                'latitude' => $validated['latitude'],
                'longitude' => $validated['longitude'],
                'delivery_radius_km' => $validated['delivery_radius_km'] ?? 6.0,
                'is_active' => true,
                'is_accepting_orders' => $store->isApproved() ? ($validated['is_accepting_orders'] ?? true) : false,
                'status' => 'active',
            ]);

            // Create hours
            $days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            $hoursInput = $validated['operating_hours'] ?? [];

            foreach ($days as $day) {
                $dayData = $hoursInput[$day] ?? [];
                StoreHour::create([
                    'store_id' => $store->id,
                    'branch_id' => $branch->id,
                    'day_of_week' => $day,
                    'open_time' => $dayData['open_time'] ?? '07:00:00',
                    'close_time' => $dayData['close_time'] ?? '22:00:00',
                    'is_closed' => $dayData['is_closed'] ?? false,
                ]);
            }

            // Create default core delivery zone
            $zone = DeliveryZone::create([
                'branch_id' => $branch->id,
                'name' => $branch->name . ' Core Express Zone',
                'max_delivery_distance_km' => min(5.0, (float)($validated['delivery_radius_km'] ?? 6.0)),
                'base_delivery_fee' => 25.00,
                'free_delivery_threshold' => 499.00,
                'estimated_delivery_minutes_min' => 20,
                'estimated_delivery_minutes_max' => 40,
                'is_active' => true,
            ]);

            DeliveryZonePincode::create([
                'delivery_zone_id' => $zone->id,
                'pincode' => $branch->pincode,
                'locality_name' => $branch->town,
                'is_serviceable' => true,
            ]);

            AuditLog::record('branch.created', $branch);

            return $branch->load(['hours', 'deliveryZones.pincodes']);
        });

        return response()->json([
            'success' => true,
            'message' => 'New branch created successfully.',
            'data' => $branch
        ], 201);
    }

    /**
     * Show single branch details.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $branch = $store->branches()
            ->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))
            ->with(['hours', 'deliveryZones.pincodes', 'staff.user'])
            ->first();

        if (!$branch) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: Branch not found or belongs to another supermarket.'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'data' => $branch
        ]);
    }

    /**
     * Update branch details.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $branch = $store->branches()->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))->first();
        if (!$branch) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: Branch not found or belongs to another supermarket.'
            ], 403);
        }

        $validated = $request->validate([
            'name' => 'nullable|string|max:255',
            'contact_phone' => 'nullable|string|max:20',
            'contact_email' => 'nullable|email|max:255',
            'address_line1' => 'nullable|string',
            'address_line2' => 'nullable|string',
            'town' => 'nullable|string|max:100',
            'district' => 'nullable|string|max:100',
            'pincode' => ['nullable', 'string', 'regex:/^[1-9][0-9]{5}$/'],
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'delivery_radius_km' => 'nullable|numeric|min:1|max:30',
        ]);

        $oldValues = $branch->only(array_keys($validated));
        $branch->update($validated);

        AuditLog::record('branch.updated', $branch, $oldValues, $branch->only(array_keys($validated)));

        return response()->json([
            'success' => true,
            'message' => 'Branch updated successfully.',
            'data' => $branch->fresh(['hours', 'deliveryZones.pincodes'])
        ]);
    }

    /**
     * Update branch operational status or order accepting toggle.
     */
    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $branch = $store->branches()->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))->first();
        if (!$branch) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: Branch not found or belongs to another supermarket.'
            ], 403);
        }

        $validated = $request->validate([
            'is_accepting_orders' => 'nullable|boolean',
            'status' => 'nullable|in:active,inactive,temporarily_closed',
            'is_active' => 'nullable|boolean',
        ]);

        // Unverified stores cannot accept orders
        if (isset($validated['is_accepting_orders']) && $validated['is_accepting_orders'] === true && !$store->isApproved()) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot accept customer orders: Supermarket is pending verification.'
            ], 422);
        }

        $oldValues = $branch->only(array_keys($validated));
        $branch->update($validated);

        AuditLog::record('branch.status_updated', $branch, $oldValues, $branch->only(array_keys($validated)));

        return response()->json([
            'success' => true,
            'message' => 'Branch status updated successfully.',
            'data' => $branch
        ]);
    }

    /**
     * Update weekly operating hours for branch.
     */
    public function updateHours(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $branch = $store->branches()->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))->first();
        if (!$branch) {
            return response()->json(['success' => false, 'message' => 'Branch not found.'], 403);
        }

        $validated = $request->validate([
            'hours' => 'required|array',
            'hours.*.day_of_week' => 'required|in:monday,tuesday,wednesday,thursday,friday,saturday,sunday',
            'hours.*.open_time' => 'required|date_format:H:i:s,H:i',
            'hours.*.close_time' => 'required|date_format:H:i:s,H:i',
            'hours.*.is_closed' => 'required|boolean',
        ]);

        foreach ($validated['hours'] as $hourData) {
            StoreHour::updateOrCreate(
                ['branch_id' => $branch->id, 'day_of_week' => $hourData['day_of_week']],
                [
                    'store_id' => $store->id,
                    'open_time' => $hourData['open_time'],
                    'close_time' => $hourData['close_time'],
                    'is_closed' => $hourData['is_closed'],
                ]
            );
        }

        AuditLog::record('branch.hours_updated', $branch);

        return response()->json([
            'success' => true,
            'message' => 'Branch operating hours updated successfully.',
            'data' => $branch->hours()->get()
        ]);
    }

    /**
     * Manage Delivery Zones for Branch.
     */
    public function storeZone(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        $branch = $store?->branches()->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))->first();
        if (!$branch) {
            return response()->json(['success' => false, 'message' => 'Branch not found.'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'max_delivery_distance_km' => 'required|numeric|min:1|max:30',
            'base_delivery_fee' => 'required|numeric|min:0',
            'free_delivery_threshold' => 'nullable|numeric|min:0',
            'estimated_delivery_minutes_min' => 'required|integer|min:15|max:60',
            'estimated_delivery_minutes_max' => 'required|integer|min:20|max:120',
            'pincodes' => 'required|array|min:1',
            'pincodes.*' => ['string', 'regex:/^[1-9][0-9]{5}$/'],
        ]);

        $zone = DB::transaction(function () use ($branch, $validated) {
            $zone = DeliveryZone::create([
                'branch_id' => $branch->id,
                'name' => $validated['name'],
                'max_delivery_distance_km' => $validated['max_delivery_distance_km'],
                'base_delivery_fee' => $validated['base_delivery_fee'],
                'free_delivery_threshold' => $validated['free_delivery_threshold'] ?? 499.00,
                'estimated_delivery_minutes_min' => $validated['estimated_delivery_minutes_min'],
                'estimated_delivery_minutes_max' => $validated['estimated_delivery_minutes_max'],
                'is_active' => true,
            ]);

            foreach ($validated['pincodes'] as $pin) {
                DeliveryZonePincode::firstOrCreate([
                    'delivery_zone_id' => $zone->id,
                    'pincode' => $pin,
                ], [
                    'locality_name' => $branch->town,
                    'is_serviceable' => true,
                ]);
            }

            return $zone->load('pincodes');
        });

        return response()->json([
            'success' => true,
            'message' => 'Delivery zone configured successfully.',
            'data' => $zone
        ], 201);
    }
}
