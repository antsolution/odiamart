<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Categories Table (Hierarchical categories & subcategories with Odia names)
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('parent_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('name');
            $table->string('name_or')->nullable(); // Odia language name
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('image_url')->nullable();
            $table->string('icon_url')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['parent_id', 'is_active', 'sort_order']);
            $table->index('slug');
        });

        // 2. Brands Table (Major grocery brands with Odia transliterations)
        Schema::create('brands', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('name');
            $table->string('name_or')->nullable(); // Odia language name
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('logo_url')->nullable();
            $table->string('website')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['is_active', 'name']);
            $table->index('slug');
        });

        // 3. Product Tax Rates Table (GST Slabs in India: 0%, 5%, 12%, 18%, 28%)
        Schema::create('product_tax_rates', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('name');
            $table->decimal('rate', 5, 2)->default(0.00); // 0.00, 5.00, 12.00, 18.00
            $table->string('hsn_code', 20)->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 4. Products Table (Global Master Catalogue)
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('category_id')->constrained('categories')->cascadeOnDelete();
            $table->foreignId('brand_id')->nullable()->constrained('brands')->nullOnDelete();
            $table->foreignId('tax_rate_id')->nullable()->constrained('product_tax_rates')->nullOnDelete();
            $table->string('name');
            $table->string('name_or')->nullable(); // Odia name
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->text('description_or')->nullable();
            $table->string('sku', 50)->nullable()->unique();
            $table->string('barcode', 50)->nullable()->index();
            $table->enum('unit', [
                'kg',
                'g',
                'l',
                'ml',
                'piece',
                'packet',
                'box',
                'bundle'
            ])->default('piece');
            $table->decimal('unit_value', 8, 2)->default(1.00);
            $table->boolean('is_weight_based')->default(false);
            $table->decimal('min_order_quantity', 8, 2)->default(1.00);
            $table->decimal('max_order_quantity', 8, 2)->default(10.00);
            $table->enum('status', ['draft', 'published', 'archived'])->default('published');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['category_id', 'status', 'is_active']);
            $table->index(['brand_id', 'is_active']);
            $table->index('name');
            $table->index('name_or');
        });

        // 5. Product Variants Table (e.g. 500g, 1kg, 5kg, 10kg, 200ml, 1 Litre)
        Schema::create('product_variants', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('name'); // e.g. "500 g", "1 kg", "5 kg"
            $table->string('name_or')->nullable(); // e.g. "୫୦୦ ଗ୍ରାମ", "୧ କିଲୋ"
            $table->string('sku', 50)->nullable()->unique();
            $table->string('barcode', 50)->nullable()->index();
            $table->enum('unit', ['kg', 'g', 'l', 'ml', 'piece', 'packet', 'box'])->default('piece');
            $table->decimal('unit_value', 8, 2)->default(1.00);
            $table->decimal('weight_grams', 8, 2)->nullable();
            $table->decimal('mrp', 10, 2)->default(0.00);
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['product_id', 'is_active']);
        });

        // 6. Product Images Table
        Schema::create('product_images', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->string('image_url');
            $table->string('alt_text')->nullable();
            $table->boolean('is_primary')->default(false);
            $table->integer('sort_order')->default(0);
            $table->timestamps();

            $table->index(['product_id', 'is_primary']);
        });

        // 7. Product Attributes Table (Nutrition, shelf life, organic, origin, etc.)
        Schema::create('product_attributes', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('attribute_name'); // e.g. "Origin", "Dietary", "Shelf Life"
            $table->string('attribute_value'); // e.g. "Odisha, India", "100% Vegetarian"
            $table->string('attribute_name_or')->nullable();
            $table->string('attribute_value_or')->nullable();
            $table->timestamps();

            $table->index(['product_id', 'attribute_name']);
        });

        // 8. Store Products Table (Store-Specific Pricing, MRP, Availability, Stock Status)
        Schema::create('store_products', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->cascadeOnDelete();
            $table->decimal('selling_price', 10, 2);
            $table->decimal('mrp', 10, 2);
            $table->decimal('discount_percentage', 5, 2)->default(0.00);
            $table->string('store_sku', 50)->nullable();
            $table->string('store_barcode', 50)->nullable();
            $table->enum('stock_status', ['in_stock', 'low_stock', 'out_of_stock'])->default('in_stock');
            $table->boolean('is_available')->default(true);
            $table->boolean('is_visible')->default(true);
            $table->boolean('is_featured')->default(false);
            $table->string('custom_store_image_url')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['store_id', 'product_id', 'product_variant_id', 'branch_id'], 'store_prod_var_branch_unique');
            $table->index(['store_id', 'is_available', 'is_visible']);
            $table->index(['product_id', 'is_available', 'is_visible']);
            $table->index(['store_id', 'stock_status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('store_products');
        Schema::dropIfExists('product_attributes');
        Schema::dropIfExists('product_images');
        Schema::dropIfExists('product_variants');
        Schema::dropIfExists('products');
        Schema::dropIfExists('product_tax_rates');
        Schema::dropIfExists('brands');
        Schema::dropIfExists('categories');
    }
};
