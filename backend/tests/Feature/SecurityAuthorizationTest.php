<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderSubstitution;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\StoreStaff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SecurityAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    protected User $customerA;
    protected User $customerB;
    protected User $storeAOwner;
    protected User $storeBOwner;
    protected User $superAdmin;
    protected Store $storeA;
    protected Store $storeB;
    protected StoreBranch $branchA;
    protected Order $orderA;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();

        $this->superAdmin = User::where('email', 'admin@odiamart.com')->firstOrFail();
        $this->customerA = User::where('email', 'customer@odiamart.com')->firstOrFail();
        $this->storeAOwner = User::where('email', 'owner.utkal@odiamart.com')->firstOrFail();

        $this->customerB = User::create([
            'name' => 'Second Customer',
            'email' => 'customer2@odiamart.com',
            'phone' => '+919437099001',
            'password' => Hash::make('Password@123'),
            'role' => 'customer',
            'is_active' => true,
        ]);

        $this->storeA = Store::where('slug', 'utkal-fresh-mart')->firstOrFail();
        $this->branchA = StoreBranch::where('store_id', $this->storeA->id)->firstOrFail();

        $this->storeB = Store::create([
            'name' => 'Rival Mart Cuttack',
            'slug' => 'rival-mart-cuttack',
            'owner_name' => 'Rival Owner',
            'contact_phone' => '+916712000111',
            'contact_email' => 'rival@odiamart.com',
            'address' => 'Link Road, Cuttack',
            'town' => 'Cuttack',
            'district' => 'Cuttack',
            'state' => 'Odisha',
            'pincode' => '753012',
            'pan_number' => 'ABCDE9999K',
            'fssai_license_number' => '12024999111222',
            'verification_status' => 'approved',
            'is_active' => true,
        ]);

        $this->storeBOwner = User::create([
            'name' => 'Rival Owner',
            'email' => 'rival.owner@odiamart.com',
            'phone' => '+919437099002',
            'password' => Hash::make('Password@123'),
            'role' => 'store_owner',
            'is_active' => true,
        ]);

        StoreStaff::create([
            'store_id' => $this->storeB->id,
            'user_id' => $this->storeBOwner->id,
            'store_role' => 'owner',
            'is_active' => true,
        ]);

        $this->orderA = Order::create([
            'customer_id' => $this->customerA->id,
            'store_id' => $this->storeA->id,
            'branch_id' => $this->branchA->id,
            'customer_name' => $this->customerA->name,
            'customer_phone' => $this->customerA->phone,
            'delivery_address_snapshot' => ['address_line1' => 'Saheed Nagar'],
            'delivery_pincode' => '751007',
            'status' => 'confirmed',
            'order_lifecycle_status' => 'confirmed',
            'subtotal' => 150.00,
            'total_amount' => 170.00,
        ]);
    }

    public function test_customer_cannot_access_other_customers_orders_or_transition_lifecycle(): void
    {
        // Customer B cannot view Customer A's order or status history
        $this->actingAs($this->customerB)
            ->getJson("/api/v1/orders/{$this->orderA->order_number}")
            ->assertStatus(403);

        $this->actingAs($this->customerB)
            ->getJson("/api/v1/orders/{$this->orderA->order_number}/status-history")
            ->assertStatus(403);

        // Customer A cannot self-approve, self-pack, or self-deliver their own order
        foreach (['accepted', 'picking', 'packed', 'delivered'] as $forbiddenStatus) {
            $this->actingAs($this->customerA)
                ->postJson("/api/v1/orders/{$this->orderA->order_number}/transition", [
                    'status' => $forbiddenStatus,
                ])
                ->assertStatus(403);
        }

        // Customer A cannot issue refunds or propose substitutions
        $this->actingAs($this->customerA)
            ->postJson("/api/v1/orders/{$this->orderA->order_number}/refunds", [
                'amount' => 50,
                'reason' => 'Self refund attempt',
            ])
            ->assertStatus(403);

        $this->actingAs($this->customerA)
            ->postJson("/api/v1/orders/{$this->orderA->order_number}/substitutions", [
                'original_order_item_id' => 1,
                'substitute_store_product_id' => 1,
            ])
            ->assertStatus(403);

        // Customer A CAN view their own order
        $this->actingAs($this->customerA)
            ->getJson("/api/v1/orders/{$this->orderA->order_number}")
            ->assertStatus(200);
    }

    public function test_cross_store_isolation_prevents_rival_store_accessing_orders_or_dispatch(): void
    {
        $this->actingAs($this->storeBOwner)
            ->getJson("/api/v1/orders/{$this->orderA->order_number}")
            ->assertStatus(403);

        $this->actingAs($this->storeBOwner)
            ->postJson("/api/v1/orders/{$this->orderA->order_number}/transition", [
                'status' => 'accepted',
            ])
            ->assertStatus(403);

        $this->actingAs($this->storeBOwner)
            ->postJson("/api/v1/dispatch/auto-assign/{$this->orderA->order_number}")
            ->assertStatus(403);

        // Store A owner cannot mark an order as delivered (only rider / admin)
        $this->actingAs($this->storeAOwner)
            ->postJson("/api/v1/orders/{$this->orderA->order_number}/transition", [
                'status' => 'delivered',
            ])
            ->assertStatus(403);

        // Store A owner CAN view and accept Store A's order via /store/orders and /orders/transition
        $this->actingAs($this->storeAOwner)
            ->getJson('/api/v1/store/orders')
            ->assertStatus(200)
            ->assertJsonFragment(['order_number' => $this->orderA->order_number]);

        // Store B owner sees 0 orders in /store/orders (isolated to Store B)
        $resB = $this->actingAs($this->storeBOwner)
            ->getJson('/api/v1/store/orders')
            ->assertStatus(200);
        $this->assertCount(0, $resB->json('data.data'));
    }

    public function test_customers_are_blocked_from_admin_finance_dispatch_marketing_and_analytics(): void
    {
        $this->actingAs($this->customerA)->getJson('/api/v1/dispatch/monitor')->assertStatus(403);
        $this->actingAs($this->customerA)->postJson("/api/v1/dispatch/auto-assign/{$this->orderA->order_number}")->assertStatus(403);
        $this->actingAs($this->customerA)->getJson('/api/v1/finance/dashboard')->assertStatus(403);
        $this->actingAs($this->customerA)->postJson('/api/v1/finance/settlements/generate', [])->assertStatus(403);
        $this->actingAs($this->customerA)->getJson('/api/v1/analytics/admin/overview')->assertStatus(403);
        $this->actingAs($this->customerA)->getJson("/api/v1/analytics/store/{$this->storeA->id}")->assertStatus(403);
        $this->actingAs($this->customerA)->postJson('/api/v1/marketing/banners', [])->assertStatus(403);
        $this->actingAs($this->customerA)->postJson('/api/v1/marketing/coupons', [])->assertStatus(403);
        $this->actingAs($this->customerA)->postJson('/api/v1/notifications/dispatch-test', [])->assertStatus(403);
        $this->actingAs($this->customerA)->getJson('/api/v1/store/orders')->assertStatus(403);

        // Super admin CAN access admin analytics & finance dashboard
        $this->actingAs($this->superAdmin)->getJson('/api/v1/analytics/admin/overview')->assertStatus(200);
        $this->actingAs($this->superAdmin)->getJson('/api/v1/finance/dashboard')->assertStatus(200);
    }
}
