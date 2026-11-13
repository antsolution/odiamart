<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Brand;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BrandController extends Controller
{
    /**
     * List all brands with search and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Brand::query()->withCount('products');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('name_or', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($request->has('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $brands = $query->orderBy('name', 'asc')->paginate($request->input('per_page', 25));

        return response()->json([
            'success' => true,
            'data' => $brands
        ]);
    }

    /**
     * Create a new brand.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150|unique:brands,name',
            'name_or' => 'nullable|string|max:150',
            'description' => 'nullable|string|max:500',
            'logo_url' => 'nullable|url|max:500',
            'website' => 'nullable|url|max:255',
            'is_active' => 'nullable|boolean',
        ]);

        $brand = Brand::create($validated);

        AuditLog::record('brand.created', $brand);

        return response()->json([
            'success' => true,
            'message' => 'Brand created successfully.',
            'data' => $brand
        ], 201);
    }

    /**
     * Get single brand details.
     */
    public function show(string $id): JsonResponse
    {
        $brand = Brand::where('uuid', $id)->orWhere('id', $id)->withCount('products')->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $brand
        ]);
    }

    /**
     * Update brand details.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $brand = Brand::where('uuid', $id)->orWhere('id', $id)->firstOrFail();

        $validated = $request->validate([
            'name' => 'nullable|string|max:150|unique:brands,name,' . $brand->id,
            'name_or' => 'nullable|string|max:150',
            'description' => 'nullable|string|max:500',
            'logo_url' => 'nullable|url|max:500',
            'website' => 'nullable|url|max:255',
            'is_active' => 'nullable|boolean',
        ]);

        $oldValues = $brand->only(array_keys($validated));
        $brand->update($validated);

        AuditLog::record('brand.updated', $brand, $oldValues, $brand->only(array_keys($validated)));

        return response()->json([
            'success' => true,
            'message' => 'Brand updated successfully.',
            'data' => $brand
        ]);
    }

    /**
     * Soft delete brand.
     */
    public function destroy(string $id): JsonResponse
    {
        $brand = Brand::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $brand->delete();

        AuditLog::record('brand.deleted', $brand);

        return response()->json([
            'success' => true,
            'message' => 'Brand removed successfully.'
        ]);
    }
}
