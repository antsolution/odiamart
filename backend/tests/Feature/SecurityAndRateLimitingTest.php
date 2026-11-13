<?php

namespace Tests\Feature;

use App\Models\Store;
use App\Models\Supermarket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class SecurityAndRateLimitingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();

        // Clear rate limiter cache before each test
        RateLimiter::clear('otp');
        RateLimiter::clear('login');
        RateLimiter::clear('checkout');
    }

    /**
     * Test OWASP security headers are present in all API responses.
     */
    public function test_api_responses_contain_security_headers(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertStatus(200);
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'SAMEORIGIN');
        $response->assertHeader('X-XSS-Protection', '1; mode=block');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->assertHeader('Permissions-Policy', 'camera=(), microphone=(), payment=()');
    }

    /**
     * Test OTP rate limiting throttles after 5 rapid requests to prevent SMS bombing.
     */
    public function test_otp_rate_limiter_throttles_excessive_requests(): void
    {
        $payload = ['phone_number' => '+919876543210'];

        for ($i = 0; $i < 5; $i++) {
            $res = $this->postJson('/api/v1/auth/otp/request', $payload);
            $this->assertNotEquals(429, $res->status(), "Request {$i} should not be throttled yet");
        }

        // 6th request must trigger HTTP 429
        $response = $this->postJson('/api/v1/auth/otp/request', $payload);
        $response->assertStatus(429);
        $response->assertJson([
            'success' => false,
            'message' => 'Too many OTP requests. Please wait a minute before retrying.',
        ]);
    }

    /**
     * Test login rate limiter throttles after 5 failed attempts.
     */
    public function test_login_rate_limiter_throttles_excessive_attempts(): void
    {
        $payload = [
            'email' => 'hacker@example.com',
            'password' => 'wrong-password',
        ];

        for ($i = 0; $i < 5; $i++) {
            $res = $this->postJson('/api/v1/auth/login', $payload);
            $this->assertNotEquals(429, $res->status());
        }

        // 6th attempt should be throttled
        $response = $this->postJson('/api/v1/auth/login', $payload);
        $response->assertStatus(429);
        $response->assertJson([
            'success' => false,
            'message' => 'Too many login attempts. Please try again after 60 seconds.',
        ]);
    }

    /**
     * Test SQL injection attempt in authentication input is safely parameterized and rejected.
     */
    public function test_sql_injection_payload_is_neutralized_and_rejected(): void
    {
        $sqliPayloads = [
            "' OR '1'='1",
            "admin' --",
            "1; DROP TABLE users; --",
        ];

        foreach ($sqliPayloads as $sqli) {
            $response = $this->postJson('/api/v1/auth/login', [
                'email' => $sqli,
                'password' => "' OR '1'='1",
            ]);

            // Must fail authentication cleanly (422 validation or 401 unauthenticated), never 500 SQL syntax error
            $this->assertTrue(in_array($response->status(), [401, 422]));
        }
    }

    /**
     * Test multi-store isolation: staff from Store A cannot access Store B's resources.
     */
    public function test_store_staff_cannot_access_other_store_resources(): void
    {
        // Utkal Fresh Mart owner is seeded
        $utkalOwner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $this->assertNotNull($utkalOwner);

        // Kalinga Mega Bazaar is supermarket 2
        $kalinga = Supermarket::where('slug', 'kalinga-mega-bazaar')->first();
        $this->assertNotNull($kalinga);

        // Act as Utkal store owner trying to access Kalinga store context via X-Store-Id header
        $response = $this->actingAs($utkalOwner)
            ->withHeaders(['X-Store-Id' => (string) $kalinga->id])
            ->getJson('/api/v1/store/branches');

        // Middleware must block with 403 Forbidden
        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'Forbidden: You cannot access data for a different supermarket.',
        ]);
    }

    /**
     * Test file upload validation rejects forbidden script extensions (.php, .sh, .exe).
     */
    public function test_file_upload_rejects_unauthorized_mime_and_extension(): void
    {
        $utkalOwner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $this->assertNotNull($utkalOwner);

        // Create matching Store record for utkal-fresh-mart
        $store = Store::firstOrCreate(
            ['slug' => 'utkal-fresh-mart'],
            [
                'name' => 'Utkal Fresh Mart',
                'business_name' => 'Utkal Fresh Mart',
                'owner_name' => 'Pradeep Pattanaik',
                'contact_phone' => '9437012345',
                'contact_email' => 'owner.utkal@odiamart.com',
                'address' => 'Saheed Nagar, Bhubaneswar',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751007',
                'pan_number' => 'AAACU1234D',
                'fssai_license_number' => '12024999000001',
                'verification_status' => 'approved',
            ]
        );

        $maliciousFile = UploadedFile::fake()->create('exploit.php', 100, 'application/x-php');

        $response = $this->actingAs($utkalOwner)
            ->postJson('/api/v1/store/documents', [
                'document_type' => 'pan_card',
                'file' => $maliciousFile,
            ]);

        // Must reject with 422 Unprocessable Entity
        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['file']);
    }
}
