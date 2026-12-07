<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminGlobalInventoryTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $customer;
    protected User $storeOwner;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();

        $this->superAdmin = User::where('email', 'admin@odiamart.com')->firstOrFail();
        $this->customer = User::where('email', 'customer@odiamart.com')->firstOrFail();
        $this->storeOwner = User::where('email', 'owner.utkal@odiamart.com')->firstOrFail();
    }

    public function test_admin_can_view_global_inventory_across_all_supermarkets(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->getJson('/api/v1/admin/inventory/products');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'data' => [
                        '*' => [
                            'id',
                            'store_id',
                            'product_id',
                            'physical_stock',
                            'reserved_stock',
                            'selling_price',
                            'mrp',
                            'stock_status',
                            'is_visible',
                            'store',
                            'product',
                        ]
                    ],
                    'total',
                    'current_page',
                ]
            ]);
    }

    public function test_admin_can_filter_global_inventory_by_store_and_status(): void
    {
        $store = Store::approved()->firstOrFail();

        $response = $this->actingAs($this->superAdmin)
            ->getJson("/api/v1/admin/inventory/products?store_id={$store->id}&stock_status=in_stock");

        $response->assertStatus(200);
        $data = $response->json('data.data');

        foreach ($data as $item) {
            $this->assertEquals($store->id, $item['store_id']);
            $this->assertEquals('in_stock', $item['stock_status']);
        }
    }

    public function test_admin_can_search_global_inventory_by_product_name_and_sku(): void
    {
        $product = Product::firstOrFail();

        $response = $this->actingAs($this->superAdmin)
            ->getJson("/api/v1/admin/inventory/products?search={$product->name}");

        $response->assertStatus(200);
        $data = $response->json('data.data');
        $this->assertNotEmpty($data);
    }

    public function test_admin_can_adjust_stock_globally_with_audit_trail(): void
    {
        $sp = StoreProduct::firstOrFail();
        $initialStock = (float) $sp->physical_stock;

        $response = $this->actingAs($this->superAdmin)
            ->postJson('/api/v1/admin/inventory/adjust', [
                'store_product_id' => $sp->id,
                'quantity_adjusted' => 25.5,
                'adjustment_type' => 'audit_reconciliation',
                'reason' => 'Quarterly physical inventory verification discrepancy resolved.',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ]);

        $sp->refresh();
        $this->assertEquals($initialStock + 25.5, (float) $sp->physical_stock);

        // Verify audit log recorded
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'admin.inventory.adjusted',
            'auditable_type' => StoreProduct::class,
            'auditable_id' => $sp->id,
        ]);
    }

    public function test_admin_can_toggle_product_visibility_kill_switch(): void
    {
        $sp = StoreProduct::firstOrFail();
        $initialVisibility = (bool) $sp->is_visible;

        $response = $this->actingAs($this->superAdmin)
            ->patchJson("/api/v1/admin/inventory/products/{$sp->id}/visibility");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'is_visible' => !$initialVisibility,
                ]
            ]);

        $sp->refresh();
        $this->assertEquals(!$initialVisibility, (bool) $sp->is_visible);

        // Toggle back
        $response2 = $this->actingAs($this->superAdmin)
            ->patchJson("/api/v1/admin/inventory/products/{$sp->id}/visibility");

        $response2->assertStatus(200);
        $sp->refresh();
        $this->assertEquals($initialVisibility, (bool) $sp->is_visible);
    }

    public function test_admin_can_broadcast_catalogue_product_to_all_supermarkets(): void
    {
        $category = \App\Models\Category::firstOrFail();
        $brand = \App\Models\Brand::firstOrFail();
        $product = Product::create([
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'name' => 'Broadcast Test Odisha Rice',
            'slug' => 'broadcast-test-odisha-rice-' . time(),
            'sku' => 'TEST-RICE-BROADCAST-' . time(),
            'mrp' => 60.00,
            'unit' => 'kg',
            'unit_value' => 1,
            'is_weight_based' => false,
        ]);

        $approvedStoresCount = Store::approved()->count();
        $this->assertGreaterThan(0, $approvedStoresCount);

        // Before broadcast: 0 stores have this product
        $this->assertEquals(0, StoreProduct::where('product_id', $product->id)->count());

        $response = $this->actingAs($this->superAdmin)
            ->postJson('/api/v1/admin/inventory/broadcast', [
                'product_id' => $product->id,
                'selling_price' => 54.00,
                'mrp' => 60.00,
                'initial_stock' => 100,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ]);

        // Verify that every approved store now has this product listed
        $listedStoresCount = StoreProduct::where('product_id', $product->id)->count();
        $this->assertEquals($approvedStoresCount, $listedStoresCount);

        // Verify audit log
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'admin.catalogue.broadcast',
            'auditable_type' => Product::class,
            'auditable_id' => $product->id,
        ]);
    }

    public function test_unauthorized_user_cannot_access_global_inventory_controls(): void
    {
        // Customer blocked
        $this->actingAs($this->customer)
            ->getJson('/api/v1/admin/inventory/products')
            ->assertStatus(403);

        $this->actingAs($this->customer)
            ->postJson('/api/v1/admin/inventory/adjust', [
                'store_product_id' => 1,
                'quantity_adjusted' => 10,
                'adjustment_type' => 'audit_reconciliation',
                'reason' => 'Unauthorized attempt',
            ])
            ->assertStatus(403);

        // Store owner blocked from central admin inventory
        $this->actingAs($this->storeOwner)
            ->getJson('/api/v1/admin/inventory/products')
            ->assertStatus(403);
    }
}
