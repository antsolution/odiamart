<?php

namespace Tests\Feature;

use App\Models\Supermarket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SupermarketIsolationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_customer_only_sees_verified_active_supermarkets(): void
    {
        $response = $this->getJson('/api/v1/public/stores');

        $response->assertStatus(200);

        $data = $response->json('data');
        $this->assertNotEmpty($data);

        // Utkal Fresh Mart is verified and should be in the list
        $storeNames = collect($data)->pluck('name')->toArray();
        $this->assertContains('Utkal Fresh Mart', $storeNames);

        // Kalinga Mega Bazaar is pending verification and MUST NOT be in the customer store list
        $this->assertNotContains('Kalinga Mega Bazaar', $storeNames);
    }

    public function test_super_admin_can_verify_pending_supermarket(): void
    {
        $admin = User::where('role', 'super_admin')->first();
        $kalinga = Supermarket::where('slug', 'kalinga-mega-bazaar')->first();

        $this->assertEquals('pending_verification', $kalinga->verification_status);

        $response = $this->actingAs($admin)
            ->postJson("/api/v1/admin/supermarkets/{$kalinga->uuid}/verify", [
                'status' => 'verified',
                'commission_rate' => 8.50,
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.verification_status', 'verified');

        $this->assertDatabaseHas('supermarkets', [
            'id' => $kalinga->id,
            'verification_status' => 'verified',
            'commission_rate' => 8.50,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'supermarket.verification.verified',
            'auditable_id' => $kalinga->id,
        ]);
    }

    public function test_store_owner_cannot_access_another_supermarkets_data(): void
    {
        $utkalOwner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $kalinga = Supermarket::where('slug', 'kalinga-mega-bazaar')->first();

        // Attempting to access dashboard with Kalinga's store id in header
        $response = $this->actingAs($utkalOwner)
            ->withHeader('X-Store-Id', $kalinga->uuid)
            ->getJson('/api/v1/store/profile');

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => 'Forbidden: You cannot access data for a different supermarket.'
            ]);
    }

    public function test_store_owner_can_access_own_supermarket_profile(): void
    {
        $utkalOwner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $utkal = Supermarket::where('slug', 'utkal-fresh-mart')->first();

        $response = $this->actingAs($utkalOwner)
            ->withHeader('X-Store-Id', $utkal->uuid)
            ->getJson('/api/v1/store/profile');

        $response->assertStatus(200)
            ->assertJsonPath('data.supermarket.name', 'Utkal Fresh Mart')
            ->assertJsonPath('data.store_role', 'owner');
    }
}
