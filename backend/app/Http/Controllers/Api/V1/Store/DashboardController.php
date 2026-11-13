<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * Get store information and summary for the authenticated supermarket owner/staff.
     */
    public function profile(Request $request): JsonResponse
    {
        $supermarket = $request->attributes->get('current_supermarket');
        $branch = $request->attributes->get('current_branch');
        $storeRole = $request->attributes->get('store_role');

        if (!$supermarket) {
            return response()->json([
                'success' => false,
                'message' => 'No active supermarket context.'
            ], 404);
        }

        $supermarket->load(['branches']);

        return response()->json([
            'success' => true,
            'data' => [
                'supermarket' => $supermarket,
                'active_branch' => $branch,
                'store_role' => $storeRole,
                'stats' => [
                    'verification_status' => $supermarket->verification_status,
                    'is_verified' => $supermarket->isVerified(),
                    'total_branches' => $supermarket->branches->count(),
                    'active_branches' => $supermarket->branches->where('is_active', true)->count(),
                ]
            ]
        ]);
    }

    /**
     * Update branch settings (e.g., accepting orders toggle, contact phone).
     */
    public function updateBranch(Request $request, string $branchId): JsonResponse
    {
        $supermarket = $request->attributes->get('current_supermarket');

        $branch = $supermarket->branches()->where('uuid', $branchId)->orWhere('id', $branchId)->firstOrFail();

        $validated = $request->validate([
            'is_accepting_orders' => 'nullable|boolean',
            'contact_phone' => 'nullable|string|max:15',
            'delivery_radius_km' => 'nullable|numeric|min:1|max:20',
        ]);

        $oldValues = $branch->only(array_keys($validated));
        $branch->update($validated);

        AuditLog::record('branch.updated', $branch, $oldValues, $branch->only(array_keys($validated)));

        return response()->json([
            'success' => true,
            'message' => 'Branch settings updated successfully.',
            'data' => $branch
        ]);
    }
}
