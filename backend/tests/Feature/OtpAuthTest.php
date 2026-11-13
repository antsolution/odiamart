<?php

namespace Tests\Feature;

use App\Models\OtpVerification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OtpAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_user_can_request_otp_and_otp_is_hashed_in_database(): void
    {
        $response = $this->postJson('/api/v1/auth/otp/request', [
            'phone' => '+919437012345',
            'purpose' => 'login',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'OTP dispatched successfully.',
            ]);

        $record = OtpVerification::where('phone', '+919437012345')->first();
        $this->assertNotNull($record);
        $this->assertNotEquals('123456', $record->otp_hash); // Hashed, never plain text
        $this->assertTrue(Hash::check($response->json('data.dev_otp'), $record->otp_hash));
    }

    public function test_otp_verification_fails_with_invalid_otp_and_enforces_attempt_limits(): void
    {
        // 1. Request OTP
        $req = $this->postJson('/api/v1/auth/otp/request', [
            'phone' => '+919437099999',
            'purpose' => 'login',
        ]);
        $req->assertStatus(200);

        // 2. Submit wrong OTP 3 times
        for ($i = 0; $i < 3; $i++) {
            $verifyResponse = $this->postJson('/api/v1/auth/otp/verify', [
                'phone' => '+919437099999',
                'otp' => '000000',
                'purpose' => 'login',
            ]);
            $verifyResponse->assertStatus(422);
        }

        // 4th attempt should be blocked due to maximum attempts exceeded
        $fourthResponse = $this->postJson('/api/v1/auth/otp/verify', [
            'phone' => '+919437099999',
            'otp' => '000000',
            'purpose' => 'login',
        ]);
        $fourthResponse->assertStatus(422)
            ->assertJsonValidationErrors(['otp']);
    }

    public function test_otp_verification_authenticates_user_with_token(): void
    {
        $req = $this->postJson('/api/v1/auth/otp/request', [
            'phone' => '+918249001122',
            'purpose' => 'login',
        ]);
        $devOtp = $req->json('data.dev_otp');

        $verify = $this->postJson('/api/v1/auth/otp/verify', [
            'phone' => '+918249001122',
            'otp' => $devOtp,
            'purpose' => 'login',
        ]);

        $verify->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'token',
                    'user' => ['id', 'uuid', 'name', 'phone', 'role'],
                    'roles',
                    'permissions',
                ]
            ]);
    }

    public function test_authenticated_user_can_manage_addresses(): void
    {
        $user = User::where('email', 'customer@odiamart.com')->first();
        $token = $user->createToken('test')->plainTextToken;

        // List
        $listResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/v1/auth/addresses');
        $listResponse->assertStatus(200);
        $this->assertGreaterThanOrEqual(1, count($listResponse->json('data')));

        // Create new address
        $createResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/v1/auth/addresses', [
                'recipient_name' => 'Subhashree Mohapatra',
                'recipient_phone' => '+918249001122',
                'address_line1' => 'Plot 88, Chandrasekharpur, Bhubaneswar',
                'pincode' => '751016',
                'type' => 'other',
                'is_default' => false,
            ]);

        $createResponse->assertStatus(201)
            ->assertJsonPath('data.pincode', '751016');

        $addressId = $createResponse->json('data.uuid');

        // Delete address
        $delResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->deleteJson("/api/v1/auth/addresses/{$addressId}");
        $delResponse->assertStatus(200);
    }

    public function test_authenticated_staff_can_update_password(): void
    {
        $admin = User::where('email', 'admin@odiamart.com')->first();
        $token = $admin->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->putJson('/api/v1/auth/password', [
                'current_password' => 'Password@123',
                'password' => 'NewStrongPassword@2026',
                'password_confirmation' => 'NewStrongPassword@2026',
            ]);

        $response->assertStatus(200);
        $this->assertTrue(Hash::check('NewStrongPassword@2026', $admin->fresh()->password));
    }
}
