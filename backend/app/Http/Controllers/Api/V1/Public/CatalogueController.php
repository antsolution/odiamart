<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogueController extends Controller
{
    /**
     * Get all active categories with subcategories and Odia translations.
     */
    public function categories(): JsonResponse
    {
        $categories = Category::root()
            ->active()
            ->with(['children' => fn ($q) => $q->active()])
            ->orderBy('sort_order', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $categories
        ]);
    }

    /**
     * Get all products available at a specific verified supermarket.
     */
    public function storeProducts(Request $request, string $storeSlug): JsonResponse
    {
        $store = Store::approved()
            ->active()
            ->where(fn ($q) => $q->where('slug', $storeSlug)->orWhere('uuid', $storeSlug))
            ->first();

        if (!$store) {
            return response()->json([
                'success' => false,
                'message' => 'Supermarket not found or not currently accepting online orders.'
            ], 404);
        }

        $query = StoreProduct::where('store_id', $store->id)
            ->available()
            ->visible()
            ->with([
                'product.category',
                'product.brand',
                'product.images',
                'variant',
            ]);

        // Search in English or Odia
        if ($request->filled('search') || $request->filled('q')) {
            $term = $request->search ?? $request->q;
            $query->whereHas('product', function ($q) use ($term) {
                $q->search($term);
            });
        }

        // Category filter
        if ($request->filled('category_id')) {
            $catId = $request->category_id;
            $query->whereHas('product', function ($q) use ($catId) {
                $q->where('category_id', $catId)
                  ->orWhereHas('category', fn ($c) => $c->where('parent_id', $catId));
            });
        }

        // Brand filter
        if ($request->filled('brand_id')) {
            $query->whereHas('product', fn ($q) => $q->where('brand_id', $request->brand_id));
        }

        // Featured products
        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        $products = $query->orderBy('is_featured', 'desc')
            ->orderBy('created_at', 'desc')
            ->paginate($request->input('per_page', 24));

        return response()->json([
            'success' => true,
            'store' => [
                'name' => $store->name,
                'slug' => $store->slug,
                'uuid' => $store->uuid,
                'town' => $store->town,
            ],
            'data' => $products
        ]);
    }

    /**
     * Get single product detail in the context of a specific supermarket.
     */
    public function storeProductDetail(string $storeSlug, string $productSlug): JsonResponse
    {
        $store = Store::approved()
            ->active()
            ->where(fn ($q) => $q->where('slug', $storeSlug)->orWhere('uuid', $storeSlug))
            ->firstOrFail();

        $product = Product::published()
            ->active()
            ->where(fn ($q) => $q->where('slug', $productSlug)->orWhere('uuid', $productSlug))
            ->with(['category', 'brand', 'taxRate', 'images', 'attributes', 'variants'])
            ->firstOrFail();

        // Get store-specific listings for all variants of this product
        $storeListings = StoreProduct::where('store_id', $store->id)
            ->where('product_id', $product->id)
            ->available()
            ->visible()
            ->with('variant')
            ->get();

        if ($storeListings->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'This product is not currently stocked at this supermarket.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'product' => $product,
                'store_listings' => $storeListings,
            ]
        ]);
    }
}
