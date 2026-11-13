<?php

namespace App\Http\Middleware;

use App\Models\Branch;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\Supermarket;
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
                $store = Store::where('uuid', $requestedStoreId)
                    ->orWhere('id', $requestedStoreId)
                    ->first();

                if ($supermarket) {
                    $request->attributes->set('current_supermarket', $supermarket);
                }
                if ($store) {
                    $request->attributes->set('current_store', $store);
                }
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

        // 1. Check StoreStaff association
        $storeStaff = $user->storeStaff()->with(['store', 'branch'])->where('is_active', true)->first();

        // 2. Check StoreUser legacy association
        $storeUser = $user->storeUsers()->with(['supermarket', 'branch'])->first();

        if (!$storeStaff && (!$storeUser || !$storeUser->supermarket)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: No active supermarket associated with this account.'
            ], 403);
        }

        $store = $storeStaff?->store ?? ($storeUser ? Store::where('slug', $storeUser->supermarket?->slug)->first() : null);
        $supermarket = $storeUser?->supermarket ?? ($store ? Supermarket::where('slug', $store->slug)->first() : null);
        $branch = $storeStaff?->branch ?? $storeUser?->branch;
        $storeRole = $storeStaff?->store_role ?? $storeUser?->store_role ?? 'owner';

        // Verify requested header if present matches allowed store
        $requestedStoreId = $request->header('X-Store-Id');
        if ($requestedStoreId) {
            $allowedSupermarket = $supermarket && (
                $supermarket->uuid === $requestedStoreId ||
                (string)$supermarket->id === (string)$requestedStoreId
            );
            $allowedStore = $store && (
                $store->uuid === $requestedStoreId ||
                (string)$store->id === (string)$requestedStoreId
            );

            if (!$allowedSupermarket && !$allowedStore) {
                return response()->json([
                    'success' => false,
                    'message' => 'Forbidden: You cannot access data for a different supermarket.'
                ], 403);
            }
        }

        // Bind store contexts to request attributes
        $request->attributes->set('current_store', $store);
        $request->attributes->set('current_supermarket', $supermarket);
        $request->attributes->set('current_branch', $branch);
        $request->attributes->set('store_role', $storeRole);

        return $next($request);
    }
}
