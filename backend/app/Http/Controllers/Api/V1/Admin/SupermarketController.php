<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Supermarket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SupermarketController extends Controller
{
    /**
     * List all supermarkets with verification filters.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Supermarket::query()->with(['branches']);

        if ($request->has('status') && in_array($request->status, ['pending_verification', 'verified', 'rejected', 'suspended'])) {
            $query->where('verification_status', $request->status);
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('contact_email', 'like', "%{$search}%")
                  ->orWhere('contact_phone', 'like', "%{$search}%");
            });
        }

        $supermarkets = $query->orderBy('created_at', 'desc')->paginate($request->input('per_page', 15));

        return response()->json([
            'success' => true,
            'data' => $supermarkets
        ]);
    }

    /**
     * Display a single supermarket with branches.
     */
    public function show(string $id): JsonResponse
    {
        $supermarket = Supermarket::with(['branches', 'storeUsers.user'])
            ->where('uuid', $id)
            ->orWhere('id', $id)
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $supermarket
        ]);
    }

    /**
     * Verify or reject a supermarket application.
     */
    public function verify(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:verified,rejected,suspended',
            'commission_rate' => 'nullable|numeric|min:0|max:100',
            'rejection_reason' => 'nullable|string|required_if:status,rejected',
        ]);

        $supermarket = Supermarket::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $oldValues = $supermarket->only(['verification_status', 'commission_rate', 'is_active']);

        $supermarket->verification_status = $validated['status'];
        if (isset($validated['commission_rate'])) {
            $supermarket->commission_rate = $validated['commission_rate'];
        }

        if ($validated['status'] === 'verified') {
            $supermarket->verified_at = now();
            $supermarket->verified_by = $request->user()->id;
            $supermarket->rejection_reason = null;
            $supermarket->is_active = true;
        } elseif ($validated['status'] === 'rejected') {
            $supermarket->rejection_reason = $validated['rejection_reason'];
            $supermarket->is_active = false;
        } elseif ($validated['status'] === 'suspended') {
            $supermarket->is_active = false;
        }

        $supermarket->save();

        AuditLog::record(
            "supermarket.verification.{$validated['status']}",
            $supermarket,
            $oldValues,
            $supermarket->only(['verification_status', 'commission_rate', 'is_active'])
        );

        return response()->json([
            'success' => true,
            'message' => "Supermarket {$supermarket->name} status updated to {$validated['status']}.",
            'data' => $supermarket
        ]);
    }

    /**
     * Onboard a new supermarket.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'contact_email' => 'required|email|max:100',
            'contact_phone' => 'required|string|max:15',
            'trade_license_number' => 'nullable|string|max:50',
            'gst_number' => 'nullable|string|max:50',
            'pan_number' => 'nullable|string|max:50',
            'commission_rate' => 'nullable|numeric|min:0|max:100',
        ]);

        $supermarket = Supermarket::create([
            'name' => $validated['name'],
            'contact_email' => $validated['contact_email'],
            'contact_phone' => $validated['contact_phone'],
            'trade_license_number' => $validated['trade_license_number'] ?? null,
            'gst_number' => $validated['gst_number'] ?? null,
            'pan_number' => $validated['pan_number'] ?? null,
            'commission_rate' => $validated['commission_rate'] ?? 8.00,
            'verification_status' => 'pending_verification',
            'is_active' => true,
        ]);

        AuditLog::record('supermarket.created', $supermarket);

        return response()->json([
            'success' => true,
            'message' => 'Supermarket created successfully. Pending verification.',
            'data' => $supermarket
        ], 201);
    }
}
