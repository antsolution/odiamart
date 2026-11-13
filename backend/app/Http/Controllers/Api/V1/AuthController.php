<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Role;
use App\Models\User;
use App\Models\UserAddress;
use App\Models\UserSession;
use App\Services\Sms\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    protected OtpService $otpService;

    public function __construct(OtpService $otpService)
    {
        $this->otpService = $otpService;
    }

    /**
     * Authenticate user with Email/Phone and Password.
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|string',
            'password' => 'required|string',
            'device_name' => 'nullable|string',
        ]);

        $login = $request->input('email');
        $user = User::with(['roles.permissions', 'userRoles.role', 'userRoles.supermarket', 'userRoles.branch'])
            ->where('email', $login)
            ->orWhere('phone', $login)
            ->orWhere('phone', '+91' . preg_replace('/[^\d]/', '', $login))
            ->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Invalid credentials provided.'],
            ]);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Account is deactivated. Please contact OdiaMart support.'
            ], 403);
        }

        $deviceName = $request->input('device_name', 'web-client');
        $token = $user->createToken($deviceName)->plainTextToken;

        // Track Session
        $this->recordSession($user, $token, $deviceName, $request);

        AuditLog::record('user.login.password', $user);

        return response()->json([
            'success' => true,
            'message' => 'Login successful',
            'data' => $this->buildAuthPayload($user, $token),
        ]);
    }

    /**
     * Request a one-time password (OTP) via SMS.
     */
    public function requestOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'phone' => 'required|string|min:10|max:15',
            'purpose' => 'nullable|in:login,register,password_reset,delivery_handover',
        ]);

        $purpose = $validated['purpose'] ?? 'login';
        $result = $this->otpService->generateOtp($validated['phone'], $purpose, $request->ip());

        AuditLog::record('otp.requested', null, null, [
            'phone' => $result['phone'],
            'purpose' => $purpose,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'OTP dispatched successfully.',
            'data' => $result,
        ]);
    }

    /**
     * Verify phone-based OTP and authenticate or auto-provision customer.
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'phone' => 'required|string|min:10|max:15',
            'otp' => 'required|string|size:6',
            'purpose' => 'nullable|in:login,register,password_reset,delivery_handover',
            'device_name' => 'nullable|string',
        ]);

        $purpose = $validated['purpose'] ?? 'login';
        $this->otpService->verifyOtp($validated['phone'], $validated['otp'], $purpose);

        // Normalize phone number
        $cleanedPhone = preg_replace('/[^\d]/', '', $validated['phone']);
        $normalizedPhone = (strlen($cleanedPhone) === 10) ? '+91' . $cleanedPhone : '+' . $cleanedPhone;

        $user = User::with(['roles.permissions', 'userRoles.role'])
            ->where('phone', $normalizedPhone)
            ->first();

        // Auto-provision new customer account if not yet registered
        if (!$user) {
            $user = User::create([
                'name' => 'OdiaMart Shopper',
                'phone' => $normalizedPhone,
                'email' => 'user_' . substr(md5(uniqid()), 0, 8) . '@odiamart.local',
                'password' => Hash::make(bin2hex(random_bytes(16))),
                'role' => 'customer',
                'is_active' => true,
                'preferred_language' => 'or',
                'phone_verified_at' => now(),
            ]);

            $customerRole = Role::where('name', 'customer')->first();
            if ($customerRole) {
                $user->assignRole($customerRole);
            }

            AuditLog::record('user.autocreated.otp', $user);
        } else {
            if (!$user->phone_verified_at) {
                $user->update(['phone_verified_at' => now()]);
            }
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Account is suspended. Please contact OdiaMart support.'
            ], 403);
        }

        $deviceName = $request->input('device_name', 'otp-client');
        $token = $user->createToken($deviceName)->plainTextToken;

        $this->recordSession($user, $token, $deviceName, $request);
        AuditLog::record('user.login.otp', $user);

        return response()->json([
            'success' => true,
            'message' => 'OTP verified successfully.',
            'data' => $this->buildAuthPayload($user, $token),
        ]);
    }

    /**
     * Register a new customer.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:15|unique:users,phone',
            'password' => 'required|string|min:8|confirmed',
            'preferred_language' => 'nullable|in:en,or',
        ]);

        $cleanedPhone = preg_replace('/[^\d]/', '', $validated['phone']);
        $normalizedPhone = (strlen($cleanedPhone) === 10) ? '+91' . $cleanedPhone : '+' . $cleanedPhone;

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $normalizedPhone,
            'password' => Hash::make($validated['password']),
            'role' => 'customer',
            'preferred_language' => $validated['preferred_language'] ?? 'en',
            'is_active' => true,
        ]);

        $customerRole = Role::where('name', 'customer')->first();
        if ($customerRole) {
            $user->assignRole($customerRole);
        }

        $token = $user->createToken('customer-registration')->plainTextToken;
        $this->recordSession($user, $token, 'customer-registration', $request);

        AuditLog::record('user.register', $user);

        return response()->json([
            'success' => true,
            'message' => 'Registration successful',
            'data' => $this->buildAuthPayload($user, $token),
        ], 201);
    }

    /**
     * Get authenticated user profile with roles, permissions, and store context.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->load(['roles.permissions', 'userRoles.role', 'userRoles.supermarket', 'userRoles.branch', 'addresses']);

        return response()->json([
            'success' => true,
            'data' => $this->buildAuthPayload($user),
        ]);
    }

    /**
     * Update user profile information.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'sometimes|string|max:100',
            'preferred_language' => 'sometimes|in:en,or',
            'email' => "sometimes|email|unique:users,email,{$user->id}",
        ]);

        $oldValues = $user->only(array_keys($validated));
        $user->update($validated);

        AuditLog::record('user.profile.updated', $user, $oldValues, $user->only(array_keys($validated)));

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'data' => $user->fresh(),
        ]);
    }

    /**
     * Update account password (for staff & customer accounts).
     */
    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if (!Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['The provided current password does not match our records.'],
            ]);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        AuditLog::record('user.password.updated', $user);

        return response()->json([
            'success' => true,
            'message' => 'Password updated successfully.',
        ]);
    }

    /**
     * List user saved addresses.
     */
    public function getAddresses(Request $request): JsonResponse
    {
        $addresses = $request->user()->addresses()->orderBy('is_default', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => $addresses,
        ]);
    }

    /**
     * Add a new saved address.
     */
    public function storeAddress(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => 'nullable|in:home,work,other',
            'recipient_name' => 'required|string|max:100',
            'recipient_phone' => 'required|string|max:15',
            'address_line1' => 'required|string|max:255',
            'address_line2' => 'nullable|string|max:255',
            'landmark' => 'nullable|string|max:150',
            'city' => 'nullable|string|max:100',
            'district' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'pincode' => 'required|string|size:6',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
            'is_default' => 'nullable|boolean',
        ]);

        $user = $request->user();

        if (!empty($validated['is_default'])) {
            $user->addresses()->update(['is_default' => false]);
        }

        $address = $user->addresses()->create([
            'type' => $validated['type'] ?? 'home',
            'recipient_name' => $validated['recipient_name'],
            'recipient_phone' => $validated['recipient_phone'],
            'address_line1' => $validated['address_line1'],
            'address_line2' => $validated['address_line2'] ?? null,
            'landmark' => $validated['landmark'] ?? null,
            'city' => $validated['city'] ?? 'Bhubaneswar',
            'district' => $validated['district'] ?? 'Khordha',
            'state' => $validated['state'] ?? 'Odisha',
            'pincode' => $validated['pincode'],
            'latitude' => $validated['latitude'] ?? null,
            'longitude' => $validated['longitude'] ?? null,
            'is_default' => $validated['is_default'] ?? false,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Address saved successfully.',
            'data' => $address,
        ], 201);
    }

    /**
     * Delete a saved address.
     */
    public function deleteAddress(Request $request, string $id): JsonResponse
    {
        $address = $request->user()->addresses()
            ->where('uuid', $id)
            ->orWhere('id', $id)
            ->firstOrFail();

        $address->delete();

        return response()->json([
            'success' => true,
            'message' => 'Address deleted successfully.',
        ]);
    }

    /**
     * Revoke access token and logout.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user) {
            $tokenId = $user->currentAccessToken()->id;
            $user->currentAccessToken()->delete();

            UserSession::where('user_id', $user->id)
                ->where('token_id', (string) $tokenId)
                ->update(['is_revoked' => true]);

            AuditLog::record('user.logout', $user);
        }

        return response()->json([
            'success' => true,
            'message' => 'Successfully logged out.'
        ]);
    }

    // ==========================================
    // HELPERS
    // ==========================================

    private function recordSession(User $user, string $token, string $deviceName, Request $request): void
    {
        $tokenId = explode('|', $token)[0] ?? null;

        UserSession::create([
            'user_id' => $user->id,
            'token_id' => $tokenId,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'device_name' => $deviceName,
            'last_active_at' => now(),
            'is_revoked' => false,
        ]);
    }

    private function buildAuthPayload(User $user, ?string $token = null): array
    {
        $userRoles = $user->userRoles()->with(['role', 'supermarket', 'branch'])->get();

        $assignedRoles = $userRoles->map(fn ($ur) => [
            'name' => $ur->role->name,
            'display_name' => $ur->role->display_name,
            'scope' => $ur->role->scope,
            'supermarket' => $ur->supermarket ? [
                'id' => $ur->supermarket->id,
                'uuid' => $ur->supermarket->uuid,
                'name' => $ur->supermarket->name,
                'slug' => $ur->supermarket->slug,
            ] : null,
            'branch' => $ur->branch ? [
                'id' => $ur->branch->id,
                'uuid' => $ur->branch->uuid,
                'name' => $ur->branch->name,
                'branch_code' => $ur->branch->branch_code,
            ] : null,
        ]);

        $permissions = $user->getAllPermissions();

        // Primary store context if applicable
        $primaryStoreUser = $userRoles->first(fn ($ur) => $ur->supermarket !== null);
        $storeContext = $primaryStoreUser ? [
            'supermarket' => $primaryStoreUser->supermarket,
            'branch' => $primaryStoreUser->branch,
            'role' => $primaryStoreUser->role->name,
        ] : null;

        $payload = [
            'user' => [
                'id' => $user->id,
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'preferred_language' => $user->preferred_language,
                'phone_verified' => !empty($user->phone_verified_at),
                'email_verified' => !empty($user->email_verified_at),
            ],
            'roles' => $assignedRoles,
            'permissions' => $permissions,
            'store_context' => $storeContext,
        ];

        if ($token) {
            $payload['token'] = $token;
        }

        return $payload;
    }
}
