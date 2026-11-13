<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Store;
use App\Models\Supermarket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreProfileController extends Controller
{
    /**
     * Get store information and summary for the authenticated supermarket owner/staff.
     */
    public function profile(Request $request): JsonResponse
    {
        $store = $request->attributes->get('current_store');
        $supermarket = $request->attributes->get('current_supermarket');
        $branch = $request->attributes->get('current_branch');
        $storeRole = $request->attributes->get('store_role');

        if (!$store && !$supermarket) {
            return response()->json([
                'success' => false,
                'message' => 'No active supermarket context.'
            ], 404);
        }

        // If legacy supermarket was resolved but not store, resolve store by slug
        if (!$store && $supermarket) {
            $store = Store::where('slug', $supermarket->slug)->first();
        }

        if ($store) {
            $store->load([
                'branches.hours',
                'branches.deliveryZones.pincodes',
                'documents',
                'staff.user'
            ]);
        }

        $supermarketModel = $supermarket ?? ($store ? Supermarket::where('slug', $store->slug)->first() : null);
        if ($supermarketModel) {
            $supermarketModel->load(['branches']);
        }

        $status = $store?->verification_status ?? $supermarket?->verification_status ?? 'pending';
        $isApproved = in_array($status, ['approved', 'verified']);

        return response()->json([
            'success' => true,
            'data' => [
                'store' => $store,
                'supermarket' => $supermarketModel, // Backward-compatibility
                'active_branch' => $branch,
                'store_role' => $storeRole,
                'stats' => [
                    'verification_status' => $status,
                    'is_verified' => $isApproved,
                    'total_branches' => $store ? $store->branches->count() : ($supermarketModel?->branches->count() ?? 0),
                    'active_branches' => $store ? $store->branches->where('is_active', true)->count() : 0,
                    'documents_count' => $store ? $store->documents->count() : 0,
                    'approved_documents' => $store ? $store->documents->where('status', 'approved')->count() : 0,
                    'staff_count' => $store ? $store->staff->count() : 0,
                ]
            ]
        ]);
    }

    /**
     * Update store profile details.
     */
    public function update(Request $request): JsonResponse
    {
        $store = $request->attributes->get('current_store');
        if (!$store) {
            $supermarket = $request->attributes->get('current_supermarket');
            $store = $supermarket ? Store::where('slug', $supermarket->slug)->first() : null;
        }

        if (!$store) {
            return response()->json([
                'success' => false,
                'message' => 'No active supermarket found to update.'
            ], 404);
        }

        $validated = $request->validate([
            'name' => 'nullable|string|max:255',
            'owner_name' => 'nullable|string|max:255',
            'contact_phone' => 'nullable|string|max:20',
            'contact_email' => 'nullable|email|max:255',
            'address' => 'nullable|string',
            'town' => 'nullable|string|max:100',
            'district' => 'nullable|string|max:100',
            'pincode' => ['nullable', 'string', 'regex:/^[1-9][0-9]{5}$/'],
            'bank_account_name' => 'nullable|string|max:255',
            'bank_account_number' => 'nullable|string|max:30',
            'bank_ifsc' => ['nullable', 'string', 'size:11', 'regex:/^[A-Z]{4}0[A-Z0-9]{6}$/'],
            'bank_name' => 'nullable|string|max:100',
            'bank_branch' => 'nullable|string|max:100',
            'logo_url' => 'nullable|url|max:500',
            'banner_url' => 'nullable|url|max:500',
            'operating_hours_notes' => 'nullable|string|max:500',
        ]);

        $oldValues = $store->only(array_keys($validated));
        $store->update($validated);

        // Also update Supermarket if present
        $supermarket = Supermarket::where('slug', $store->slug)->first();
        if ($supermarket) {
            $supermarket->update([
                'name' => $store->name,
                'contact_phone' => $store->contact_phone,
                'contact_email' => $store->contact_email,
                'logo_url' => $store->logo_url,
                'banner_url' => $store->banner_url,
            ]);
        }

        AuditLog::record('store.updated', $store, $oldValues, $store->only(array_keys($validated)));

        return response()->json([
            'success' => true,
            'message' => 'Store profile updated successfully.',
            'data' => $store
        ]);
    }
}
