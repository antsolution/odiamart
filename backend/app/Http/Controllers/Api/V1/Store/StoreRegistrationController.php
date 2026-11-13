<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Role;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreHour;
use App\Models\StoreStaff;
use App\Models\Supermarket;
use App\Models\UserRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StoreRegistrationController extends Controller
{
    /**
     * Register a new supermarket application.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'owner_name' => 'required|string|max:255',
            'contact_phone' => 'required|string|max:20',
            'contact_email' => 'required|email|max:255',
            'address' => 'required|string',
            'town' => 'required|string|max:100',
            'district' => 'required|string|max:100',
            'state' => 'nullable|string|max:100',
            'pincode' => ['required', 'string', 'regex:/^[1-9][0-9]{5}$/'],
            'pan_number' => ['required', 'string', 'size:10', 'regex:/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/'],
            'gst_number' => ['nullable', 'string', 'size:15', 'regex:/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/'],
            'fssai_license_number' => ['required', 'string', 'size:14', 'regex:/^[0-9]{14}$/'],
            'fssai_expiry_date' => 'nullable|date|after:today',
            'bank_account_name' => 'nullable|string|max:255',
            'bank_account_number' => 'nullable|string|max:30',
            'bank_ifsc' => ['nullable', 'string', 'size:11', 'regex:/^[A-Z]{4}0[A-Z0-9]{6}$/'],
            'bank_name' => 'nullable|string|max:100',
            'bank_branch' => 'nullable|string|max:100',
            'logo_url' => 'nullable|url|max:500',
            'banner_url' => 'nullable|url|max:500',
            'operating_hours_notes' => 'nullable|string|max:500',

            // Optional initial flagship branch
            'initial_branch_name' => 'nullable|string|max:255',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'delivery_radius_km' => 'nullable|numeric|min:1|max:30',
        ]);

        $store = DB::transaction(function () use ($validated, $request) {
            // 1. Create Store in pending state
            $store = Store::create([
                'name' => $validated['name'],
                'owner_name' => $validated['owner_name'],
                'contact_phone' => $validated['contact_phone'],
                'contact_email' => $validated['contact_email'],
                'address' => $validated['address'],
                'town' => $validated['town'],
                'district' => $validated['district'],
                'state' => $validated['state'] ?? 'Odisha',
                'pincode' => $validated['pincode'],
                'pan_number' => strtoupper($validated['pan_number']),
                'gst_number' => isset($validated['gst_number']) ? strtoupper($validated['gst_number']) : null,
                'fssai_license_number' => $validated['fssai_license_number'],
                'fssai_expiry_date' => $validated['fssai_expiry_date'] ?? null,
                'bank_account_name' => $validated['bank_account_name'] ?? null,
                'bank_account_number' => $validated['bank_account_number'] ?? null,
                'bank_ifsc' => isset($validated['bank_ifsc']) ? strtoupper($validated['bank_ifsc']) : null,
                'bank_name' => $validated['bank_name'] ?? null,
                'bank_branch' => $validated['bank_branch'] ?? null,
                'logo_url' => $validated['logo_url'] ?? null,
                'banner_url' => $validated['banner_url'] ?? null,
                'verification_status' => 'pending',
                'commission_rate' => 8.00,
                'is_active' => true,
                'operating_hours_notes' => $validated['operating_hours_notes'] ?? null,
            ]);

            // 2. Mirror into Supermarket for backward-compatibility
            Supermarket::updateOrCreate(
                ['slug' => $store->slug],
                [
                    'name' => $store->name,
                    'contact_email' => $store->contact_email,
                    'contact_phone' => $store->contact_phone,
                    'pan_number' => $store->pan_number,
                    'gst_number' => $store->gst_number,
                    'trade_license_number' => $store->fssai_license_number,
                    'verification_status' => 'pending_verification',
                    'commission_rate' => 8.00,
                    'is_active' => true,
                    'logo_url' => $store->logo_url,
                    'banner_url' => $store->banner_url,
                ]
            );

            // 3. Create initial flagship branch
            $branchName = $validated['initial_branch_name'] ?? ($store->name . ' - ' . $store->town . ' Main');
            $branch = StoreBranch::create([
                'store_id' => $store->id,
                'name' => $branchName,
                'contact_phone' => $store->contact_phone,
                'contact_email' => $store->contact_email,
                'address_line1' => $store->address,
                'town' => $store->town,
                'district' => $store->district,
                'state' => $store->state,
                'pincode' => $store->pincode,
                'latitude' => $validated['latitude'] ?? 20.2961000,
                'longitude' => $validated['longitude'] ?? 85.8245000,
                'delivery_radius_km' => $validated['delivery_radius_km'] ?? 6.0,
                'is_active' => true,
                'is_accepting_orders' => false, // Cannot accept orders until store is approved
                'status' => 'active',
            ]);

            // 4. Create default 7-day operating hours (07:00 to 22:00)
            $days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            foreach ($days as $day) {
                StoreHour::create([
                    'store_id' => $store->id,
                    'branch_id' => $branch->id,
                    'day_of_week' => $day,
                    'open_time' => '07:00:00',
                    'close_time' => '22:00:00',
                    'is_closed' => false,
                ]);
            }

            // 5. If authenticated user, associate as owner
            $user = $request->user();
            if ($user) {
                StoreStaff::create([
                    'store_id' => $store->id,
                    'branch_id' => $branch->id,
                    'user_id' => $user->id,
                    'store_role' => 'owner',
                    'is_primary' => true,
                    'is_active' => true,
                ]);

                $role = Role::where('name', 'store_owner')->first();
                if ($role) {
                    UserRole::firstOrCreate([
                        'user_id' => $user->id,
                        'role_id' => $role->id,
                    ]);
                }
            }

            AuditLog::record('store.registered', $store, null, [
                'name' => $store->name,
                'town' => $store->town,
                'fssai' => $store->fssai_license_number,
                'status' => 'pending',
            ]);

            return $store->load(['branches.hours']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Supermarket registration submitted successfully. Your account is currently pending administrative review.',
            'data' => $store
        ], 201);
    }
}
