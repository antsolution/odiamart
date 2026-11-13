<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    /**
     * List all master catalogue products with rich filtering.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Product::query()
            ->with(['category', 'brand', 'taxRate', 'variants', 'images', 'attributes']);

        if ($request->filled('search')) {
            $query->search($request->search);
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        if ($request->filled('brand_id')) {
            $query->where('brand_id', $request->brand_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $products = $query->orderBy('name', 'asc')->paginate($request->input('per_page', 20));

        return response()->json([
            'success' => true,
            'data' => $products
        ]);
    }

    /**
     * Create a new product in the global catalogue with variants and attributes.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'name_or' => 'nullable|string|max:255',
            'category_id' => 'required|exists:categories,id',
            'brand_id' => 'nullable|exists:brands,id',
            'tax_rate_id' => 'nullable|exists:product_tax_rates,id',
            'description' => 'nullable|string',
            'description_or' => 'nullable|string',
            'sku' => 'nullable|string|max:50|unique:products,sku',
            'barcode' => 'nullable|string|max:50',
            'unit' => 'required|in:kg,g,l,ml,piece,packet,box,bundle',
            'unit_value' => 'nullable|numeric|min:0.01',
            'is_weight_based' => 'nullable|boolean',
            'min_order_quantity' => 'nullable|numeric|min:0.1',
            'max_order_quantity' => 'nullable|numeric|min:1',
            'status' => 'nullable|in:draft,published,archived',
            'image_url' => 'nullable|url|max:500',

            // Optional nested variants
            'variants' => 'nullable|array|min:1',
            'variants.*.name' => 'required_with:variants|string|max:100',
            'variants.*.name_or' => 'nullable|string|max:100',
            'variants.*.sku' => 'nullable|string|max:50|unique:product_variants,sku',
            'variants.*.barcode' => 'nullable|string|max:50',
            'variants.*.unit' => 'nullable|in:kg,g,l,ml,piece,packet,box',
            'variants.*.unit_value' => 'nullable|numeric|min:0.01',
            'variants.*.weight_grams' => 'nullable|numeric|min:0',
            'variants.*.mrp' => 'required_with:variants|numeric|min:0',
            'variants.*.is_default' => 'nullable|boolean',

            // Optional attributes
            'attributes' => 'nullable|array',
            'attributes.*.name' => 'required_with:attributes|string|max:100',
            'attributes.*.value' => 'required_with:attributes|string|max:255',
            'attributes.*.name_or' => 'nullable|string|max:100',
            'attributes.*.value_or' => 'nullable|string|max:255',
        ]);

        $product = DB::transaction(function () use ($validated) {
            $product = Product::create([
                'category_id' => $validated['category_id'],
                'brand_id' => $validated['brand_id'] ?? null,
                'tax_rate_id' => $validated['tax_rate_id'] ?? null,
                'name' => $validated['name'],
                'name_or' => $validated['name_or'] ?? null,
                'description' => $validated['description'] ?? null,
                'description_or' => $validated['description_or'] ?? null,
                'sku' => $validated['sku'] ?? null,
                'barcode' => $validated['barcode'] ?? null,
                'unit' => $validated['unit'],
                'unit_value' => $validated['unit_value'] ?? 1.00,
                'is_weight_based' => $validated['is_weight_based'] ?? false,
                'min_order_quantity' => $validated['min_order_quantity'] ?? 1.00,
                'max_order_quantity' => $validated['max_order_quantity'] ?? 10.00,
                'status' => $validated['status'] ?? 'published',
                'is_active' => true,
            ]);

            // Add primary image if supplied
            if (!empty($validated['image_url'])) {
                ProductImage::create([
                    'product_id' => $product->id,
                    'image_url' => $validated['image_url'],
                    'alt_text' => $product->name,
                    'is_primary' => true,
                    'sort_order' => 1,
                ]);
            }

            // Create Variants
            if (!empty($validated['variants'])) {
                foreach ($validated['variants'] as $vData) {
                    ProductVariant::create([
                        'product_id' => $product->id,
                        'name' => $vData['name'],
                        'name_or' => $vData['name_or'] ?? null,
                        'sku' => $vData['sku'] ?? null,
                        'barcode' => $vData['barcode'] ?? null,
                        'unit' => $vData['unit'] ?? $product->unit,
                        'unit_value' => $vData['unit_value'] ?? $product->unit_value,
                        'weight_grams' => $vData['weight_grams'] ?? null,
                        'mrp' => $vData['mrp'],
                        'is_default' => $vData['is_default'] ?? false,
                        'is_active' => true,
                    ]);
                }
            } else {
                // Create a default variant mirroring the product
                ProductVariant::create([
                    'product_id' => $product->id,
                    'name' => 'Default',
                    'sku' => $product->sku ? "{$product->sku}-DEF" : null,
                    'barcode' => $product->barcode,
                    'unit' => $product->unit,
                    'unit_value' => $product->unit_value,
                    'mrp' => 0.00,
                    'is_default' => true,
                    'is_active' => true,
                ]);
            }

            // Create Attributes
            if (!empty($validated['attributes'])) {
                foreach ($validated['attributes'] as $attr) {
                    ProductAttribute::create([
                        'product_id' => $product->id,
                        'attribute_name' => $attr['name'],
                        'attribute_value' => $attr['value'],
                        'attribute_name_or' => $attr['name_or'] ?? null,
                        'attribute_value_or' => $attr['value_or'] ?? null,
                    ]);
                }
            }

            AuditLog::record('product.created', $product);

            return $product->load(['category', 'brand', 'taxRate', 'variants', 'images', 'attributes']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully in master catalogue.',
            'data' => $product
        ], 201);
    }

    /**
     * Get single product details.
     */
    public function show(string $id): JsonResponse
    {
        $product = Product::where('uuid', $id)
            ->orWhere('id', $id)
            ->with(['category', 'brand', 'taxRate', 'variants', 'images', 'attributes', 'storeProducts.store'])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $product
        ]);
    }

    /**
     * Update product details.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $product = Product::where('uuid', $id)->orWhere('id', $id)->firstOrFail();

        $validated = $request->validate([
            'name' => 'nullable|string|max:255',
            'name_or' => 'nullable|string|max:255',
            'category_id' => 'nullable|exists:categories,id',
            'brand_id' => 'nullable|exists:brands,id',
            'tax_rate_id' => 'nullable|exists:product_tax_rates,id',
            'description' => 'nullable|string',
            'description_or' => 'nullable|string',
            'sku' => 'nullable|string|max:50|unique:products,sku,' . $product->id,
            'barcode' => 'nullable|string|max:50',
            'unit' => 'nullable|in:kg,g,l,ml,piece,packet,box,bundle',
            'unit_value' => 'nullable|numeric|min:0.01',
            'is_weight_based' => 'nullable|boolean',
            'status' => 'nullable|in:draft,published,archived',
            'is_active' => 'nullable|boolean',
        ]);

        $oldValues = $product->only(array_keys($validated));
        $product->update($validated);

        AuditLog::record('product.updated', $product, $oldValues, $product->only(array_keys($validated)));

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully.',
            'data' => $product->fresh(['category', 'brand', 'taxRate', 'variants', 'images', 'attributes'])
        ]);
    }

    /**
     * Archive or delete product.
     */
    public function destroy(string $id): JsonResponse
    {
        $product = Product::where('uuid', $id)->orWhere('id', $id)->firstOrFail();
        $product->delete();

        AuditLog::record('product.deleted', $product);

        return response()->json([
            'success' => true,
            'message' => 'Product archived from master catalogue.'
        ]);
    }

    /**
     * Add a variant to a product.
     */
    public function storeVariant(Request $request, string $productId): JsonResponse
    {
        $product = Product::where('uuid', $productId)->orWhere('id', $productId)->firstOrFail();

        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'name_or' => 'nullable|string|max:100',
            'sku' => 'nullable|string|max:50|unique:product_variants,sku',
            'barcode' => 'nullable|string|max:50',
            'unit' => 'nullable|in:kg,g,l,ml,piece,packet,box',
            'unit_value' => 'nullable|numeric|min:0.01',
            'weight_grams' => 'nullable|numeric|min:0',
            'mrp' => 'required|numeric|min:0',
            'is_default' => 'nullable|boolean',
        ]);

        $variant = ProductVariant::create(array_merge($validated, ['product_id' => $product->id]));

        AuditLog::record('product_variant.created', $variant);

        return response()->json([
            'success' => true,
            'message' => 'Product variant added successfully.',
            'data' => $variant
        ], 201);
    }

    /**
     * Upload or link product image.
     */
    public function storeImage(Request $request, string $productId): JsonResponse
    {
        $product = Product::where('uuid', $productId)->orWhere('id', $productId)->firstOrFail();

        $validated = $request->validate([
            'image_url' => 'required|url|max:500',
            'alt_text' => 'nullable|string|max:255',
            'is_primary' => 'nullable|boolean',
            'variant_id' => 'nullable|exists:product_variants,id',
        ]);

        if (!empty($validated['is_primary']) && $validated['is_primary']) {
            $product->images()->update(['is_primary' => false]);
        }

        $image = ProductImage::create([
            'product_id' => $product->id,
            'variant_id' => $validated['variant_id'] ?? null,
            'image_url' => $validated['image_url'],
            'alt_text' => $validated['alt_text'] ?? $product->name,
            'is_primary' => $validated['is_primary'] ?? false,
            'sort_order' => $product->images()->count() + 1,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Image attached to product.',
            'data' => $image
        ], 201);
    }
}
