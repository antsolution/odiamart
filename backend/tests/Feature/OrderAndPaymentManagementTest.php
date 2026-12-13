<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductTaxRate;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderAndPaymentManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $customer;
    protected User $storeOwner;
    protected User $orderPicker;
    protected User $rider;
    protected Store $store;
    protected StoreBranch $branch;
    protected StoreProduct $storeProduct1;
    protected StoreProduct $storeProduct2;
    protected StoreProduct $substituteStoreProduct;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();

        $this->customer = User::where('role', 'customer')->first() ?? User::factory()->create([
            'role' => 'customer',
            'phone' => '+919437012345',
        ]);

        $this->storeOwner = User::where('role', 'store_owner')->first() ?? User::factory()->create([
            'role' => 'store_owner',
            'email' => 'owner.test@odiamart.com',
        ]);

        $this->orderPicker = User::where('role', 'order_picker')->first() ?? User::factory()->create([
            'role' => 'order_picker',
            'email' => 'picker.test@odiamart.com',
        ]);

        $this->rider = User::where('role', 'delivery_partner')->first() ?? User::factory()->create([
            'role' => 'delivery_partner',
            'phone' => '+919437099999',
        ]);

        $this->store = Store::where('slug', 'utkal-fresh-mart')->firstOrFail();
        $this->store->update(['verification_status' => 'approved', 'is_active' => true]);

        $this->branch = StoreBranch::where('store_id', $this->store->id)->firstOrFail();
        $this->branch->update(['is_active' => true, 'is_accepting_orders' => true, 'status' => 'active']);

        $category = Category::first();
        $brand = Brand::first();
        $taxRate = ProductTaxRate::first();

        // Product 1
        $p1 = Product::create([
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'tax_rate_id' => $taxRate->id,
            'name' => 'Fortune Mustard Oil 1L',
            'slug' => 'fortune-mustard-oil-1l-p8',
            'sku' => 'SKU-P8-OIL',
            'barcode' => '890103000001',
            'unit' => 'l',
            'status' => 'published',
        ]);

        $this->storeProduct1 = StoreProduct::create([
            'store_id' => $this->store->id,
            'product_id' => $p1->id,
            'selling_price' => 140.00,
            'mrp' => 160.00,
            'discount_percentage' => 12.5,
            'physical_stock' => 50,
            'reserved_stock' => 0,
            'low_stock_threshold' => 5,
            'stock_status' => 'in_stock',
            'is_available' => true,
            'is_visible' => true,
        ]);

        // Product 2
        $p2 = Product::create([
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'tax_rate_id' => $taxRate->id,
            'name' => 'Aashirvaad Atta 5kg',
            'slug' => 'aashirvaad-atta-5kg-p8',
            'sku' => 'SKU-P8-ATTA',
            'barcode' => '890103000002',
            'unit' => 'kg',
            'status' => 'published',
        ]);

        $this->storeProduct2 = StoreProduct::create([
            'store_id' => $this->store->id,
            'product_id' => $p2->id,
            'selling_price' => 240.00,
            'mrp' => 260.00,
            'discount_percentage' => 7.69,
            'physical_stock' => 30,
            'reserved_stock' => 0,
            'low_stock_threshold' => 5,
            'stock_status' => 'in_stock',
            'is_available' => true,
            'is_visible' => true,
        ]);

        // Substitute Product
        $pSub = Product::create([
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'tax_rate_id' => $taxRate->id,
            'name' => 'Dhara Mustard Oil 1L (Substitute)',
            'slug' => 'dhara-mustard-oil-1l-sub',
            'sku' => 'SKU-P8-SUB-OIL',
            'barcode' => '890103000003',
            'unit' => 'l',
            'status' => 'published',
        ]);

        $this->substituteStoreProduct = StoreProduct::create([
            'store_id' => $this->store->id,
            'product_id' => $pSub->id,
            'selling_price' => 145.00,
            'mrp' => 165.00,
            'discount_percentage' => 12.12,
            'physical_stock' => 20,
            'reserved_stock' => 0,
            'low_stock_threshold' => 5,
            'stock_status' => 'in_stock',
            'is_available' => true,
            'is_visible' => true,
        ]);
    }

    public function test_checkout_and_payment_success_with_simulator(): void
    {
        $payload = [
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'payment_method' => 'card',
            'payment_provider' => 'simulator',
            'items' => [
                ['store_product_id' => $this->storeProduct1->id, 'quantity' => 2],
            ],
            'recipient_name' => 'Ramesh Patnaik',
            'recipient_phone' => '+919437012345',
            'address_line1' => 'Plot 45, Saheed Nagar',
            'pincode' => '751007',
        ];

        $response = $this->actingAs($this->customer)
            ->postJson('/api/v1/orders/checkout', $payload);

        $response->assertStatus(201)
            ->assertJson(['success' => true])
            ->assertJsonPath('data.order.order_lifecycle_status', 'confirmed')
            ->assertJsonPath('data.payment.status', 'captured');

        // Verify stock reserved
        $this->storeProduct1->refresh();
        $this->assertEquals(2, (float)$this->storeProduct1->reserved_stock);

        // Verify OrderAddress created
        $orderId = $response->json('data.order.id');
        $this->assertDatabaseHas('order_addresses', [
            'order_id' => $orderId,
            'recipient_name' => 'Ramesh Patnaik',
            'pincode' => '751007',
        ]);
    }

    public function test_duplicate_requests_with_same_idempotency_key_returns_cached_response(): void
    {
        $idempotencyKey = 'IDEMP-' . uniqid();

        $payload = [
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'payment_method' => 'card',
            'payment_provider' => 'simulator',
            'items' => [
                ['store_product_id' => $this->storeProduct1->id, 'quantity' => 1],
            ],
            'recipient_name' => 'Ramesh Patnaik',
            'recipient_phone' => '+919437012345',
            'address_line1' => 'Plot 45, Saheed Nagar',
            'pincode' => '751007',
        ];

        // Request 1
        $res1 = $this->actingAs($this->customer)
            ->withHeader('X-Idempotency-Key', $idempotencyKey)
            ->postJson('/api/v1/orders/checkout', $payload);

        $res1->assertStatus(201);
        $orderNumber1 = $res1->json('data.order.order_number');

        // Request 2 (Duplicate with same idempotency key)
        $res2 = $this->actingAs($this->customer)
            ->withHeader('X-Idempotency-Key', $idempotencyKey)
            ->postJson('/api/v1/orders/checkout', $payload);

        $res2->assertStatus(201)
            ->assertHeader('X-Cache', 'HIT');

        $orderNumber2 = $res2->json('data.order.order_number');
        $this->assertEquals($orderNumber1, $orderNumber2);

        // Stock reserved should only be 1 (NOT 2)
        $this->storeProduct1->refresh();
        $this->assertEquals(1, (float)$this->storeProduct1->reserved_stock);
    }

    public function test_failed_payment_releases_reserved_stock_and_marks_payment_failed(): void
    {
        $initialReserved = (float)$this->storeProduct1->reserved_stock;

        $payload = [
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'payment_method' => 'card',
            'payment_provider' => 'simulator',
            'simulate_failure' => true,
            'items' => [
                ['store_product_id' => $this->storeProduct1->id, 'quantity' => 3],
            ],
            'recipient_name' => 'Ramesh Patnaik',
            'recipient_phone' => '+919437012345',
            'address_line1' => 'Plot 45, Saheed Nagar',
            'pincode' => '751007',
        ];

        $response = $this->actingAs($this->customer)
            ->postJson('/api/v1/orders/checkout', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.order.order_lifecycle_status', 'payment_failed')
            ->assertJsonPath('data.payment.status', 'failed');

        // Stock reserved should be released back to initial
        $this->storeProduct1->refresh();
        $this->assertEquals($initialReserved, (float)$this->storeProduct1->reserved_stock);
    }

    public function test_full_order_lifecycle_state_transitions(): void
    {
        // 1. Create order in confirmed status
        $order = Order::create([
            'customer_id' => $this->customer->id,
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'customer_name' => 'Subhashree Nayak',
            'customer_phone' => '+919437012345',
            'delivery_address_snapshot' => ['address_line1' => 'Saheed Nagar'],
            'delivery_pincode' => '751007',
            'status' => 'confirmed',
            'order_lifecycle_status' => 'confirmed',
            'subtotal' => 300.00,
            'total_amount' => 344.00,
        ]);

        $orderNumber = $order->order_number;

        // confirmed -> accepted (Store accepts)
        $res = $this->actingAs($this->storeOwner)
            ->postJson("/api/v1/orders/{$orderNumber}/transition", [
                'status' => 'accepted',
                'notes' => 'Store manager accepted order',
            ]);
        $res->assertStatus(200)->assertJsonPath('data.order.order_lifecycle_status', 'accepted');

        // accepted -> picking (Picker starts assembling)
        $res = $this->actingAs($this->orderPicker)
            ->postJson("/api/v1/orders/{$orderNumber}/transition", [
                'status' => 'picking',
            ]);
        $res->assertStatus(200)->assertJsonPath('data.order.order_lifecycle_status', 'picking');

        // picking -> packed (All items bagged)
        $res = $this->actingAs($this->orderPicker)
            ->postJson("/api/v1/orders/{$orderNumber}/transition", [
                'status' => 'packed',
            ]);
        $res->assertStatus(200)->assertJsonPath('data.order.order_lifecycle_status', 'packed');

        // packed -> rider_assigned
        $res = $this->actingAs($this->storeOwner)
            ->postJson("/api/v1/orders/{$orderNumber}/transition", [
                'status' => 'rider_assigned',
                'rider_id' => $this->rider->id,
            ]);
        $res->assertStatus(200)->assertJsonPath('data.order.order_lifecycle_status', 'rider_assigned');

        // rider_assigned -> picked_up
        $res = $this->actingAs($this->rider)
            ->postJson("/api/v1/orders/{$orderNumber}/transition", [
                'status' => 'picked_up',
            ]);
        $res->assertStatus(200)->assertJsonPath('data.order.order_lifecycle_status', 'picked_up');

        // picked_up -> out_for_delivery
        $res = $this->actingAs($this->rider)
            ->postJson("/api/v1/orders/{$orderNumber}/transition", [
                'status' => 'out_for_delivery',
            ]);
        $res->assertStatus(200)->assertJsonPath('data.order.order_lifecycle_status', 'out_for_delivery');

        // out_for_delivery -> delivered
        $res = $this->actingAs($this->rider)
            ->postJson("/api/v1/orders/{$orderNumber}/transition", [
                'status' => 'delivered',
            ]);
        $res->assertStatus(200)->assertJsonPath('data.order.order_lifecycle_status', 'delivered');

        // Verify audit history count
        $historyRes = $this->actingAs($this->customer)
            ->getJson("/api/v1/orders/{$orderNumber}/status-history");
        $historyRes->assertStatus(200)
            ->assertJsonCount(7, 'data'); // 7 transitions recorded
    }

    public function test_invalid_state_transition_is_rejected_with_422(): void
    {
        $order = Order::create([
            'customer_id' => $this->customer->id,
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'customer_name' => 'Subhashree Nayak',
            'customer_phone' => '+919437012345',
            'delivery_address_snapshot' => ['address_line1' => 'Saheed Nagar'],
            'delivery_pincode' => '751007',
            'status' => 'confirmed',
            'order_lifecycle_status' => 'confirmed',
            'subtotal' => 300.00,
            'total_amount' => 344.00,
        ]);

        // Attempting to jump from confirmed straight to packed (skipping accepted & picking)!
        $response = $this->actingAs($this->storeOwner)
            ->postJson("/api/v1/orders/{$order->order_number}/transition", [
                'status' => 'packed',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['status']);
    }

    public function test_supermarket_rejection_releases_reserved_stock(): void
    {
        $this->storeProduct1->update(['reserved_stock' => 5]);

        $order = Order::create([
            'customer_id' => $this->customer->id,
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'customer_name' => 'Subhashree Nayak',
            'customer_phone' => '+919437012345',
            'delivery_address_snapshot' => ['address_line1' => 'Saheed Nagar'],
            'delivery_pincode' => '751007',
            'status' => 'confirmed',
            'order_lifecycle_status' => 'confirmed',
            'subtotal' => 280.00,
            'total_amount' => 324.00,
        ]);

        $order->items()->create([
            'store_product_id' => $this->storeProduct1->id,
            'product_id' => $this->storeProduct1->product_id,
            'product_name' => 'Fortune Mustard Oil 1L',
            'unit_price' => 140.00,
            'quantity' => 2,
            'total_amount' => 280.00,
        ]);

        $response = $this->actingAs($this->storeOwner)
            ->postJson("/api/v1/orders/{$order->order_number}/transition", [
                'status' => 'rejected',
                'reason' => 'Store emergency closure due to local power outage',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.order.order_lifecycle_status', 'rejected');

        // Reserved stock should be decremented from 5 to 3
        $this->storeProduct1->refresh();
        $this->assertEquals(3, (float)$this->storeProduct1->reserved_stock);
    }

    public function test_full_and_partial_refund_processing(): void
    {
        $order = Order::create([
            'customer_id' => $this->customer->id,
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'customer_name' => 'Subhashree Nayak',
            'customer_phone' => '+919437012345',
            'delivery_address_snapshot' => ['address_line1' => 'Saheed Nagar'],
            'delivery_pincode' => '751007',
            'status' => 'delivered',
            'order_lifecycle_status' => 'delivered',
            'subtotal' => 280.00,
            'total_amount' => 300.00,
        ]);

        $payment = Payment::create([
            'order_id' => $order->id,
            'customer_id' => $this->customer->id,
            'provider' => 'simulator',
            'method' => 'card',
            'amount' => 300.00,
            'status' => 'captured',
            'transaction_reference' => 'TXN-REF-TEST',
        ]);

        // Partial Refund of ₹100
        $resPartial = $this->actingAs($this->storeOwner)
            ->postJson("/api/v1/orders/{$order->order_number}/refunds", [
                'amount' => 100.00,
                'reason' => 'One item missing from delivery bag',
            ]);

        $resPartial->assertStatus(200)
            ->assertJsonPath('data.refund.status', 'processed')
            ->assertJsonPath('data.refund.amount', '100.00');

        $order->refresh();
        $this->assertEquals('partial', $order->refund_status);
        $this->assertEquals(100.00, (float)$order->refunded_amount);

        // Second Refund of remaining ₹200 -> becomes Full Refund
        $resFull = $this->actingAs($this->storeOwner)
            ->postJson("/api/v1/orders/{$order->order_number}/refunds", [
                'amount' => 200.00,
                'reason' => 'Customer unsatisfied with replacement',
            ]);

        $resFull->assertStatus(200);
        $order->refresh();
        $this->assertEquals('full', $order->refund_status);
        $this->assertEquals(300.00, (float)$order->refunded_amount);

        // Third Refund attempting more should be rejected with 422
        $resExcess = $this->actingAs($this->storeOwner)
            ->postJson("/api/v1/orders/{$order->order_number}/refunds", [
                'amount' => 50.00,
                'reason' => 'Excess refund attempt',
            ]);

        $resExcess->assertStatus(422);
    }

    public function test_order_substitution_proposal_and_customer_acceptance(): void
    {
        $order = Order::create([
            'customer_id' => $this->customer->id,
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'customer_name' => 'Subhashree Nayak',
            'customer_phone' => '+919437012345',
            'delivery_address_snapshot' => ['address_line1' => 'Saheed Nagar'],
            'delivery_pincode' => '751007',
            'status' => 'picking',
            'order_lifecycle_status' => 'picking',
            'subtotal' => 140.00,
            'total_amount' => 160.00,
        ]);

        $item = $order->items()->create([
            'store_product_id' => $this->storeProduct1->id,
            'product_id' => $this->storeProduct1->product_id,
            'product_name' => 'Fortune Mustard Oil 1L',
            'unit_price' => 140.00,
            'quantity' => 1,
            'total_amount' => 140.00,
        ]);

        // Picker proposes Dhara 1L (₹145) instead of Fortune 1L (₹140)
        $resProp = $this->actingAs($this->orderPicker)
            ->postJson("/api/v1/orders/{$order->order_number}/substitutions", [
                'original_order_item_id' => $item->id,
                'substitute_store_product_id' => $this->substituteStoreProduct->id,
                'notes' => 'Fortune 1L batch depleted, offering Dhara 1L fresh stock',
            ]);

        $resProp->assertStatus(201)
            ->assertJsonPath('data.substitution.status', 'proposed')
            ->assertJsonPath('data.substitution.price_difference', '5.00');

        $subId = $resProp->json('data.substitution.id');

        // Customer accepts substitution
        $resAccept = $this->actingAs($this->customer)
            ->postJson("/api/v1/orders/substitutions/{$subId}/respond", [
                'accept' => true,
            ]);

        $resAccept->assertStatus(200)
            ->assertJsonPath('data.substitution.status', 'accepted_by_customer');

        // Verify line item was updated to Dhara Mustard Oil (Substituted)
        $item->refresh();
        $this->assertStringContainsString('Substituted', $item->product_name);
        $this->assertEquals(145.00, (float)$item->unit_price);
    }

    public function test_payment_webhook_signature_verification(): void
    {
        $payload = [
            'event' => 'payment.captured',
            'payment_id' => 'GATEWAY-PAY-1234',
            'order_id' => 'OM-ORD-20261113-ABCD',
            'amount' => 350.00,
            'status' => 'captured',
        ];

        $content = json_encode($payload);
        $secret = 'odiamart_simulator_secret_key';
        $validSignature = hash_hmac('sha256', $content, $secret);

        // 1. Valid Signature Test
        $resValid = $this->call(
            'POST',
            '/api/v1/webhooks/payments/simulator',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_SIMULATOR_SIGNATURE' => $validSignature,
            ],
            $content
        );

        $resValid->assertStatus(200)
            ->assertJson(['success' => true]);

        // 2. Invalid Signature Test
        $resInvalid = $this->call(
            'POST',
            '/api/v1/webhooks/payments/simulator',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_SIMULATOR_SIGNATURE' => 'invalid_signature_hash',
            ],
            $content
        );

        $resInvalid->assertStatus(401);
    }
}
