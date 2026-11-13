<?php

namespace Tests\Feature;

use App\Models\DeliveryAssignment;
use App\Models\DeliveryPartner;
use App\Models\DeliveryPricing;
use App\Models\DeliveryProof;
use App\Models\Order;
use App\Models\OrderAddress;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\User;
use App\Services\Delivery\DispatchService;
use App\Services\Delivery\EtaEstimationService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DeliveryManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $riderUser;
    protected User $customerUser;
    protected User $adminUser;
    protected Store $store;
    protected StoreBranch $branch;
    protected Order $order;
    protected DeliveryPricing $pricing;

    protected function setUp(): void
    {
        parent::setUp();

        $this->riderUser = User::factory()->create([
            'name' => 'Bikash Mohanty',
            'email' => 'rider.bikash@odiamart.com',
            'phone' => '9861012345',
            'role' => 'delivery_partner',
        ]);

        $this->customerUser = User::factory()->create([
            'name' => 'Subhashree Dash',
            'email' => 'subhashree@odiamart.com',
            'phone' => '9437012345',
            'role' => 'customer',
        ]);

        $this->adminUser = User::factory()->create([
            'name' => 'Platform Admin',
            'email' => 'admin@odiamart.com',
            'phone' => '9999999999',
            'role' => 'super_admin',
        ]);

        $this->store = Store::create([
            'name' => 'Utkal Fresh Mart',
            'slug' => 'utkal-fresh-mart',
            'owner_name' => 'Pradeep Kumar',
            'contact_phone' => '9861000000',
            'contact_email' => 'pradeep@utkalfresh.com',
            'address' => 'Plot 142, Saheed Nagar',
            'town' => 'Bhubaneswar',
            'district' => 'Khordha',
            'state' => 'Odisha',
            'pincode' => '751007',
            'pan_number' => 'ABCDE1234F',
            'fssai_license_number' => '12024999000123',
            'fssai_expiry_date' => Carbon::now()->addYear(),
            'bank_account_name' => 'Utkal Fresh Mart',
            'bank_account_number' => '123456789012',
            'bank_ifsc' => 'SBIN0001234',
            'verification_status' => 'approved',
            'commission_rate' => 8.50,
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

        $this->pricing = DeliveryPricing::create([
            'city' => 'Bhubaneswar',
            'base_fare' => 30.00,
            'base_distance_km' => 2.00,
            'per_km_rate' => 10.00,
            'surge_multiplier' => 1.00,
            'min_payout_guarantee' => 30.00,
            'is_active' => true,
        ]);

        $this->order = Order::create([
            'order_number' => 'OM-ORD-20261113-9001',
            'customer_id' => $this->customerUser->id,
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'customer_name' => 'Subhashree Dash',
            'customer_phone' => '9437012345',
            'delivery_pincode' => '751007',
            'delivery_address_snapshot' => [
                'recipient_name' => 'Subhashree Dash',
                'phone_number' => '9437012345',
                'address_line1' => 'Plot 55, Saheed Nagar',
                'city' => 'Bhubaneswar',
                'pincode' => '751007',
            ],
            'status' => 'packed',
            'order_lifecycle_status' => 'packed',
            'payment_method' => 'cod',
            'payment_status' => 'pending',
            'subtotal' => 450.00,
            'delivery_fee' => 29.00,
            'packaging_fee' => 15.00,
            'tax_amount' => 22.50,
            'discount_amount' => 0.00,
            'total_amount' => 516.50,
            'delivery_otp' => '4829',
            'placed_at' => Carbon::now(),
            'confirmed_at' => Carbon::now(),
            'packed_at' => Carbon::now(),
        ]);

        OrderAddress::create([
            'order_id' => $this->order->id,
            'recipient_name' => 'Subhashree Dash',
            'recipient_phone' => '9437012345',
            'address_line1' => 'Plot 55, Saheed Nagar',
            'city' => 'Bhubaneswar',
            'state' => 'Odisha',
            'pincode' => '751007',
            'latitude' => 20.2990000,
            'longitude' => 85.8320000,
        ]);
    }

    public function test_rider_registration_and_profile(): void
    {
        $newUser = User::factory()->create(['role' => 'delivery_partner']);

        $res = $this->actingAs($newUser, 'sanctum')->postJson('/api/v1/delivery/register', [
            'vehicle_type' => 'bike',
            'vehicle_number' => 'OD-02-BM-1234',
            'driving_licence_number' => 'DL-OD-2021-998877',
            'bank_account_name' => 'Bikash Mohanty',
            'bank_account_number' => '123456789012',
            'bank_ifsc' => 'SBIN0001234',
        ]);

        $res->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.vehicle_type', 'bike');

        $this->assertDatabaseHas('delivery_partners', [
            'user_id' => $newUser->id,
            'vehicle_number' => 'OD-02-BM-1234',
        ]);
    }

    public function test_rider_document_upload(): void
    {
        $res = $this->actingAs($this->riderUser, 'sanctum')->postJson('/api/v1/delivery/documents', [
            'document_type' => 'driving_licence',
            'document_number' => 'DL-OD-2022-7788',
            'document_url' => 'https://storage.odiamart.com/docs/dl-sample.jpg',
        ]);

        $res->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.document_type', 'driving_licence');

        $this->assertDatabaseHas('rider_documents', [
            'document_type' => 'driving_licence',
            'document_number' => 'DL-OD-2022-7788',
        ]);
    }

    public function test_rider_availability_toggle_and_location(): void
    {
        $res = $this->actingAs($this->riderUser, 'sanctum')->postJson('/api/v1/delivery/availability', [
            'is_online' => true,
            'latitude' => 20.2950,
            'longitude' => 85.8240,
            'battery_percentage' => 88,
        ]);

        $res->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.is_online', true);

        $locRes = $this->actingAs($this->riderUser, 'sanctum')->postJson('/api/v1/delivery/location', [
            'latitude' => 20.2965,
            'longitude' => 85.8250,
            'speed_mps' => 6.5,
            'heading_deg' => 90.0,
            'accuracy_meters' => 4.2,
            'order_id' => $this->order->id,
        ]);

        $locRes->assertStatus(200)
            ->assertJsonPath('success', true);
    }

    public function test_dispatch_candidate_ranking_by_distance(): void
    {
        // Rider 1: Close to Saheed Nagar (approx 0.5 km)
        $rider1 = DeliveryPartner::create([
            'user_id' => $this->riderUser->id,
            'rider_code' => 'ODIA-RDR-0001',
            'phone' => '9861012345',
            'vehicle_type' => 'bike',
            'verification_status' => 'verified',
            'is_online' => true,
            'active_status' => 'active',
            'current_latitude' => 20.2970,
            'current_longitude' => 85.8250,
            'rating' => 4.8,
        ]);

        // Rider 2: Further away in Patia (approx 8 km)
        $user2 = User::factory()->create(['role' => 'delivery_partner']);
        $rider2 = DeliveryPartner::create([
            'user_id' => $user2->id,
            'rider_code' => 'ODIA-RDR-0002',
            'phone' => '9861099999',
            'vehicle_type' => 'bike',
            'verification_status' => 'verified',
            'is_online' => true,
            'active_status' => 'active',
            'current_latitude' => 20.3550,
            'current_longitude' => 85.8180,
            'rating' => 4.9,
        ]);

        $dispatch = new DispatchService();
        $candidates = $dispatch->findCandidates($this->order);

        $this->assertCount(2, $candidates);
        // First candidate must be rider 1 (closer)
        $this->assertEquals($rider1->id, $candidates->first()['rider']->id);
        $this->assertLessThan($candidates->last()['distance_to_store_km'], $candidates->first()['distance_to_store_km']);
    }

    public function test_manual_rider_assignment_and_acceptance(): void
    {
        $rider = DeliveryPartner::create([
            'user_id' => $this->riderUser->id,
            'rider_code' => 'ODIA-RDR-0001',
            'phone' => '9861012345',
            'vehicle_type' => 'bike',
            'verification_status' => 'verified',
            'is_online' => true,
            'active_status' => 'active',
            'current_latitude' => 20.2970,
            'current_longitude' => 85.8250,
        ]);

        $res = $this->actingAs($this->adminUser, 'sanctum')->postJson('/api/v1/dispatch/assign-manual', [
            'order_number' => $this->order->order_number,
            'delivery_partner_id' => $rider->id,
            'timeout_seconds' => 90,
        ]);

        $res->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'offered');

        $assignmentId = $res->json('data.id');

        // Rider accepts assignment
        $acceptRes = $this->actingAs($this->riderUser, 'sanctum')->postJson("/api/v1/delivery/assignments/{$assignmentId}/accept");

        $acceptRes->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->order->refresh();
        $this->assertEquals($rider->id, $this->order->rider_id);
        $this->assertEquals('rider_assigned', $this->order->order_lifecycle_status);
    }

    public function test_rider_reject_assignment_triggers_auto_reassignment(): void
    {
        $rider1 = DeliveryPartner::create([
            'user_id' => $this->riderUser->id,
            'rider_code' => 'ODIA-RDR-0001',
            'vehicle_type' => 'bike',
            'verification_status' => 'verified',
            'is_online' => true,
            'active_status' => 'active',
            'current_latitude' => 20.2970,
            'current_longitude' => 85.8250,
        ]);

        $user2 = User::factory()->create(['role' => 'delivery_partner']);
        $rider2 = DeliveryPartner::create([
            'user_id' => $user2->id,
            'rider_code' => 'ODIA-RDR-0002',
            'vehicle_type' => 'bike',
            'verification_status' => 'verified',
            'is_online' => true,
            'active_status' => 'active',
            'current_latitude' => 20.2980,
            'current_longitude' => 85.8260,
        ]);

        $dispatch = new DispatchService();
        $assignment1 = $dispatch->assignManually($this->order, $rider1->id);

        $this->assertEquals('offered', $assignment1->status);

        // Rider 1 rejects assignment
        $dispatch->rejectAssignment($assignment1, $rider1, 'Vehicle flat tire');

        $assignment1->refresh();
        $this->assertEquals('rejected', $assignment1->status);

        // System should have automatically offered the order to rider 2
        $assignment2 = DeliveryAssignment::where('order_id', $this->order->id)
            ->where('delivery_partner_id', $rider2->id)
            ->where('status', 'offered')
            ->first();

        $this->assertNotNull($assignment2);
        $this->assertEquals($rider2->id, $assignment2->delivery_partner_id);
    }

    public function test_order_pickup_and_delivery_otp_flow(): void
    {
        $rider = DeliveryPartner::create([
            'user_id' => $this->riderUser->id,
            'rider_code' => 'ODIA-RDR-0001',
            'vehicle_type' => 'bike',
            'verification_status' => 'verified',
            'is_online' => true,
            'active_status' => 'active',
            'current_latitude' => 20.2970,
            'current_longitude' => 85.8250,
        ]);

        $dispatch = new DispatchService();
        $assignment = $dispatch->assignManually($this->order, $rider->id);
        $dispatch->acceptAssignment($assignment, $rider);

        // 1. Confirm Pickup
        $pickupRes = $this->actingAs($this->riderUser, 'sanctum')->postJson("/api/v1/delivery/orders/{$this->order->order_number}/pickup");

        $pickupRes->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->order->refresh();
        $this->assertEquals('out_for_delivery', $this->order->order_lifecycle_status);
        $this->assertNotNull($this->order->picked_up_at);

        // 2. Attempt Delivery with Invalid OTP (Should Fail)
        $badOtpRes = $this->actingAs($this->riderUser, 'sanctum')->postJson("/api/v1/delivery/orders/{$this->order->order_number}/verify-otp", [
            'otp' => '0000',
        ]);

        $badOtpRes->assertStatus(422)
            ->assertJsonPath('success', false);

        // 3. Complete Delivery with Correct OTP ('4829')
        $goodOtpRes = $this->actingAs($this->riderUser, 'sanctum')->postJson("/api/v1/delivery/orders/{$this->order->order_number}/verify-otp", [
            'otp' => '4829',
            'notes' => 'Handed over to customer at door.',
        ]);

        $goodOtpRes->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'delivered');

        $this->order->refresh();
        $this->assertEquals('delivered', $this->order->order_lifecycle_status);

        $this->assertDatabaseHas('delivery_proofs', [
            'order_id' => $this->order->id,
            'delivery_partner_id' => $rider->id,
            'proof_type' => 'otp',
            'otp_code' => '4829',
        ]);

        $rider->refresh();
        $this->assertEquals(1, $rider->total_deliveries_completed);
        $this->assertGreaterThan(0, $rider->total_earnings);
    }

    public function test_eta_estimation_engine(): void
    {
        $etaService = new EtaEstimationService();

        // Short distance (approx 1.5 km), small cart
        $short = $etaService->estimate(20.2961, 85.8245, 20.3020, 85.8300, 3, 0, 3);
        $this->assertGreaterThanOrEqual(15, $short['min_minutes']);
        $this->assertLessThanOrEqual(35, $short['max_minutes']);

        // Long distance (8.5 km), large cart (20 items), busy store (10 active orders)
        $heavy = $etaService->estimate(20.2961, 85.8245, 20.3700, 85.8100, 20, 10, 0, 5);
        $this->assertGreaterThan(35, $heavy['estimated_minutes']);
        $this->assertFalse($heavy['can_support_20_minutes'], 'Cannot falsely guarantee 20 mins for heavy/far order');
    }

    public function test_active_task_detail_with_navigation_urls(): void
    {
        $rider = DeliveryPartner::create([
            'user_id' => $this->riderUser->id,
            'rider_code' => 'ODIA-RDR-0001',
            'vehicle_type' => 'bike',
            'verification_status' => 'verified',
            'is_online' => true,
            'active_status' => 'active',
            'current_latitude' => 20.2970,
            'current_longitude' => 85.8250,
        ]);

        $dispatch = new DispatchService();
        $assignment = $dispatch->assignManually($this->order, $rider->id);
        $dispatch->acceptAssignment($assignment, $rider);

        $res = $this->actingAs($this->riderUser, 'sanctum')->getJson('/api/v1/delivery/assignments/active');

        $res->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.pickup_info.store_name', 'Utkal Fresh Mart')
            ->assertJsonPath('data.drop_info.recipient_name', 'Subhashree Dash');

        $this->assertStringContainsString('google.com/maps', $res->json('data.pickup_info.navigation_url'));
        $this->assertStringContainsString('google.com/maps', $res->json('data.drop_info.navigation_url'));
    }

    public function test_earnings_and_dispatch_monitor(): void
    {
        $rider = DeliveryPartner::create([
            'user_id' => $this->riderUser->id,
            'rider_code' => 'ODIA-RDR-0001',
            'vehicle_type' => 'bike',
            'verification_status' => 'verified',
            'is_online' => true,
            'active_status' => 'active',
            'total_earnings' => 125.00,
            'total_deliveries_completed' => 3,
        ]);

        $earningsRes = $this->actingAs($this->riderUser, 'sanctum')->getJson('/api/v1/delivery/earnings');

        $earningsRes->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.total_earnings', 125)
            ->assertJsonPath('data.total_trips', 3);

        $monitorRes = $this->actingAs($this->adminUser, 'sanctum')->getJson('/api/v1/dispatch/monitor');

        $monitorRes->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'data' => [
                    'active_deliveries',
                    'online_riders',
                    'pending_dispatch',
                    'stats',
                ],
            ]);
    }
}
