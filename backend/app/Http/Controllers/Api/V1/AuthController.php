<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Authenticate user and issue API bearer token.
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|string',
            'password' => 'required|string',
            'device_name' => 'nullable|string',
        ]);

        $login = $request->input('email');
        $user = User::where('email', $login)
            ->orWhere('phone', $login)
            ->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Invalid credentials provided.'],
            ]);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Account is suspended or deactivated. Contact OdiaMart support.'
            ], 403);
        }

        $deviceName = $request->input('device_name', 'web-client');
        $token = $user->createToken($deviceName)->plainTextToken;

        // Fetch store associations if user is store staff
        $storeContext = null;
        if ($user->isStoreStaff()) {
            $storeUser = $user->storeUsers()->with(['supermarket', 'branch'])->first();
            if ($storeUser) {
                $storeContext = [
                    'supermarket' => $storeUser->supermarket,
                    'branch' => $storeUser->branch,
                    'store_role' => $storeUser->store_role,
                ];
            }
        }

        AuditLog::record('user.login', $user);

        return response()->json([
            'success' => true,
            'message' => 'Login successful',
            'data' => [
                'token' => $token,
                'user' => [
                    'id' => $user->id,
                    'uuid' => $user->uuid,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'role' => $user->role,
                    'preferred_language' => $user->preferred_language,
                ],
                'store_context' => $storeContext,
            ]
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

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'password' => Hash::make($validated['password']),
            'role' => 'customer',
            'preferred_language' => $validated['preferred_language'] ?? 'en',
            'is_active' => true,
        ]);

        $token = $user->createToken('customer-pwa')->plainTextToken;

        AuditLog::record('user.register', $user);

        return response()->json([
            'success' => true,
            'message' => 'Registration successful',
            'data' => [
                'token' => $token,
                'user' => [
                    'id' => $user->id,
                    'uuid' => $user->uuid,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'role' => $user->role,
                    'preferred_language' => $user->preferred_language,
                ]
            ]
        ], 201);
    }

    /**
     * Get authenticated user profile.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $storeContext = null;

        if ($user->isStoreStaff()) {
            $storeUser = $user->storeUsers()->with(['supermarket', 'branch'])->first();
            if ($storeUser) {
                $storeContext = [
                    'supermarket' => $storeUser->supermarket,
                    'branch' => $storeUser->branch,
                    'store_role' => $storeUser->store_role,
                ];
            }
        }

        return response()->json([
            'success' => true,
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'uuid' => $user->uuid,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'role' => $user->role,
                    'preferred_language' => $user->preferred_language,
                ],
                'store_context' => $storeContext,
            ]
        ]);
    }

    /**
     * Revoke access token.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user) {
            $user->currentAccessToken()->delete();
            AuditLog::record('user.logout', $user);
        }

        return response()->json([
            'success' => true,
            'message' => 'Successfully logged out.'
        ]);
    }
}
