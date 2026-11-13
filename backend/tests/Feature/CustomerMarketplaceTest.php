<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductTaxRate;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerMarketplaceTest extends TestCase
{
    use RefreshDatabase;

    protected User $customer;
    protected Store $approvedStore;
    protected StoreBranch $storeBranch;
    protected StoreProduct $storeProductInStock;
    protected StoreProduct $storeProductOutOfStock;
    protected StoreProduct $secondStoreProduct;
    protected Coupon $coupon;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();

        $this->customer = User::where('role', 'customer')->first() ?? User::factory()->create([
            'role' => 'customer',
            'phone' => '+919437012345',
            'preferred_language' => 'or',
        ]);

        $this->approvedStore = Store::where('slug', 'utkal-fresh-mart')->firstOrFail();
        $this->approvedStore->update(['verification_status' => 'approved', 'is_active' => true]);

        $this->storeBranch = StoreBranch::where('store_id', $this->approvedStore->id)->firstOrFail();
        $this->storeBranch->update(['is_active' => true, 'is_accepting_orders' => true, 'status' => 'active']);

        $category = Category::first() ?? Category::create(['name' => 'Staples', 'slug' => 'staples']);
        $brand = Brand::first() ?? Brand::create(['name' => 'Tata', 'slug' => 'tata']);
        $taxRate = ProductTaxRate::firstOrCreate(
            ['rate' => 5.00],
            ['name' => 'GST 5%', 'hsn_code' => '1514', 'cgst_rate' => 2.50, 'sgst_rate' => 2.50, 'is_active' => true]
        );

        // Product 1: In Stock (Physical: 50, Reserved: 0)
        $product1 = Product::create([
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'tax_rate_id' => $taxRate->id,
            'name' => 'Fortune Mustard Oil 1L',
            'name_or' => 'ଫର୍ଚ୍ୟୁନ୍ ସୋରିଷ ତେଲ ୧ ଲିଟର',
            'slug' => 'fortune-oil-cust-test',
            'sku' => 'SKU-OIL-CUST-1',
            'barcode' => '8901030383748',
            'unit' => 'l',
            'status' => 'published',
        ]);

        $this->storeProductInStock = StoreProduct::create([
            'store_id' => $this->approvedStore->id,
            'product_id' => $product1->id,
            'selling_price' => 150.00,
            'mrp' => 165.00,
            'discount_percentage' => 9.09,
            'physical_stock' => 50,
            'reserved_stock' => 0,
            'low_stock_threshold' => 5,
            'stock_status' => 'in_stock',
            'is_available' => true,
            'is_visible' => true,
        ]);

        // Product 2: Out of Stock (Physical: 2, Reserved: 2 => Available: 0)
        $product2 = Product::create([
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'tax_rate_id' => $taxRate->id,
            'name' => 'Tata Salt 1kg',
            'slug' => 'tata-salt-cust-test',
            'sku' => 'SKU-SLT-CUST-2',
            'barcode' => '8901030383749',
            'unit' => 'kg',
            'status' => 'published',
        ]);

        $this->storeProductOutOfStock = StoreProduct::create([
            'store_id' => $this->approvedStore->id,
            'product_id' => $product2->id,
            'selling_price' => 28.00,
            'mrp' => 30.00,
            'discount_percentage' => 6.67,
            'physical_stock' => 2,
            'reserved_stock' => 2,
            'low_stock_threshold' => 5,
            'stock_status' => 'out_of_stock',
            'is_available' => false,
            'is_visible' => true,
        ]);

        // Second Store (for single-cart violation test)
        $otherStore = Store::firstOrCreate(
            ['slug' => 'kalinga-mega-bazaar'],
            [
                'name' => 'Kalinga Mega Bazaar',
                'owner_name' => 'Kalinga Owner',
                'contact_phone' => '+916742589099',
                'contact_email' => 'kalinga@odiamart.com',
                'address' => 'Badambadi Square',
                'town' => 'Cuttack',
                'district' => 'Cuttack',
                'state' => 'Odisha',
                'pincode' => '753012',
                'pan_number' => 'KLNGA1234F',
                'fssai_license_number' => '12024002000456',
                'verification_status' => 'approved',
                'is_active' => true,
            ]
        );

        $this->secondStoreProduct = StoreProduct::create([
            'store_id' => $otherStore->id,
            'product_id' => $product1->id,
            'selling_price' => 155.00,
            'mrp' => 165.00,
            'discount_percentage' => 6.06,
            'physical_stock' => 20,
            'reserved_stock' => 0,
            'low_stock_threshold' => 5,
            'stock_status' => 'in_stock',
            'is_available' => true,
            'is_visible' => true,
        ]);

        $this->coupon = Coupon::firstOrCreate(
            ['code' => 'ODIAFIRST'],
            [
                'title' => 'First Order Discount (10% Off)',
                'discount_type' => 'percentage',
                'discount_value' => 10.00,
                'min_order_amount' => 200.00,
                'max_discount_amount' => 100.00,
                'is_active' => true,
            ]
        );
    }

    public function test_customer_can_browse_approved_active_supermarkets(): void
    {
        $response = $this->getJson('/api/v1/customer/stores?lat=20.2912&lng=85.8456');

        $response->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonFragment(['slug' => 'utkal-fresh-mart']);
    }

    public function test_unapproved_stores_are_hidden_from_customer_marketplace(): void
    {
        Store::firstOrCreate(
            ['slug' => 'unverified-store'],
            [
                'name' => 'Unverified Store',
                'owner_name' => 'Unverified Owner',
                'contact_phone' => '+916742589088',
                'contact_email' => 'unverified@odiamart.com',
                'address' => 'Chandrasekharpur',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751007',
                'pan_number' => 'UNVRF1234F',
                'fssai_license_number' => '12024003000789',
                'verification_status' => 'pending',
                'is_active' => false,
            ]
        );

        $response = $this->getJson('/api/v1/customer/stores');

        $response->assertStatus(200)
            ->assertJsonMissing(['slug' => 'unverified-store']);
    }

    public function test_customer_can_browse_store_products_with_real_availability(): void
    {
        $response = $this->getJson("/api/v1/customer/stores/{$this->approvedStore->slug}/products");

        $response->assertStatus(200)
            ->assertJson(['success' => true]);

        $items = collect($response->json('data.data'));
        $inStockItem = $items->firstWhere('id', $this->storeProductInStock->id);
        $outOfStockItem = $items->firstWhere('id', $this->storeProductOutOfStock->id);

        $this->assertNotNull($inStockItem);
        $this->assertTrue($inStockItem['is_available']);
        $this->assertEquals(50, $inStockItem['available_quantity']);

        $this->assertNotNull($outOfStockItem);
        $this->assertFalse($outOfStockItem['is_available']);
        $this->assertEquals(0, $outOfStockItem['available_quantity']);
    }

    public function test_single_store_cart_validation_rejects_products_from_another_supermarket(): void
    {
        $payload = [
            'store_id' => $this->approvedStore->id,
            'branch_id' => $this->storeBranch->id,
            'items' => [
                [
                    'store_product_id' => $this->storeProductInStock->id,
                    'quantity' => 1,
                ],
                [
                    // Item from different store!
                    'store_product_id' => $this->secondStoreProduct->id,
                    'quantity' => 1,
                ],
            ],
        ];

        $response = $this->postJson('/api/v1/customer/cart/quote', $payload);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['store_product_id']);
    }

    public function test_checkout_quote_calculation_with_gst_and_delivery_fee(): void
    {
        // 2 units * ₹150 = ₹300 subtotal (< ₹500 so ₹29 delivery fee applies)
        $payload = [
            'store_id' => $this->approvedStore->id,
            'branch_id' => $this->storeBranch->id,
            'items' => [
                [
                    'store_product_id' => $this->storeProductInStock->id,
                    'quantity' => 2,
                ],
            ],
            'tip_amount' => 20.00,
        ];

        $response = $this->postJson('/api/v1/customer/cart/quote', $payload);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'summary' => [
                        'subtotal' => 300.00,
                        'tax_amount' => 15.00, // 5% of 300 = 15
                        'delivery_fee' => 29.00,
                        'packaging_fee' => 15.00,
                        'tip_amount' => 20.00,
                        'total_amount' => 379.00, // 300 + 15 + 29 + 15 + 20 = 379
                    ],
                ],
            ]);
    }

    public function test_checkout_quote_applies_valid_coupon_discount(): void
    {
        // 2 units * ₹150 = ₹300 subtotal. ODIAFIRST = 10% off = ₹30 discount
        $payload = [
            'store_id' => $this->approvedStore->id,
            'branch_id' => $this->storeBranch->id,
            'items' => [
                [
                    'store_product_id' => $this->storeProductInStock->id,
                    'quantity' => 2,
                ],
            ],
            'coupon_code' => 'ODIAFIRST',
        ];

        $response = $this->postJson('/api/v1/customer/cart/quote', $payload);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'summary' => [
                        'discount_amount' => 30.00,
                        'coupon' => [
                            'code' => 'ODIAFIRST',
                        ],
                    ],
                ],
            ]);
    }

    public function test_customer_can_place_order_with_cash_on_delivery(): void
    {
        $address = UserAddress::create([
            'user_id' => $this->customer->id,
            'recipient_name' => 'Subhashree Nayak',
            'recipient_phone' => '+919437012345',
            'address_line1' => 'Plot 104, Saheed Nagar',
            'city' => 'Bhubaneswar',
            'district' => 'Khordha',
            'state' => 'Odisha',
            'pincode' => '751007',
            'type' => 'home',
            'is_default' => true,
        ]);

        $initialReserved = (float)$this->storeProductInStock->reserved_stock;

        $payload = [
            'store_id' => $this->approvedStore->id,
            'branch_id' => $this->storeBranch->id,
            'delivery_address_id' => $address->id,
            'payment_method' => 'cash_on_delivery',
            'items' => [
                [
                    'store_product_id' => $this->storeProductInStock->id,
                    'quantity' => 2,
                ],
            ],
            'coupon_code' => 'ODIAFIRST',
            'special_instructions' => 'Please ring bell upon arrival.',
        ];

        $response = $this->actingAs($this->customer)
            ->postJson('/api/v1/customer/orders', $payload);

        $response->assertStatus(201)
            ->assertJson(['success' => true])
            ->assertJsonStructure([
                'data' => [
                    'order' => [
                        'id',
                        'order_number',
                        'delivery_otp',
                        'status',
                        'total_amount',
                        'items',
                    ],
                ],
            ]);

        $orderNumber = $response->json('data.order.order_number');
        $this->assertDatabaseHas('orders', [
            'order_number' => $orderNumber,
            'status' => 'placed',
            'payment_method' => 'cash_on_delivery',
        ]);

        // Verify stock reservation was created
        $this->storeProductInStock->refresh();
        $this->assertEquals($initialReserved + 2, (float)$this->storeProductInStock->reserved_stock);

        // Verify delivery OTP is 4 digits
        $otp = $response->json('data.order.delivery_otp');
        $this->assertEquals(4, strlen($otp));
    }

    public function test_placing_order_fails_if_insufficient_stock(): void
    {
        $payload = [
            'store_id' => $this->approvedStore->id,
            'branch_id' => $this->storeBranch->id,
            'payment_method' => 'cash_on_delivery',
            'items' => [
                [
                    // Attempting to buy 100 units when only 50 available
                    'store_product_id' => $this->storeProductInStock->id,
                    'quantity' => 100,
                ],
            ],
        ];

        $response = $this->actingAs($this->customer)
            ->postJson('/api/v1/customer/orders', $payload);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['stock']);
    }

    public function test_customer_can_view_order_tracking_and_delivery_otp(): void
    {
        $order = Order::create([
            'customer_id' => $this->customer->id,
            'store_id' => $this->approvedStore->id,
            'branch_id' => $this->storeBranch->id,
            'customer_name' => 'Subhashree Nayak',
            'customer_phone' => '+919437012345',
            'delivery_address_snapshot' => ['address_line1' => 'Saheed Nagar'],
            'delivery_pincode' => '751007',
            'status' => 'placed',
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'pending',
            'subtotal' => 150.00,
            'delivery_fee' => 29.00,
            'packaging_fee' => 15.00,
            'tax_amount' => 7.50,
            'total_amount' => 201.50,
        ]);

        $response = $this->actingAs($this->customer)
            ->getJson("/api/v1/customer/orders/{$order->order_number}");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'order' => [
                        'order_number' => $order->order_number,
                        'status' => 'placed',
                    ],
                    'delivery_otp' => $order->delivery_otp,
                ],
            ]);
    }

    public function test_customer_can_cancel_placed_order_and_release_reserved_stock(): void
    {
        $this->storeProductInStock->update(['reserved_stock' => 5]);

        $order = Order::create([
            'customer_id' => $this->customer->id,
            'store_id' => $this->approvedStore->id,
            'branch_id' => $this->storeBranch->id,
            'customer_name' => 'Subhashree Nayak',
            'customer_phone' => '+919437012345',
            'delivery_address_snapshot' => ['address_line1' => 'Saheed Nagar'],
            'delivery_pincode' => '751007',
            'status' => 'placed',
            'subtotal' => 150.00,
            'total_amount' => 201.50,
        ]);

        $order->items()->create([
            'store_product_id' => $this->storeProductInStock->id,
            'product_id' => $this->storeProductInStock->product_id,
            'product_name' => 'Fortune Mustard Oil 1L',
            'unit_price' => 150.00,
            'quantity' => 2,
            'total_amount' => 300.00,
        ]);

        $response = $this->actingAs($this->customer)
            ->postJson("/api/v1/customer/orders/{$order->order_number}/cancel", [
                'reason' => 'Changed delivery address',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'order' => [
                        'status' => 'cancelled',
                        'cancellation_reason' => 'Changed delivery address',
                    ],
                ],
            ]);

        // Reserved stock should be released from 5 to 3
        $this->storeProductInStock->refresh();
        $this->assertEquals(3, (float)$this->storeProductInStock->reserved_stock);
    }

    public function test_customer_can_prepare_reorder_from_past_order(): void
    {
        $order = Order::create([
            'customer_id' => $this->customer->id,
            'store_id' => $this->approvedStore->id,
            'branch_id' => $this->storeBranch->id,
            'customer_name' => 'Subhashree Nayak',
            'customer_phone' => '+919437012345',
            'delivery_address_snapshot' => ['address_line1' => 'Saheed Nagar'],
            'delivery_pincode' => '751007',
            'status' => 'delivered',
            'subtotal' => 150.00,
            'total_amount' => 201.50,
        ]);

        $order->items()->create([
            'store_product_id' => $this->storeProductInStock->id,
            'product_id' => $this->storeProductInStock->product_id,
            'product_name' => 'Fortune Mustard Oil 1L',
            'unit_price' => 150.00,
            'quantity' => 1,
            'total_amount' => 150.00,
        ]);

        $response = $this->actingAs($this->customer)
            ->postJson("/api/v1/customer/orders/{$order->order_number}/reorder");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'store_id' => $this->approvedStore->id,
                    'all_available' => true,
                ],
            ]);
    }

    public function test_customer_can_toggle_favourites_and_retrieve_list(): void
    {
        // Toggle favorite on store
        $res1 = $this->actingAs($this->customer)
            ->postJson('/api/v1/customer/favourites/toggle', [
                'favourable_type' => 'store',
                'favourable_id' => $this->approvedStore->id,
            ]);

        $res1->assertStatus(200)
            ->assertJson(['success' => true, 'is_favourited' => true]);

        // Get favorites list
        $resList = $this->actingAs($this->customer)
            ->getJson('/api/v1/customer/favourites');

        $resList->assertStatus(200)
            ->assertJsonFragment(['slug' => 'utkal-fresh-mart']);

        // Toggle again to remove
        $res2 = $this->actingAs($this->customer)
            ->postJson('/api/v1/customer/favourites/toggle', [
                'favourable_type' => 'store',
                'favourable_id' => $this->approvedStore->id,
            ]);

        $res2->assertStatus(200)
            ->assertJson(['success' => true, 'is_favourited' => false]);
    }

    public function test_customer_can_submit_support_ticket(): void
    {
        $response = $this->actingAs($this->customer)
            ->postJson('/api/v1/customer/support/tickets', [
                'subject' => 'Delivery delay inquiry',
                'category' => 'delivery_delay',
                'message' => 'Rider has not arrived yet for order in Saheed Nagar.',
            ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'subject' => 'Delivery delay inquiry',
                    'status' => 'open',
                ],
            ]);
    }
}
