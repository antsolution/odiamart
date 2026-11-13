<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductTaxRate;
use App\Models\ProductVariant;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductCatalogueTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_admin_can_manage_categories_with_odia_translations(): void
    {
        $admin = User::where('email', 'admin@odiamart.com')->first();

        // 1. Create a root category
        $response = $this->actingAs($admin)->postJson('/api/v1/admin/categories', [
            'name' => 'Organic Pulses',
            'name_or' => 'ଜୈବିକ ଡାଲି',
            'slug' => 'organic-pulses',
            'description' => 'Fresh unpolished organic pulses from Koraput and Kandhamal',
            'description_or' => 'କୋରାପୁଟ ଏବଂ କନ୍ଧମାଳର ଜୈବିକ ଡାଲି',
            'sort_order' => 5,
            'is_active' => true,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Organic Pulses')
            ->assertJsonPath('data.name_or', 'ଜୈବିକ ଡାଲି');

        $parentId = $response->json('data.id');

        // 2. Create a subcategory
        $subResponse = $this->actingAs($admin)->postJson('/api/v1/admin/categories', [
            'parent_id' => $parentId,
            'name' => 'Kandhamal Arhar Dal',
            'name_or' => 'କନ୍ଧମାଳ ହରଡ଼ ଡାଲି',
            'slug' => 'kandhamal-arhar-dal',
            'is_active' => true,
        ]);

        $subResponse->assertStatus(201)
            ->assertJsonPath('data.parent_id', $parentId);

        // 3. List categories
        $listResponse = $this->actingAs($admin)->getJson('/api/v1/admin/categories');
        $listResponse->assertStatus(200)
            ->assertJsonStructure(['data' => [['id', 'name', 'name_or', 'slug']]]);
    }

    public function test_admin_can_manage_brands(): void
    {
        $admin = User::where('email', 'admin@odiamart.com')->first();

        $response = $this->actingAs($admin)->postJson('/api/v1/admin/brands', [
            'name' => 'Koraput Agro',
            'name_or' => 'କୋରାପୁଟ ଏଗ୍ରୋ',
            'slug' => 'koraput-agro',
            'description' => 'Premium indigenous tribal produce',
            'is_active' => true,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Koraput Agro')
            ->assertJsonPath('data.name_or', 'କୋରାପୁଟ ଏଗ୍ରୋ');

        $list = $this->actingAs($admin)->getJson('/api/v1/admin/brands');
        $list->assertStatus(200)
            ->assertJsonPath('success', true);
    }

    public function test_admin_can_create_global_product_with_variants_and_attributes(): void
    {
        $admin = User::where('email', 'admin@odiamart.com')->first();
        $category = Category::whereNotNull('parent_id')->first();
        $brand = Brand::first();
        $taxRate = ProductTaxRate::first();

        // 1. Create master product
        $response = $this->actingAs($admin)->postJson('/api/v1/admin/products', [
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'tax_rate_id' => $taxRate->id,
            'name' => 'Pure Desi Ghee',
            'name_or' => 'ଖାଣ୍ଟି ଦେଶୀ ଘିଅ',
            'slug' => 'pure-desi-ghee',
            'sku' => 'GHEE-OMFED-DESI',
            'barcode' => '8901234567890',
            'unit' => 'ml',
            'net_weight_value' => 500,
            'net_weight_unit' => 'ml',
            'pack_quantity' => 1,
            'is_weight_based' => false,
            'status' => 'published',
            'description' => 'Traditional aromatic cow ghee made in Odisha',
            'description_or' => 'ଓଡ଼ିଶାରେ ପ୍ରସ୍ତୁତ ପାରମ୍ପରିକ ସୁବାସିତ ଗାଈ ଘିଅ',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Pure Desi Ghee')
            ->assertJsonPath('data.unit', 'ml');

        $productId = $response->json('data.id');

        // 2. Add variants to the product
        $variantResponse = $this->actingAs($admin)->postJson("/api/v1/admin/products/{$productId}/variants", [
            'name' => '500 ml Jar',
            'name_or' => '୫୦୦ ମି.ଲି. ଜାର୍',
            'sku' => 'GHEE-DESI-500ML',
            'barcode' => '8901234567891',
            'unit' => 'ml',
            'unit_value' => 500,
            'weight_grams' => 450,
            'mrp' => 380.00,
            'is_active' => true,
        ]);

        $variantResponse->assertStatus(201)
            ->assertJsonPath('data.name', '500 ml Jar')
            ->assertJsonPath('data.mrp', '380.00');
    }

    public function test_store_owner_can_browse_catalogue_and_add_store_product(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $store = Store::where('slug', 'utkal-fresh-mart')->first();

        // 1. Browse global catalogue
        $browse = $this->actingAs($owner)->getJson('/api/v1/store/catalogue');
        $browse->assertStatus(200)
            ->assertJsonPath('success', true);

        // Find a product variant not yet listed in Utkal Fresh
        $product = Product::with('variants')->first();
        $variant = $product->variants->first();

        // Ensure this variant is not yet added to avoid unique collision
        StoreProduct::where('store_id', $store->id)
            ->where('product_id', $product->id)
            ->where('product_variant_id', $variant?->id)
            ->delete();

        // 2. Add product to store with custom selling price and MRP
        $addResponse = $this->actingAs($owner)->postJson('/api/v1/store/products', [
            'product_id' => $product->id,
            'product_variant_id' => $variant?->id,
            'mrp' => 120.00,
            'selling_price' => 105.00,
            'store_sku' => 'UTKAL-PROD-001',
            'stock_status' => 'in_stock',
            'is_available' => true,
            'is_visible' => true,
        ]);

        $addResponse->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.mrp', '120.00')
            ->assertJsonPath('data.selling_price', '105.00')
            ->assertJsonPath('data.store_id', $store->id);

        // Verify discount percentage auto calculation: (120 - 105) / 120 * 100 = 12.5%
        $this->assertEquals(12.5, (float) $addResponse->json('data.discount_percentage'));
    }

    public function test_store_product_validation_rejects_price_greater_than_mrp(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $product = Product::first();

        // Attempt to set selling_price (150) > mrp (120)
        $response = $this->actingAs($owner)->postJson('/api/v1/store/products', [
            'product_id' => $product->id,
            'mrp' => 120.00,
            'selling_price' => 150.00,
            'stock_status' => 'in_stock',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['selling_price']);
    }

    public function test_multi_supermarket_pricing_isolation(): void
    {
        $utkalStore = Store::where('slug', 'utkal-fresh-mart')->first();
        $kalingaStore = Store::where('slug', 'kalinga-mega-bazaar')->first();

        $attaProduct = Product::where('slug', 'aashirvaad-shudh-chakki-atta')->first();
        $variant1kg = ProductVariant::where('product_id', $attaProduct->id)->where('name', '1 kg')->first();

        // Utkal Fresh Mart pricing
        $utkalItem = StoreProduct::where('store_id', $utkalStore->id)
            ->where('product_id', $attaProduct->id)
            ->where('product_variant_id', $variant1kg->id)
            ->first();

        // Kalinga Mega Bazaar pricing
        $kalingaItem = StoreProduct::where('store_id', $kalingaStore->id)
            ->where('product_id', $attaProduct->id)
            ->where('product_variant_id', $variant1kg->id)
            ->first();

        $this->assertNotNull($utkalItem, 'Utkal Fresh Mart must list Atta 1kg');
        $this->assertNotNull($kalingaItem, 'Kalinga Mega Bazaar must list Atta 1kg');

        // Verify independent pricing seeded in ProductCatalogueSeeder: Utkal is 58.00, Kalinga is 60.00
        $this->assertEquals('58.00', (string) $utkalItem->selling_price);
        $this->assertEquals('60.00', (string) $kalingaItem->selling_price);
        $this->assertNotEquals($utkalItem->selling_price, $kalingaItem->selling_price);
    }

    public function test_store_product_stock_status_and_availability_toggle(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $store = Store::where('slug', 'utkal-fresh-mart')->first();
        $item = StoreProduct::where('store_id', $store->id)->first();

        $response = $this->actingAs($owner)->patchJson("/api/v1/store/products/{$item->id}/status", [
            'stock_status' => 'out_of_stock',
            'is_available' => false,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.stock_status', 'out_of_stock')
            ->assertJsonPath('data.is_available', false);

        $this->assertDatabaseHas('store_products', [
            'id' => $item->id,
            'stock_status' => 'out_of_stock',
            'is_available' => false,
        ]);
    }

    public function test_customer_can_browse_store_products_with_variants_and_discounts(): void
    {
        $store = Store::where('slug', 'utkal-fresh-mart')->first();

        // Public customer requests catalogue for Utkal Fresh
        $response = $this->getJson("/api/v1/public/stores/{$store->slug}/products");

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'data' => [
                        '*' => [
                            'id',
                            'selling_price',
                            'mrp',
                            'discount_percentage',
                            'stock_status',
                            'product' => [
                                'id',
                                'name',
                                'name_or',
                                'slug',
                                'unit',
                                'is_weight_based',
                                'category',
                                'brand',
                            ],
                        ],
                    ],
                ],
                'store' => ['name', 'slug', 'uuid', 'town'],
            ]);
    }

    public function test_customer_product_search_matches_english_and_odia_queries(): void
    {
        $store = Store::where('slug', 'utkal-fresh-mart')->first();

        // Search in English: 'Atta'
        $enResponse = $this->getJson("/api/v1/public/stores/{$store->slug}/products?search=Atta");
        $enResponse->assertStatus(200);
        $enData = $enResponse->json('data.data');
        $this->assertNotEmpty($enData);
        $this->assertStringContainsString('Atta', $enData[0]['product']['name']);

        // Search in Odia: 'ଅଟା'
        $orResponse = $this->getJson("/api/v1/public/stores/{$store->slug}/products?search=ଅଟା");
        $orResponse->assertStatus(200);
        $orData = $orResponse->json('data.data');
        $this->assertNotEmpty($orData);
        $this->assertStringContainsString('ଅଟା', $orData[0]['product']['name_or']);
    }

    public function test_customer_cannot_modify_store_products(): void
    {
        $customer = User::where('email', 'customer@odiamart.com')->first();
        $product = Product::first();

        $response = $this->actingAs($customer)->postJson('/api/v1/store/products', [
            'product_id' => $product->id,
            'mrp' => 100,
            'selling_price' => 90,
        ]);

        // Customer does not have store staff access or permissions
        $response->assertStatus(403);
    }
}
