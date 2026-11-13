<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Store;
use App\Models\StoreDocument;
use App\Models\Supermarket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StoreAdminController extends Controller
{
    /**
     * List all stores with rich filtering (status, district, search query) and metrics.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Store::query()->with(['branches.deliveryZones', 'documents']);

        // Filter by verification status
        if ($request->has('status') && !empty($request->status) && $request->status !== 'all') {
            $status = $request->status;
            if ($status === 'pending_verification') {
                $status = 'pending';
            } elseif ($status === 'verified') {
                $status = 'approved';
            }
            $query->where('verification_status', $status);
        }

        // Filter by district or town
        if ($request->filled('district')) {
            $query->where('district', $request->district);
        }
        if ($request->filled('town')) {
            $query->where('town', $request->town);
        }

        // Search query across name, owner, phone, email, PAN, GSTIN, FSSAI, town
        if ($request->filled('search') || $request->filled('q')) {
            $searchTerm = $request->search ?? $request->q;
            $query->where(function ($q) use ($searchTerm) {
                $q->where('name', 'like', "%{$searchTerm}%")
                  ->orWhere('owner_name', 'like', "%{$searchTerm}%")
                  ->orWhere('contact_phone', 'like', "%{$searchTerm}%")
                  ->orWhere('contact_email', 'like', "%{$searchTerm}%")
                  ->orWhere('town', 'like', "%{$searchTerm}%")
                  ->orWhere('pan_number', 'like', "%{$searchTerm}%")
                  ->orWhere('gst_number', 'like', "%{$searchTerm}%")
                  ->orWhere('fssai_license_number', 'like', "%{$searchTerm}%");
            });
        }

        $stores = $query->orderBy('created_at', 'desc')->paginate($request->input('per_page', 15));

        // Status counts for admin tabs
        $metrics = [
            'total' => Store::count(),
            'pending' => Store::where('verification_status', 'pending')->count(),
            'under_review' => Store::where('verification_status', 'under_review')->count(),
            'approved' => Store::where('verification_status', 'approved')->count(),
            'rejected' => Store::where('verification_status', 'rejected')->count(),
            'suspended' => Store::where('verification_status', 'suspended')->count(),
        ];

        return response()->json([
            'success' => true,
            'metrics' => $metrics,
            'data' => $stores
        ]);
    }

    /**
     * Display a single supermarket with branches, documents, staff, and audit history.
     */
    public function show(string $id): JsonResponse
    {
        $store = Store::where('uuid', $id)->orWhere('id', $id)
            ->with([
                'branches.hours',
                'branches.deliveryZones.pincodes',
                'documents.verifier:id,name,email',
                'staff.user:id,name,phone,email,is_active',
                'verifiedByUser:id,name,email'
            ])
            ->first();

        if (!$store) {
            // Fallback to legacy supermarket if needed
            $supermarket = Supermarket::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
            $store = Store::where('slug', $supermarket->slug)->first();
            if (!$store) {
                return response()->json(['success' => false, 'message' => 'Supermarket not found.'], 404);
            }
        }

        $auditLogs = AuditLog::where('auditable_type', Store::class)
            ->where('auditable_id', $store->id)
            ->with('user:id,name')
            ->orderBy('created_at', 'desc')
            ->take(20)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $store,
            'audit_logs' => $auditLogs,
        ]);
    }

    /**
     * Transition store verification status to "under_review".
     */
    public function review(Request $request, string $id): JsonResponse
    {
        $store = Store::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $oldStatus = $store->verification_status;

        $store->verification_status = 'under_review';
        $store->save();

        AuditLog::record('store.verification.under_review', $store, ['status' => $oldStatus], ['status' => 'under_review']);

        return response()->json([
            'success' => true,
            'message' => "Supermarket {$store->name} is now under compliance review.",
            'data' => $store
        ]);
    }

    /**
     * Approve a supermarket application and establish marketplace commission rate.
     */
    public function approve(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'commission_rate' => 'nullable|numeric|min:0|max:100',
            'remarks' => 'nullable|string|max:500',
        ]);

        $store = Store::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $oldValues = $store->only(['verification_status', 'commission_rate', 'is_active']);

        $store->verification_status = 'approved';
        $store->is_active = true;
        $store->verified_at = now();
        $store->verified_by = $request->user()->id;
        $store->rejection_reason = null;
        $store->suspended_reason = null;

        if (isset($validated['commission_rate'])) {
            $store->commission_rate = $validated['commission_rate'];
        }

        $store->save();

        // Also update mirrored Supermarket
        $supermarket = Supermarket::where('slug', $store->slug)->first();
        if ($supermarket) {
            $supermarket->update([
                'verification_status' => 'verified',
                'commission_rate' => $store->commission_rate,
                'is_active' => true,
                'verified_at' => now(),
                'verified_by' => $request->user()->id,
                'rejection_reason' => null,
            ]);
        }

        AuditLog::record(
            'store.verification.approved',
            $store,
            $oldValues,
            $store->only(['verification_status', 'commission_rate', 'is_active'])
        );

        return response()->json([
            'success' => true,
            'message' => "Supermarket {$store->name} approved successfully for online marketplace orders.",
            'data' => $store
        ]);
    }

    /**
     * Reject a supermarket application with reason.
     */
    public function reject(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'rejection_reason' => 'required|string|min:5|max:1000',
        ]);

        $store = Store::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $oldValues = $store->only(['verification_status', 'is_active', 'rejection_reason']);

        $store->verification_status = 'rejected';
        $store->is_active = false;
        $store->rejection_reason = $validated['rejection_reason'];
        $store->save();

        // Update mirrored Supermarket
        $supermarket = Supermarket::where('slug', $store->slug)->first();
        if ($supermarket) {
            $supermarket->update([
                'verification_status' => 'rejected',
                'is_active' => false,
                'rejection_reason' => $validated['rejection_reason'],
            ]);
        }

        // Disable accepting orders across all branches
        $store->branches()->update(['is_accepting_orders' => false]);

        AuditLog::record(
            'store.verification.rejected',
            $store,
            $oldValues,
            $store->only(['verification_status', 'is_active', 'rejection_reason'])
        );

        return response()->json([
            'success' => true,
            'message' => "Supermarket {$store->name} application rejected.",
            'data' => $store
        ]);
    }

    /**
     * Suspend a supermarket from receiving orders.
     */
    public function suspend(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'suspended_reason' => 'required|string|min:5|max:1000',
        ]);

        $store = Store::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $oldValues = $store->only(['verification_status', 'is_active', 'suspended_reason']);

        $store->verification_status = 'suspended';
        $store->is_active = false;
        $store->suspended_reason = $validated['suspended_reason'];
        $store->save();

        // Update mirrored Supermarket
        $supermarket = Supermarket::where('slug', $store->slug)->first();
        if ($supermarket) {
            $supermarket->update([
                'verification_status' => 'suspended',
                'is_active' => false,
            ]);
        }

        // Disable order acceptance on all branches
        $store->branches()->update(['is_accepting_orders' => false]);

        AuditLog::record(
            'store.verification.suspended',
            $store,
            $oldValues,
            $store->only(['verification_status', 'is_active', 'suspended_reason'])
        );

        return response()->json([
            'success' => true,
            'message' => "Supermarket {$store->name} operations suspended.",
            'data' => $store
        ]);
    }

    /**
     * Reactivate a suspended supermarket.
     */
    public function reactivate(Request $request, string $id): JsonResponse
    {
        $store = Store::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $oldValues = $store->only(['verification_status', 'is_active']);

        $store->verification_status = 'approved';
        $store->is_active = true;
        $store->suspended_reason = null;
        $store->save();

        $supermarket = Supermarket::where('slug', $store->slug)->first();
        if ($supermarket) {
            $supermarket->update([
                'verification_status' => 'verified',
                'is_active' => true,
            ]);
        }

        AuditLog::record(
            'store.verification.reactivated',
            $store,
            $oldValues,
            $store->only(['verification_status', 'is_active'])
        );

        return response()->json([
            'success' => true,
            'message' => "Supermarket {$store->name} reactivated successfully.",
            'data' => $store
        ]);
    }

    /**
     * Generic verify endpoint supporting all statuses (100% backward-compatible).
     */
    public function verify(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:approved,verified,rejected,suspended,under_review,pending',
            'commission_rate' => 'nullable|numeric|min:0|max:100',
            'rejection_reason' => 'nullable|string|required_if:status,rejected',
            'suspended_reason' => 'nullable|string|required_if:status,suspended',
        ]);

        $status = match ($validated['status']) {
            'verified' => 'approved',
            'pending_verification' => 'pending',
            default => $validated['status'],
        };

        if ($status === 'approved') {
            return $this->approve($request, $id);
        } elseif ($status === 'rejected') {
            return $this->reject($request, $id);
        } elseif ($status === 'suspended') {
            return $this->suspend($request, $id);
        } elseif ($status === 'under_review') {
            return $this->review($request, $id);
        }

        $store = Store::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $store->update(['verification_status' => $status]);
        return response()->json(['success' => true, 'data' => $store]);
    }

    /**
     * Verify or reject a specific compliance document.
     */
    public function verifyDocument(Request $request, string $storeId, string $docId): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:approved,rejected,under_review',
            'rejection_reason' => 'nullable|string|required_if:status,rejected|max:500',
        ]);

        $store = Store::where('uuid', $storeId)->orWhere('id', $storeId)->firstOrFail();
        $doc = $store->documents()->where(fn ($q) => $q->where('uuid', $docId)->orWhere('id', $docId))->firstOrFail();

        $oldStatus = $doc->status;
        $doc->status = $validated['status'];
        $doc->rejection_reason = $validated['rejection_reason'] ?? null;

        if ($validated['status'] === 'approved') {
            $doc->verified_at = now();
            $doc->verified_by = $request->user()->id;
        } else {
            $doc->verified_at = null;
            $doc->verified_by = null;
        }

        $doc->save();

        AuditLog::record(
            "store.document.{$validated['status']}",
            $doc,
            ['status' => $oldStatus],
            ['status' => $doc->status, 'rejection_reason' => $doc->rejection_reason]
        );

        return response()->json([
            'success' => true,
            'message' => "Document {$doc->document_type} status updated to {$doc->status}.",
            'data' => $doc
        ]);
    }
}
