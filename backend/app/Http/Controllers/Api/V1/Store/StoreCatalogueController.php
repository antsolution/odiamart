<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreCatalogueController extends Controller
{
    private function resolveCurrentStore(Request $request): ?Store
    {
        $store = $request->attributes->get('current_store');
        if (!$store) {
            $supermarket = $request->attributes->get('current_supermarket');
            $store = $supermarket ? Store::where('slug', $supermarket->slug)->first() : null;
        }
        return $store;
    }

    /**
     * Browse global master catalogue to find products to stock in store.
     */
    public function browseCatalogue(Request $request): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $query = Product::published()
            ->active()
            ->with(['category', 'brand', 'variants' => fn ($q) => $q->where('is_active', true), 'images']);

        if ($request->filled('search')) {
            $query->search($request->search);
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        if ($request->filled('brand_id')) {
            $query->where('brand_id', $request->brand_id);
        }

        $products = $query->orderBy('name', 'asc')->paginate($request->input('per_page', 20));

        // Annotate with store listing status
        $storeProductMap = StoreProduct::where('store_id', $store->id)
            ->get()
            ->groupBy('product_id');

        $products->getCollection()->transform(function ($prod) use ($storeProductMap) {
            $storeListings = $storeProductMap->get($prod->id, collect());
            $prod->is_listed_in_store = $storeListings->isNotEmpty();
            $prod->store_listings_count = $storeListings->count();
            return $prod;
        });

        return response()->json([
            'success' => true,
            'data' => $products
        ]);
    }

    /**
     * List all products currently stocked/priced in this store.
     */
    public function index(Request $request): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $query = StoreProduct::where('store_id', $store->id)
            ->with(['product.category', 'product.brand', 'product.images', 'variant', 'branch']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->whereHas('product', function ($q) use ($search) {
                $q->search($search);
            });
        }

        if ($request->filled('category_id')) {
            $query->whereHas('product', fn ($q) => $q->where('category_id', $request->category_id));
        }

        if ($request->filled('stock_status')) {
            $query->where('stock_status', $request->stock_status);
        }

        if ($request->has('is_available')) {
            $query->where('is_available', $request->boolean('is_available'));
        }

        $items = $query->orderBy('created_at', 'desc')->paginate($request->input('per_page', 25));

        return response()->json([
            'success' => true,
            'data' => $items
        ]);
    }

    /**
     * Add a product/variant from master catalogue to store inventory with store-specific price.
     */
    public function store(Request $request): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'product_variant_id' => 'nullable|exists:product_variants,id',
            'branch_id' => 'nullable|exists:store_branches,id',
            'selling_price' => 'required|numeric|min:0.01',
            'mrp' => 'required|numeric|min:0.01',
            'stock_status' => 'nullable|in:in_stock,low_stock,out_of_stock',
            'is_available' => 'nullable|boolean',
            'is_visible' => 'nullable|boolean',
            'is_featured' => 'nullable|boolean',
            'store_sku' => 'nullable|string|max:50',
            'store_barcode' => 'nullable|string|max:50',
            'custom_store_image_url' => 'nullable|url|max:500',
        ]);

        // CRITICAL BUSINESS RULE: Selling price cannot exceed MRP
        if ($validated['selling_price'] > $validated['mrp']) {
            return response()->json([
                'success' => false,
                'message' => 'Selling price cannot exceed Maximum Retail Price (MRP).',
                'errors' => [
                    'selling_price' => ['Selling price must be less than or equal to MRP.']
                ]
            ], 422);
        }

        // Default variant lookup if not provided
        $variantId = $validated['product_variant_id'] ?? null;
        if (!$variantId) {
            $defaultVariant = ProductVariant::where('product_id', $validated['product_id'])
                ->where('is_default', true)
                ->first();
            $variantId = $defaultVariant?->id;
        }

        $storeProduct = StoreProduct::updateOrCreate(
            [
                'store_id' => $store->id,
                'product_id' => $validated['product_id'],
                'product_variant_id' => $variantId,
                'branch_id' => $validated['branch_id'] ?? null,
            ],
            [
                'selling_price' => $validated['selling_price'],
                'mrp' => $validated['mrp'],
                'stock_status' => $validated['stock_status'] ?? 'in_stock',
                'is_available' => $validated['is_available'] ?? true,
                'is_visible' => $validated['is_visible'] ?? true,
                'is_featured' => $validated['is_featured'] ?? false,
                'store_sku' => $validated['store_sku'] ?? null,
                'store_barcode' => $validated['store_barcode'] ?? null,
                'custom_store_image_url' => $validated['custom_store_image_url'] ?? null,
            ]
        );

        AuditLog::record('store_product.listed', $storeProduct, null, [
            'store_id' => $store->id,
            'product_id' => $storeProduct->product_id,
            'price' => $storeProduct->selling_price,
            'mrp' => $storeProduct->mrp,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Product successfully added to store catalogue with custom price.',
            'data' => $storeProduct->load(['product.category', 'variant'])
        ], 201);
    }

    /**
     * Update store product price, MRP, stock status, or availability.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $item = StoreProduct::where('store_id', $store->id)
            ->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))
            ->first();

        if (!$item) {
            return response()->json(['success' => false, 'message' => 'Product not found in this supermarket catalogue.'], 404);
        }

        $validated = $request->validate([
            'selling_price' => 'nullable|numeric|min:0.01',
            'mrp' => 'nullable|numeric|min:0.01',
            'stock_status' => 'nullable|in:in_stock,low_stock,out_of_stock',
            'is_available' => 'nullable|boolean',
            'is_visible' => 'nullable|boolean',
            'is_featured' => 'nullable|boolean',
            'store_sku' => 'nullable|string|max:50',
            'store_barcode' => 'nullable|string|max:50',
        ]);

        $newPrice = $validated['selling_price'] ?? $item->selling_price;
        $newMrp = $validated['mrp'] ?? $item->mrp;

        if ($newPrice > $newMrp) {
            return response()->json([
                'success' => false,
                'message' => 'Selling price cannot exceed Maximum Retail Price (MRP).',
                'errors' => [
                    'selling_price' => ['Selling price must be less than or equal to MRP.']
                ]
            ], 422);
        }

        $oldValues = $item->only(array_keys($validated));
        $item->update($validated);

        AuditLog::record('store_product.updated', $item, $oldValues, $item->only(array_keys($validated)));

        return response()->json([
            'success' => true,
            'message' => 'Store product pricing and status updated.',
            'data' => $item->fresh(['product', 'variant'])
        ]);
    }

    /**
     * Toggle availability or quick stock status.
     */
    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $item = StoreProduct::where('store_id', $store->id)
            ->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))
            ->firstOrFail();

        $validated = $request->validate([
            'is_available' => 'nullable|boolean',
            'stock_status' => 'nullable|in:in_stock,low_stock,out_of_stock',
            'is_visible' => 'nullable|boolean',
        ]);

        $item->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Status updated.',
            'data' => $item
        ]);
    }

    /**
     * Remove product from store catalogue.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $item = StoreProduct::where('store_id', $store->id)
            ->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))
            ->firstOrFail();

        $item->delete();

        AuditLog::record('store_product.removed', $item);

        return response()->json([
            'success' => true,
            'message' => 'Product removed from store catalogue.'
        ]);
    }
}
