<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Store;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreSupplierController extends Controller
{
    protected function getActiveStore(Request $request): Store
    {
        $storeId = $request->header('X-Store-Id') ?? $request->user()->store_id;

        if ($storeId) {
            $store = Store::where('uuid', $storeId)->orWhere('id', $storeId)->first();
            if ($store) {
                return $store;
            }
        }

        $store = Store::where('contact_email', $request->user()->email)->first();
        if ($store) {
            return $store;
        }

        $staff = \App\Models\StoreStaff::where('user_id', $request->user()->id)->first();
        if ($staff && $staff->store) {
            return $staff->store;
        }

        return Store::firstOrFail();
    }

    /**
     * List suppliers.
     */
    public function index(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $query = Supplier::where(function ($q) use ($store) {
            $q->where('store_id', $store->id)
              ->orWhereNull('store_id');
        })->active();

        if ($request->filled('search')) {
            $term = $request->search;
            $query->where(function ($q) use ($term) {
                $q->where('name', 'like', "%{$term}%")
                  ->orWhere('phone', 'like', "%{$term}%")
                  ->orWhere('contact_person', 'like', "%{$term}%");
            });
        }

        $suppliers = $query->orderBy('name', 'asc')->paginate($request->input('per_page', 20));

        return response()->json([
            'success' => true,
            'data' => $suppliers
        ]);
    }

    /**
     * Register new supplier.
     */
    public function store(Request $request): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'contact_person' => 'nullable|string|max:100',
            'phone' => 'required|string|max:20',
            'email' => 'nullable|email|max:100',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:50',
            'district' => 'nullable|string|max:50',
            'state' => 'nullable|string|max:50',
            'pincode' => 'nullable|string|max:10',
            'gstin' => 'nullable|string|max:15',
            'pan_number' => 'nullable|string|max:10',
            'fssai_number' => 'nullable|string|max:14',
            'payment_terms_days' => 'nullable|integer|min:0',
            'bank_name' => 'nullable|string|max:100',
            'bank_account_number' => 'nullable|string|max:50',
            'bank_ifsc' => 'nullable|string|max:20',
        ]);

        $supplier = Supplier::create(array_merge($validated, [
            'store_id' => $store->id,
            'is_active' => true,
        ]));

        AuditLog::record('supplier.created', $supplier);

        return response()->json([
            'success' => true,
            'message' => 'Supplier registered successfully.',
            'data' => $supplier
        ], 201);
    }

    /**
     * Show supplier details.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $supplier = Supplier::where('uuid', $id)
            ->orWhere('id', $id)
            ->with(['purchaseOrders.items', 'goodsReceipts'])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $supplier
        ]);
    }

    /**
     * Update supplier details.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $store = $this->getActiveStore($request);

        $supplier = Supplier::where('uuid', $id)->orWhere('id', $id)->firstOrFail();

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:150',
            'contact_person' => 'nullable|string|max:100',
            'phone' => 'sometimes|required|string|max:20',
            'email' => 'nullable|email|max:100',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:50',
            'district' => 'nullable|string|max:50',
            'state' => 'nullable|string|max:50',
            'pincode' => 'nullable|string|max:10',
            'gstin' => 'nullable|string|max:15',
            'pan_number' => 'nullable|string|max:10',
            'fssai_number' => 'nullable|string|max:14',
            'payment_terms_days' => 'nullable|integer|min:0',
            'bank_name' => 'nullable|string|max:100',
            'bank_account_number' => 'nullable|string|max:50',
            'bank_ifsc' => 'nullable|string|max:20',
            'is_active' => 'nullable|boolean',
        ]);

        $supplier->update($validated);

        AuditLog::record('supplier.updated', $supplier);

        return response()->json([
            'success' => true,
            'message' => 'Supplier details updated successfully.',
            'data' => $supplier
        ]);
    }

    /**
     * Archive supplier.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $supplier = Supplier::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $supplier->update(['is_active' => false]);
        $supplier->delete();

        AuditLog::record('supplier.deleted', $supplier);

        return response()->json([
            'success' => true,
            'message' => 'Supplier archived successfully.'
        ]);
    }
}
