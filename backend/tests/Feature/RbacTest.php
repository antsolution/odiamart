<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Supermarket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RbacTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_customer_must_not_access_admin_apis(): void
    {
        $customer = User::where('email', 'customer@odiamart.com')->first();

        $response = $this->actingAs($customer)->getJson('/api/v1/admin/supermarkets');

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
            ]);
    }

    public function test_cashier_must_not_manage_platform_commissions(): void
    {
        $cashier = User::where('email', 'cashier.utkal@odiamart.com')->first();
        $supermarket = Supermarket::where('slug', 'utkal-fresh-mart')->first();

        $response = $this->actingAs($cashier)->patchJson("/api/v1/admin/commissions/{$supermarket->uuid}", [
            'commission_rate' => 12.0,
        ]);

        $response->assertStatus(403);
    }

    public function test_finance_admin_can_manage_platform_commissions(): void
    {
        $financeAdmin = User::where('email', 'finance@odiamart.com')->first();
        $supermarket = Supermarket::where('slug', 'utkal-fresh-mart')->first();

        $response = $this->actingAs($financeAdmin)->patchJson("/api/v1/admin/commissions/{$supermarket->uuid}", [
            'commission_rate' => 9.50,
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.commission_rate', '9.50');
    }

    public function test_operations_admin_can_verify_supermarket(): void
    {
        $opsAdmin = User::where('email', 'ops@odiamart.com')->first();
        $kalinga = Supermarket::where('slug', 'kalinga-mega-bazaar')->first();

        $response = $this->actingAs($opsAdmin)->postJson("/api/v1/admin/supermarkets/{$kalinga->uuid}/verify", [
            'status' => 'verified',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.verification_status', 'verified');
    }

    public function test_support_agent_cannot_verify_supermarket_without_permission(): void
    {
        $supportAgent = User::where('email', 'support@odiamart.com')->first();
        $kalinga = Supermarket::where('slug', 'kalinga-mega-bazaar')->first();

        $response = $this->actingAs($supportAgent)->postJson("/api/v1/admin/supermarkets/{$kalinga->uuid}/verify", [
            'status' => 'verified',
        ]);

        $response->assertStatus(403)
            ->assertJsonPath('message', 'Forbidden: You do not possess the required permission: [supermarkets.verify].');
    }

    public function test_store_user_must_not_access_another_stores_resources(): void
    {
        $utkalOwner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $kalinga = Supermarket::where('slug', 'kalinga-mega-bazaar')->first();

        $response = $this->actingAs($utkalOwner)
            ->withHeader('X-Store-Id', $kalinga->uuid)
            ->getJson('/api/v1/store/profile');

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => 'Forbidden: You cannot access data for a different supermarket.'
            ]);
    }

    public function test_store_owner_can_access_own_store_resources(): void
    {
        $utkalOwner = User::where('email', 'owner.utkal@odiamart.com')->first();

        $response = $this->actingAs($utkalOwner)->getJson('/api/v1/store/profile');

        $response->assertStatus(200)
            ->assertJsonPath('data.supermarket.name', 'Utkal Fresh Mart');
    }
}
