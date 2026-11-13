<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    /**
     * List all categories (hierarchical or flat with search).
     */
    public function index(Request $request): JsonResponse
    {
        $query = Category::query();

        if ($request->boolean('root_only')) {
            $query->root()->with(['children' => fn ($q) => $q->active()]);
        } else {
            $query->with(['parent', 'children']);
        }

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

        $categories = $query->orderBy('sort_order', 'asc')->orderBy('name', 'asc')->get();

        return response()->json([
            'success' => true,
            'data' => $categories
        ]);
    }

    /**
     * Create a new category or subcategory.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'name_or' => 'nullable|string|max:150',
            'parent_id' => 'nullable|exists:categories,id',
            'description' => 'nullable|string|max:500',
            'image_url' => 'nullable|url|max:500',
            'icon_url' => 'nullable|string|max:50',
            'sort_order' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $category = Category::create($validated);

        AuditLog::record('category.created', $category);

        return response()->json([
            'success' => true,
            'message' => 'Category created successfully.',
            'data' => $category->load('parent')
        ], 201);
    }

    /**
     * Get single category details.
     */
    public function show(string $id): JsonResponse
    {
        $category = Category::where('uuid', $id)
            ->orWhere('id', $id)
            ->with(['parent', 'children.products'])
            ->withCount('products')
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $category
        ]);
    }

    /**
     * Update category details.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $category = Category::where('uuid', $id)->orWhere('id', $id)->firstOrFail();

        $validated = $request->validate([
            'name' => 'nullable|string|max:150',
            'name_or' => 'nullable|string|max:150',
            'parent_id' => 'nullable|exists:categories,id',
            'description' => 'nullable|string|max:500',
            'image_url' => 'nullable|url|max:500',
            'icon_url' => 'nullable|string|max:50',
            'sort_order' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $oldValues = $category->only(array_keys($validated));
        $category->update($validated);

        AuditLog::record('category.updated', $category, $oldValues, $category->only(array_keys($validated)));

        return response()->json([
            'success' => true,
            'message' => 'Category updated successfully.',
            'data' => $category->fresh(['parent', 'children'])
        ]);
    }

    /**
     * Soft delete category.
     */
    public function destroy(string $id): JsonResponse
    {
        $category = Category::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $category->delete();

        AuditLog::record('category.deleted', $category);

        return response()->json([
            'success' => true,
            'message' => 'Category removed successfully.'
        ]);
    }
}
