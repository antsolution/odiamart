<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreDocument;
use App\Models\StoreStaff;
use App\Models\Supermarket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SupermarketManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_supermarket_registration_with_pan_gst_and_fssai(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();

        $response = $this->actingAs($owner)->postJson('/api/v1/store/register', [
            'name' => 'Bhubaneswar Organic Supermarket',
            'owner_name' => 'Satyajit Mohapatra',
            'contact_phone' => '+919437199999',
            'contact_email' => 'organic@odiamart.com',
            'address' => 'Plot 204, Patia Station Road',
            'town' => 'Bhubaneswar',
            'district' => 'Khordha',
            'state' => 'Odisha',
            'pincode' => '751024',
            'pan_number' => 'ABCDE1234F',
            'gst_number' => '21ABCDE1234F1Z5',
            'fssai_license_number' => '12024009000888',
            'fssai_expiry_date' => '2028-10-31',
            'bank_account_name' => 'Bhubaneswar Organic Mart',
            'bank_account_number' => '1029384756',
            'bank_ifsc' => 'SBIN0007890',
            'bank_name' => 'State Bank of India',
            'bank_branch' => 'Patia Branch',
            'initial_branch_name' => 'Patia Hub Branch',
            'latitude' => 20.3540,
            'longitude' => 85.8160,
            'delivery_radius_km' => 7.0,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.verification_status', 'pending')
            ->assertJsonPath('data.pan_number', 'ABCDE1234F')
            ->assertJsonPath('data.gst_number', '21ABCDE1234F1Z5')
            ->assertJsonPath('data.fssai_license_number', '12024009000888');

        $this->assertDatabaseHas('stores', [
            'name' => 'Bhubaneswar Organic Supermarket',
            'verification_status' => 'pending',
            'pincode' => '751024',
        ]);

        $this->assertDatabaseHas('store_branches', [
            'name' => 'Patia Hub Branch',
            'pincode' => '751024',
            'is_accepting_orders' => false, // Cannot accept orders until store is approved
        ]);

        // Default 7 days of store hours created
        $store = Store::where('name', 'Bhubaneswar Organic Supermarket')->first();
        $this->assertCount(7, $store->branches->first()->hours);

        // Audit log created
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'store.registered',
            'auditable_id' => $store->id,
        ]);
    }

    public function test_supermarket_registration_validation_enforces_odisha_pincode_and_fssai(): void
    {
        $response = $this->postJson('/api/v1/store/register', [
            'name' => 'Invalid Mart',
            'owner_name' => 'Unknown',
            'contact_phone' => '123',
            'contact_email' => 'not-an-email',
            'address' => 'Somewhere',
            'town' => 'Bhubaneswar',
            'district' => 'Khordha',
            'pincode' => '999', // Invalid pincode
            'pan_number' => 'INVALIDPAN', // Invalid format
            'fssai_license_number' => '12345', // Must be 14 digits
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['contact_email', 'pincode', 'pan_number', 'fssai_license_number']);
    }

    public function test_admin_can_search_and_filter_stores(): void
    {
        $admin = User::where('role', 'super_admin')->first();

        // 1. Filter by status: pending
        $pendingRes = $this->actingAs($admin)->getJson('/api/v1/admin/stores?status=pending');
        $pendingRes->assertStatus(200)
            ->assertJsonPath('success', true);
        $pendingStores = collect($pendingRes->json('data.data'))->pluck('name')->toArray();
        $this->assertContains('Kalinga Mega Bazaar', $pendingStores);
        $this->assertNotContains('Utkal Fresh Mart', $pendingStores);

        // 2. Search query by town: Cuttack
        $searchRes = $this->actingAs($admin)->getJson('/api/v1/admin/stores?search=Cuttack');
        $searchRes->assertStatus(200);
        $searchStores = collect($searchRes->json('data.data'))->pluck('town')->toArray();
        $this->assertContains('Cuttack', $searchStores);

        // 3. Metrics breakdown is present
        $this->assertArrayHasKey('pending', $searchRes->json('metrics'));
        $this->assertArrayHasKey('approved', $searchRes->json('metrics'));
    }

    public function test_store_verification_lifecycle_review_approve_suspend_reactivate(): void
    {
        $admin = User::where('role', 'super_admin')->first();
        $kalinga = Store::where('slug', 'kalinga-mega-bazaar')->first();

        $this->assertEquals('pending', $kalinga->verification_status);

        // 1. Put Under Review
        $reviewRes = $this->actingAs($admin)->postJson("/api/v1/admin/stores/{$kalinga->uuid}/review");
        $reviewRes->assertStatus(200)
            ->assertJsonPath('data.verification_status', 'under_review');
        $this->assertDatabaseHas('stores', ['id' => $kalinga->id, 'verification_status' => 'under_review']);

        // 2. Approve Store with 8.25% commission
        $approveRes = $this->actingAs($admin)->postJson("/api/v1/admin/stores/{$kalinga->uuid}/approve", [
            'commission_rate' => 8.25,
            'remarks' => 'FSSAI and GSTIN verified against Odisha Commercial Tax portal.'
        ]);
        $approveRes->assertStatus(200)
            ->assertJsonPath('data.verification_status', 'approved')
            ->assertJsonPath('data.commission_rate', '8.25');
        $this->assertDatabaseHas('stores', [
            'id' => $kalinga->id,
            'verification_status' => 'approved',
            'commission_rate' => 8.25,
            'is_active' => true,
        ]);

        // 3. Suspend Store
        $suspendRes = $this->actingAs($admin)->postJson("/api/v1/admin/stores/{$kalinga->uuid}/suspend", [
            'suspended_reason' => 'Multiple unfulfilled grocery orders reported in Badambadi area.'
        ]);
        $suspendRes->assertStatus(200)
            ->assertJsonPath('data.verification_status', 'suspended');
        $this->assertDatabaseHas('stores', [
            'id' => $kalinga->id,
            'verification_status' => 'suspended',
            'is_active' => false,
        ]);

        // 4. Reactivate Store
        $reactivateRes = $this->actingAs($admin)->postJson("/api/v1/admin/stores/{$kalinga->uuid}/reactivate");
        $reactivateRes->assertStatus(200)
            ->assertJsonPath('data.verification_status', 'approved');
        $this->assertDatabaseHas('stores', [
            'id' => $kalinga->id,
            'verification_status' => 'approved',
            'is_active' => true,
        ]);
    }

    public function test_document_upload_and_admin_verification(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $admin = User::where('role', 'super_admin')->first();
        $utkal = Store::where('slug', 'utkal-fresh-mart')->first();

        // 1. Store Owner uploads trade license document
        $uploadRes = $this->actingAs($owner)
            ->withHeader('X-Store-Id', $utkal->uuid)
            ->postJson('/api/v1/store/documents', [
                'document_type' => 'trade_license',
                'document_number' => 'TL-BBSR-2024-9988',
                'file_name' => 'utkal_trade_license_2026.pdf',
                'file_path' => 'documents/stores/trade_lic.pdf',
            ]);

        $uploadRes->assertStatus(201)
            ->assertJsonPath('data.document_type', 'trade_license')
            ->assertJsonPath('data.status', 'pending');

        $docUuid = $uploadRes->json('data.uuid');

        // 2. Admin verifies and approves document
        $verifyRes = $this->actingAs($admin)
            ->postJson("/api/v1/admin/stores/{$utkal->uuid}/documents/{$docUuid}/verify", [
                'status' => 'approved',
            ]);

        $verifyRes->assertStatus(200)
            ->assertJsonPath('data.status', 'approved');

        // 3. Store owner cannot delete approved document
        $deleteRes = $this->actingAs($owner)
            ->withHeader('X-Store-Id', $utkal->uuid)
            ->deleteJson("/api/v1/store/documents/{$docUuid}");

        $deleteRes->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    public function test_store_owner_cannot_access_or_modify_another_supermarkets_branch(): void
    {
        $utkalOwner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $utkal = Store::where('slug', 'utkal-fresh-mart')->first();
        $kalinga = Store::where('slug', 'kalinga-mega-bazaar')->first();
        $kalingaBranch = $kalinga->branches->first();

        // Utkal owner attempts to modify Kalinga branch
        $response = $this->actingAs($utkalOwner)
            ->withHeader('X-Store-Id', $utkal->uuid)
            ->putJson("/api/v1/store/branches/{$kalingaBranch->uuid}", [
                'name' => 'Hacked Branch Name',
            ]);

        $response->assertStatus(403);
    }

    public function test_multi_branch_and_delivery_zone_creation(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $utkal = Store::where('slug', 'utkal-fresh-mart')->first();

        // Add 3rd branch for Utkal Fresh Mart in KIIT / Patia
        $branchRes = $this->actingAs($owner)
            ->withHeader('X-Store-Id', $utkal->uuid)
            ->postJson('/api/v1/store/branches', [
                'name' => 'KIIT Square Express Branch',
                'branch_code' => 'UFM-BBSR-03',
                'contact_phone' => '+916742589019',
                'address_line1' => 'Plot 72, KIIT Road',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'pincode' => '751024',
                'latitude' => 20.3540,
                'longitude' => 85.8160,
                'delivery_radius_km' => 6.5,
                'is_accepting_orders' => true,
            ]);

        $branchRes->assertStatus(201)
            ->assertJsonPath('data.branch_code', 'UFM-BBSR-03');

        $newBranchUuid = $branchRes->json('data.uuid');

        // Configure Delivery Zone with Pincodes
        $zoneRes = $this->actingAs($owner)
            ->withHeader('X-Store-Id', $utkal->uuid)
            ->postJson("/api/v1/store/branches/{$newBranchUuid}/zones", [
                'name' => 'Patia & Infocity Express Zone',
                'max_delivery_distance_km' => 5.0,
                'base_delivery_fee' => 29.00,
                'free_delivery_threshold' => 499.00,
                'estimated_delivery_minutes_min' => 20,
                'estimated_delivery_minutes_max' => 35,
                'pincodes' => ['751024', '751021'],
            ]);

        $zoneRes->assertStatus(201)
            ->assertJsonPath('data.name', 'Patia & Infocity Express Zone');

        $this->assertDatabaseHas('delivery_zones', [
            'name' => 'Patia & Infocity Express Zone',
        ]);
        $this->assertDatabaseHas('delivery_zone_pincodes', [
            'pincode' => '751024',
        ]);
    }

    public function test_store_staff_management_and_rbac(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $utkal = Store::where('slug', 'utkal-fresh-mart')->first();
        $branch = $utkal->branches->first();

        // Add a new order picker
        $staffRes = $this->actingAs($owner)
            ->withHeader('X-Store-Id', $utkal->uuid)
            ->postJson('/api/v1/store/staff', [
                'name' => 'Bijay Nayak',
                'email' => 'bijay.picker@utkalfresh.in',
                'phone' => '+919437887766',
                'store_role' => 'order_picker',
                'branch_id' => $branch->uuid,
            ]);

        $staffRes->assertStatus(201)
            ->assertJsonPath('data.store_role', 'order_picker');

        $staffUuid = $staffRes->json('data.uuid');

        // Verify RBAC role created
        $user = User::where('email', 'bijay.picker@utkalfresh.in')->first();
        $this->assertNotNull($user);
        $this->assertTrue($user->hasRole('order_picker'));

        // Remove staff member
        $deleteRes = $this->actingAs($owner)
            ->withHeader('X-Store-Id', $utkal->uuid)
            ->deleteJson("/api/v1/store/staff/{$staffUuid}");

        $deleteRes->assertStatus(200);
        $this->assertDatabaseMissing('store_staff', ['uuid' => $staffUuid]);
    }

    public function test_customer_discovery_only_shows_approved_supermarkets(): void
    {
        $response = $this->getJson('/api/v1/public/stores');
        $response->assertStatus(200);

        $storeNames = collect($response->json('data'))->pluck('name')->toArray();

        // Approved active store
        $this->assertContains('Utkal Fresh Mart', $storeNames);

        // Pending and Under Review stores MUST NOT appear
        $this->assertNotContains('Kalinga Mega Bazaar', $storeNames);
        $this->assertNotContains('Maa Tarini Supermarket', $storeNames);
    }
}
