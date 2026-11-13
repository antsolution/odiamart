<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Role;
use App\Models\Store;
use App\Models\StoreStaff;
use App\Models\User;
use App\Models\UserRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class StoreStaffController extends Controller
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
     * List all staff assigned to the supermarket.
     */
    public function index(Request $request): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $staff = $store->staff()
            ->with(['user:id,uuid,name,email,phone,is_active', 'branch:id,uuid,name,branch_code'])
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $staff
        ]);
    }

    /**
     * Invite / Add a new staff member to the store.
     */
    public function store(Request $request): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => ['required', 'string', 'max:20'],
            'store_role' => 'required|in:owner,manager,cashier,inventory_manager,order_picker,delivery_manager',
            'branch_id' => 'nullable',
        ]);

        // Branch verification
        $branch = null;
        if (!empty($validated['branch_id'])) {
            $branch = $store->branches()
                ->where(fn ($q) => $q->where('uuid', $validated['branch_id'])->orWhere('id', $validated['branch_id']))
                ->first();

            if (!$branch) {
                return response()->json([
                    'success' => false,
                    'message' => 'Forbidden: The selected branch does not belong to your supermarket.'
                ], 403);
            }
        }

        $staffRecord = DB::transaction(function () use ($store, $branch, $validated, $request) {
            // Find or create User
            $user = User::firstOrCreate(
                ['email' => $validated['email']],
                [
                    'name' => $validated['name'],
                    'phone' => $validated['phone'],
                    'password' => Hash::make(Str::random(16)),
                    'role' => $validated['store_role'] === 'owner' ? 'store_owner' :
                        ($validated['store_role'] === 'manager' ? 'store_manager' :
                        ($validated['store_role'] === 'cashier' ? 'cashier' :
                        ($validated['store_role'] === 'inventory_manager' ? 'inventory_manager' :
                        ($validated['store_role'] === 'order_picker' ? 'order_picker' : 'delivery_manager')))),
                    'is_active' => true,
                    'preferred_language' => 'or',
                ]
            );

            // Assign RBAC Role
            $rbacRoleName = match ($validated['store_role']) {
                'owner' => 'store_owner',
                'manager' => 'store_manager',
                'cashier' => 'cashier',
                'inventory_manager' => 'inventory_manager',
                'order_picker' => 'order_picker',
                'delivery_manager' => 'delivery_manager',
            };

            $role = Role::where('name', $rbacRoleName)->first();
            if ($role) {
                UserRole::firstOrCreate([
                    'user_id' => $user->id,
                    'role_id' => $role->id,
                ]);
            }

            // Create StoreStaff record
            $staff = StoreStaff::create([
                'store_id' => $store->id,
                'branch_id' => $branch?->id,
                'user_id' => $user->id,
                'store_role' => $validated['store_role'],
                'is_primary' => false,
                'is_active' => true,
                'invited_by' => $request->user()?->id,
            ]);

            AuditLog::record('store.staff_invited', $staff, null, [
                'store_id' => $store->id,
                'user_id' => $user->id,
                'role' => $validated['store_role'],
            ]);

            return $staff->load(['user', 'branch']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Staff member added successfully.',
            'data' => $staffRecord
        ], 201);
    }

    /**
     * Update staff member role or branch assignment.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $staff = $store->staff()->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))->first();
        if (!$staff) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: Staff member not found or belongs to another supermarket.'
            ], 403);
        }

        $validated = $request->validate([
            'store_role' => 'nullable|in:owner,manager,cashier,inventory_manager,order_picker,delivery_manager',
            'is_active' => 'nullable|boolean',
            'branch_id' => 'nullable',
        ]);

        if (array_key_exists('branch_id', $validated) && !empty($validated['branch_id'])) {
            $branch = $store->branches()
                ->where(fn ($q) => $q->where('uuid', $validated['branch_id'])->orWhere('id', $validated['branch_id']))
                ->first();
            if (!$branch) {
                return response()->json(['success' => false, 'message' => 'Branch does not belong to this store.'], 403);
            }
            $validated['branch_id'] = $branch->id;
        }

        $oldValues = $staff->only(['store_role', 'is_active', 'branch_id']);
        $staff->update($validated);

        AuditLog::record('store.staff_updated', $staff, $oldValues, $staff->only(['store_role', 'is_active', 'branch_id']));

        return response()->json([
            'success' => true,
            'message' => 'Staff member updated successfully.',
            'data' => $staff->fresh(['user', 'branch'])
        ]);
    }

    /**
     * Remove staff member from store.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $staff = $store->staff()->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))->first();
        if (!$staff) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: Staff member not found or belongs to another supermarket.'
            ], 403);
        }

        if ($staff->is_primary && $staff->store_role === 'owner') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot remove the primary store owner.'
            ], 422);
        }

        $staff->delete();

        AuditLog::record('store.staff_removed', $staff);

        return response()->json([
            'success' => true,
            'message' => 'Staff member removed from supermarket successfully.'
        ]);
    }
}
