<?php

namespace App\Http\Middleware;

use App\Models\Supermarket;
use App\Models\Branch;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureStoreAccess
{
    /**
     * Handle an incoming request and enforce strict store isolation.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.'
            ], 401);
        }

        // Super admins and marketplace admin staff can access any store
        if ($user->isAdminStaff()) {
            $requestedStoreId = $request->header('X-Store-Id') ?? $request->query('store_id');
            if ($requestedStoreId) {
                $supermarket = Supermarket::where('uuid', $requestedStoreId)
                    ->orWhere('id', $requestedStoreId)
                    ->first();
                $request->attributes->set('current_supermarket', $supermarket);
            }
            return $next($request);
        }

        // Must be store staff/owner/cashier
        if (!$user->isStoreStaff()) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You do not have supermarket staff access permissions.'
            ], 403);
        }

        // Get user's primary or active store association
        $storeUser = $user->storeUsers()->with(['supermarket', 'branch'])->first();

        if (!$storeUser || !$storeUser->supermarket) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: No active supermarket associated with this account.'
            ], 403);
        }

        // Verify requested header if present matches allowed store
        $requestedStoreId = $request->header('X-Store-Id');
        if ($requestedStoreId) {
            $allowed = ($storeUser->supermarket->uuid === $requestedStoreId || (string)$storeUser->supermarket->id === (string)$requestedStoreId);
            if (!$allowed) {
                return response()->json([
                    'success' => false,
                    'message' => 'Forbidden: You cannot access data for a different supermarket.'
                ], 403);
            }
        }

        // Bind current store and branch to request attributes
        $request->attributes->set('current_supermarket', $storeUser->supermarket);
        $request->attributes->set('current_branch', $storeUser->branch);
        $request->attributes->set('store_role', $storeUser->store_role);

        return $next($request);
    }
}
