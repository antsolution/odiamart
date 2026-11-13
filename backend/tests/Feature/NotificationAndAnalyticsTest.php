<?php

namespace Tests\Feature;

use App\Models\Banner;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\CustomerFavourite;
use App\Models\DeliveryPartner;
use App\Models\Notification;
use App\Models\NotificationTemplate;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductTaxRate;
use App\Models\Review;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\SupportMessage;
use App\Models\SupportTicket;
use App\Models\User;
use App\Services\Analytics\AdminAnalyticsService;
use App\Services\Analytics\StoreAnalyticsService;
use App\Services\Marketing\LoyaltyService;
use App\Services\Notifications\NotificationRecipient;
use App\Services\Notifications\NotificationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NotificationAndAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;
    protected User $supportAgent;
    protected User $storeOwner;
    protected User $customerUser;
    protected Store $store;
    protected StoreBranch $branch;
    protected Category $category;
    protected Brand $brand;
    protected Product $product;
    protected StoreProduct $storeProduct;
    protected Order $order;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::factory()->create([
            'name' => 'Operations Admin',
            'email' => 'admin@odiamart.com',
            'phone' => '9999999999',
            'role' => 'super_admin',
        ]);

        $this->supportAgent = User::factory()->create([
            'name' => 'Priyanka Mohapatra',
            'email' => 'support@odiamart.com',
            'phone' => '9888888888',
            'role' => 'support_agent',
        ]);

        $this->storeOwner = User::factory()->create([
            'name' => 'Pradeep Kumar',
            'email' => 'owner.utkal@odiamart.com',
            'phone' => '9861000000',
            'role' => 'store_owner',
        ]);

        $this->customerUser = User::factory()->create([
            'name' => 'Subhashree Dash',
            'email' => 'subhashree@odiamart.com',
            'phone' => '9437012345',
            'role' => 'customer',
            'preferred_language' => 'en',
        ]);

        $this->store = Store::create([
            'name' => 'Utkal Fresh Mart',
            'slug' => 'utkal-fresh-mart',
            'owner_name' => 'Pradeep Kumar',
            'contact_phone' => '9861000000',
            'contact_email' => 'pradeep@utkalfresh.com',
            'address' => 'Plot 102, Saheed Nagar',
            'town' => 'Bhubaneswar',
            'city' => 'Bhubaneswar',
            'district' => 'Khordha',
            'state' => 'Odisha',
            'pincode' => '751007',
            'pan_number' => 'ABCDE1234F',
            'fssai_license_number' => '12024999000123',
            'bank_account_name' => 'Utkal Fresh Mart',
            'bank_account_number' => '123456789012',
            'bank_ifsc' => 'SBIN0001234',
            'verification_status' => 'approved',
            'status' => 'approved',
            'commission_rate' => 8.0,
            'is_active' => true,
        ]);

        $this->branch = StoreBranch::create([
            'store_id' => $this->store->id,
            'name' => 'Saheed Nagar Branch',
            'branch_code' => 'UFM-001',
            'slug' => 'saheed-nagar',
            'contact_phone' => '0674-2540001',
            'contact_email' => 'branch.saheed@utkalfresh.com',
            'address_line1' => 'Plot 142, Main Road, Saheed Nagar',
            'town' => 'Bhubaneswar',
            'district' => 'Khordha',
            'state' => 'Odisha',
            'pincode' => '751007',
            'latitude' => 20.2961000,
            'longitude' => 85.8245000,
            'delivery_radius_km' => 6.0,
            'is_active' => true,
            'is_accepting_orders' => true,
            'status' => 'active',
        ]);

        $this->category = Category::create([
            'name' => 'Atta & Flours',
            'name_or' => 'ଅଟା ଏବଂ ମଇଦା',
            'slug' => 'atta-flours',
            'is_active' => true,
        ]);

        $this->brand = Brand::create([
            'name' => 'Aashirvaad',
            'name_or' => 'ଆଶୀର୍ବାଦ',
            'slug' => 'aashirvaad',
            'is_active' => true,
        ]);

        $taxRate = ProductTaxRate::create([
            'name' => 'GST 5%',
            'rate' => 5.0,
            'hsn_code' => '1101',
            'is_active' => true,
        ]);

        $this->product = Product::create([
            'name' => 'Aashirvaad Superior MP Sharbati Atta 5kg',
            'name_or' => 'ଆଶୀର୍ବାଦ ସୁପିରିଅର୍ ଶରବତୀ ଅଟା ୫ କିଗ୍ରା',
            'slug' => 'aashirvaad-sharbati-atta-5kg',
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'tax_rate_id' => $taxRate->id,
            'sku' => 'ATT-AASH-5KG',
            'barcode' => '890103000001',
            'unit' => 'kg',
            'net_weight' => 5.0,
            'is_active' => true,
        ]);

        $this->storeProduct = StoreProduct::create([
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'mrp' => 320.00,
            'selling_price' => 295.00,
            'cost_price' => 265.00,
            'stock_quantity' => 25,
            'is_available' => true,
        ]);

        $this->order = Order::create([
            'order_number' => 'ORD-20261113-1001',
            'customer_id' => $this->customerUser->id,
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'customer_name' => $this->customerUser->name,
            'customer_phone' => $this->customerUser->phone,
            'delivery_address_snapshot' => ['address' => 'Plot 45, Forest Park, Bhubaneswar'],
            'delivery_pincode' => '751009',
            'status' => 'delivered',
            'payment_method' => 'upi',
            'payment_status' => 'paid',
            'subtotal' => 295.00,
            'delivery_fee' => 30.00,
            'packaging_fee' => 15.00,
            'tax_amount' => 14.75,
            'discount_amount' => 0.00,
            'total_amount' => 340.00,
            'delivery_otp' => '5482',
            'placed_at' => now()->subMinutes(35),
            'confirmed_at' => now()->subMinutes(30),
            'delivered_at' => now()->subMinutes(5),
        ]);

        OrderItem::create([
            'order_id' => $this->order->id,
            'store_product_id' => $this->storeProduct->id,
            'product_id' => $this->product->id,
            'product_name' => $this->product->name,
            'unit' => 'kg',
            'unit_price' => 295.00,
            'quantity' => 1.0,
            'tax_rate' => 5.0,
            'tax_amount' => 14.75,
            'total_amount' => 295.00,
        ]);
    }

    /**
     * 1. Test notification dispatch across in_app, fcm, sms, whatsapp, email.
     */
    public function test_notification_service_dispatches_events_across_channels(): void
    {
        /** @var NotificationService $service */
        $service = app(NotificationService::class);

        $results = $service->dispatchEvent(
            $this->customerUser,
            'order_confirmed',
            [
                'order_number' => $this->order->order_number,
                'amount' => '340.00',
                'store_name' => $this->store->name,
            ],
            ['in_app', 'fcm', 'sms', 'whatsapp', 'email']
        );

        $this->assertTrue($results['in_app']['success']);
        $this->assertTrue($results['fcm']['success']);
        $this->assertTrue($results['sms']['success']);
        $this->assertTrue($results['whatsapp']['success']);
        $this->assertTrue($results['email']['success']);

        // Assert database record created for in_app
        $notification = Notification::where('user_id', $this->customerUser->id)
            ->where('event_type', 'order_confirmed')
            ->first();

        $this->assertNotNull($notification);
        $this->assertStringContainsString('ORD-20261113-1001', $notification->title);
        $this->assertStringContainsString('Utkal Fresh Mart', $notification->body);
        $this->assertNull($notification->read_at);
    }

    /**
     * 2. Test in-app notification retrieval, unread count, and marking read.
     */
    public function test_in_app_notification_retrieval_and_read_status(): void
    {
        $notification = Notification::create([
            'user_id' => $this->customerUser->id,
            'event_type' => 'order_delivered',
            'channel' => 'in_app',
            'title' => 'Order Delivered',
            'body' => 'Your groceries have arrived at your doorstep.',
            'status' => 'sent',
        ]);

        $response = $this->actingAs($this->customerUser)
            ->getJson('/api/v1/notifications');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'unread_count' => 1,
            ]);

        // Mark as read
        $readRes = $this->actingAs($this->customerUser)
            ->postJson("/api/v1/notifications/{$notification->id}/read");

        $readRes->assertStatus(200);
        $this->assertNotNull($notification->fresh()->read_at);
        $this->assertEquals('read', $notification->fresh()->status);
    }

    /**
     * 3. Test Admin Analytics overview, GMV, store performance, and delivery metrics.
     */
    public function test_admin_analytics_aggregates_gmv_revenue_and_counts(): void
    {
        /** @var AdminAnalyticsService $service */
        $service = app(AdminAnalyticsService::class);

        $overview = $service->getOverviewMetrics();
        $this->assertGreaterThanOrEqual(1, $overview['total_customers']);
        $this->assertGreaterThanOrEqual(1, $overview['active_stores']);
        $this->assertGreaterThanOrEqual(340.0, $overview['gross_merchandise_value']);
        $this->assertGreaterThanOrEqual(30.0, $overview['platform_revenue']);

        $storePerf = $service->getStorePerformance(5);
        $this->assertNotEmpty($storePerf);
        $this->assertEquals($this->store->name, $storePerf[0]['name']);
        $this->assertEquals(340.0, $storePerf[0]['total_sales_gmv']);

        $deliveryPerf = $service->getDeliveryPerformance();
        $this->assertGreaterThanOrEqual(0, $deliveryPerf['completed_deliveries']);
    }

    /**
     * 4. Test Store Analytics daily sales, POS vs online split, and inventory alerts.
     */
    public function test_store_analytics_reports_sales_inventory_and_pos_split(): void
    {
        /** @var StoreAnalyticsService $service */
        $service = app(StoreAnalyticsService::class);

        $metrics = $service->getStoreMetrics($this->store->id);

        $this->assertArrayHasKey('daily_sales', $metrics);
        $this->assertArrayHasKey('pos_vs_online', $metrics);
        $this->assertArrayHasKey('inventory_alerts', $metrics);
        $this->assertArrayHasKey('fulfilment_performance', $metrics);
        $this->assertEquals(100.0, $metrics['fulfilment_performance']['fulfilment_rate']);
    }

    /**
     * 5. Test Customer Support Ticket creation, threaded messages, and internal notes isolation.
     */
    public function test_support_ticket_creation_and_threaded_messaging(): void
    {
        // Customer creates ticket
        $createRes = $this->actingAs($this->customerUser)
            ->postJson('/api/v1/support/tickets', [
                'subject' => 'Late delivery inquiry',
                'category' => 'delivery_delay',
                'message' => 'Rider has not arrived yet for order ORD-20261113-1001',
                'order_id' => $this->order->id,
                'priority' => 'high',
            ]);

        $createRes->assertStatus(201);
        $ticketId = $createRes->json('data.id');

        // Agent adds an internal note
        $noteRes = $this->actingAs($this->supportAgent)
            ->postJson("/api/v1/support/tickets/{$ticketId}/messages", [
                'message' => 'Checked with dispatch: rider was caught in traffic near Kalpana Square.',
                'is_internal_note' => true,
            ]);

        $noteRes->assertStatus(200);

        // Customer views ticket (internal note must NOT be visible to customer)
        $customerView = $this->actingAs($this->customerUser)
            ->getJson("/api/v1/support/tickets/{$ticketId}");

        $customerView->assertStatus(200);
        $messages = $customerView->json('data.messages');
        $this->assertCount(1, $messages); // only the initial message
        $this->assertEquals('customer', $messages[0]['sender_type']);

        // Agent views ticket (internal note MUST be visible to staff)
        $agentView = $this->actingAs($this->supportAgent)
            ->getJson("/api/v1/support/tickets/{$ticketId}");

        $agentView->assertStatus(200);
        $agentMessages = $agentView->json('data.messages');
        $this->assertCount(2, $agentMessages); // initial message + internal note
    }

    /**
     * 6. Test Support Ticket resolution lifecycle and customer satisfaction rating.
     */
    public function test_support_ticket_resolution_and_customer_rating(): void
    {
        $ticket = SupportTicket::create([
            'user_id' => $this->customerUser->id,
            'subject' => 'Damaged carton',
            'category' => 'damaged_item',
            'status' => 'in_progress',
        ]);

        // Agent resolves ticket
        $resolveRes = $this->actingAs($this->supportAgent)
            ->postJson("/api/v1/support/tickets/{$ticket->id}/status", [
                'status' => 'resolved',
                'resolution_notes' => 'Store approved ₹50 replacement coupon credited to customer wallet.',
            ]);

        $resolveRes->assertStatus(200);
        $this->assertEquals('resolved', $ticket->fresh()->status);
        $this->assertNotNull($ticket->fresh()->resolved_at);

        // Customer rates satisfaction
        $rateRes = $this->actingAs($this->customerUser)
            ->postJson("/api/v1/support/tickets/{$ticket->id}/rate", [
                'rating' => 5,
            ]);

        $rateRes->assertStatus(200);
        $this->assertEquals(5, $ticket->fresh()->satisfaction_rating);
    }

    /**
     * 7. Test Coupon validation, min order value check, and per-user limits.
     */
    public function test_coupon_validation_and_per_user_limit(): void
    {
        $coupon = Coupon::create([
            'code' => 'ODIAFEST10',
            'title' => 'Festival Special 10% Off',
            'discount_type' => 'percentage',
            'discount_value' => 10.0,
            'min_order_amount' => 200.0,
            'max_discount_amount' => 50.0,
            'per_user_limit' => 1,
            'is_active' => true,
        ]);

        // Validate coupon for eligible subtotal (₹295)
        $validRes = $this->actingAs($this->customerUser)
            ->postJson('/api/v1/marketing/coupons/validate', [
                'code' => 'ODIAFEST10',
                'subtotal' => 295.0,
            ]);

        $validRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'discount_amount' => 29.5, // 10% of 295
                ],
            ]);

        // Record a redemption for this user
        CouponRedemption::create([
            'coupon_id' => $coupon->id,
            'user_id' => $this->customerUser->id,
            'order_id' => $this->order->id,
            'discount_amount' => 29.5,
        ]);

        // Trying to use coupon again should fail due to per_user_limit = 1
        $secondUseRes = $this->actingAs($this->customerUser)
            ->postJson('/api/v1/marketing/coupons/validate', [
                'code' => 'ODIAFEST10',
                'subtotal' => 295.0,
            ]);

        $secondUseRes->assertStatus(422);
    }

    /**
     * 8. Test Promotional Banners and Customer Favourites toggling.
     */
    public function test_promotional_banners_and_customer_favourites(): void
    {
        $banner = Banner::create([
            'title' => 'Fresh Dairy & Paneer Festival',
            'image_url' => 'https://odiamart.com/banners/dairy.jpg',
            'placement' => 'home_hero',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $bannerRes = $this->getJson('/api/v1/marketing/banners?placement=home_hero');
        $bannerRes->assertStatus(200)
            ->assertJsonFragment(['title' => 'Fresh Dairy & Paneer Festival']);

        // Toggle favourite store
        $favRes = $this->actingAs($this->customerUser)
            ->postJson('/api/v1/marketing/favourites/toggle', [
                'favourable_type' => 'store',
                'favourable_id' => $this->store->id,
            ]);

        $favRes->assertStatus(200)->assertJson(['is_favourite' => true]);
        $this->assertDatabaseHas('customer_favourites', [
            'user_id' => $this->customerUser->id,
            'favourable_type' => 'store',
            'favourable_id' => $this->store->id,
        ]);

        // Toggle again should remove it
        $unfavRes = $this->actingAs($this->customerUser)
            ->postJson('/api/v1/marketing/favourites/toggle', [
                'favourable_type' => 'store',
                'favourable_id' => $this->store->id,
            ]);

        $unfavRes->assertStatus(200)->assertJson(['is_favourite' => false]);
    }

    /**
     * 9. Test Product Reviews and Verified Purchase Tagging.
     */
    public function test_product_reviews_and_verified_purchase_tag(): void
    {
        $reviewRes = $this->actingAs($this->customerUser)
            ->postJson('/api/v1/marketing/reviews', [
                'product_id' => $this->product->id,
                'order_id' => $this->order->id, // this customer bought this product in delivered order
                'rating' => 5,
                'title' => 'Excellent quality sharbati atta',
                'comment' => 'Rotis stay soft for over 8 hours. Very fast delivery by OdiaMart!',
            ]);

        $reviewRes->assertStatus(201);
        $reviewId = $reviewRes->json('data.id');
        $this->assertTrue($reviewRes->json('data.verified_purchase'));

        // Store reply
        $replyRes = $this->actingAs($this->storeOwner)
            ->postJson("/api/v1/marketing/reviews/{$reviewId}/reply", [
                'store_reply' => 'Thank you for your valuable feedback, Subhashree!',
            ]);

        $replyRes->assertStatus(200);

        // Fetch product reviews
        $listRes = $this->getJson("/api/v1/marketing/reviews/product/{$this->product->id}");
        $listRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'average_rating' => 5.0,
                'total_reviews' => 1,
            ]);
    }

    /**
     * 10. Test Loyalty Program points accrual and redemption.
     */
    public function test_loyalty_points_earning_and_redemption(): void
    {
        /** @var LoyaltyService $loyaltyService */
        $loyaltyService = app(LoyaltyService::class);

        // Order total is ₹340. At 1 point per ₹50 spent => 6 points earned
        $tx = $loyaltyService->awardPointsForOrder($this->order);

        $this->assertNotNull($tx);
        $this->assertEquals(6, $tx->points);
        $this->assertEquals(6, $tx->points_after);

        $account = $loyaltyService->getOrCreateAccount($this->customerUser);
        $this->assertEquals(6, $account->points_balance);
        $this->assertEquals('bronze', $account->tier);

        // Add 600 bonus points to test tier upgrade to silver
        $account->lifetime_points_earned += 600;
        $account->points_balance += 600;
        $account->recalculateTier();
        $account->save();
        $this->assertEquals('silver', $account->tier);

        // Redeem 100 points
        $redeemTx = $loyaltyService->redeemPoints($this->customerUser, 100);
        $this->assertEquals(-100, $redeemTx->points);
        $this->assertEquals(506, $account->fresh()->points_balance);
    }
}
