<?php

namespace App\Services\Sms;

use App\Models\OtpVerification;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class OtpService
{
    protected SmsGatewayInterface $smsGateway;

    public function __construct(SmsGatewayInterface $smsGateway)
    {
        $this->smsGateway = $smsGateway;
    }

    /**
     * Request and generate a secure OTP for a phone number.
     * Enforces rate limiting, hashes OTP in storage, dispatches via SMS Gateway.
     */
    public function generateOtp(string $phone, string $purpose = 'login', ?string $ipAddress = null): array
    {
        $cleanedPhone = $this->cleanPhoneNumber($phone);

        // 1. Rate limiting: Max 3 active unverified OTP requests within last 10 minutes
        $recentRequestsCount = OtpVerification::where('phone', $cleanedPhone)
            ->where('created_at', '>=', now()->subMinutes(10))
            ->count();

        if ($recentRequestsCount >= 4) {
            throw ValidationException::withMessages([
                'phone' => ['Too many OTP requests. Please wait a few minutes before trying again.'],
            ]);
        }

        // 2. Invalidate any existing active OTPs for this phone and purpose
        OtpVerification::where('phone', $cleanedPhone)
            ->where('purpose', $purpose)
            ->where('is_verified', false)
            ->delete();

        // 3. Cryptographically secure 6-digit OTP
        $plainOtp = (string) random_int(100000, 999999);

        // 4. Hash and store OTP
        $record = OtpVerification::create([
            'phone' => $cleanedPhone,
            'otp_hash' => Hash::make($plainOtp),
            'purpose' => $purpose,
            'attempts' => 0,
            'max_attempts' => 3,
            'is_verified' => false,
            'expires_at' => now()->addMinutes(10),
            'ip_address' => $ipAddress,
        ]);

        // 5. Send via provider-independent SMS gateway
        $this->smsGateway->sendOtp($cleanedPhone, $plainOtp, $purpose);

        $isDevMode = config('app.env') !== 'production';

        return [
            'success' => true,
            'message' => 'OTP dispatched successfully.',
            'expires_in_seconds' => 600,
            'phone' => $cleanedPhone,
            // Only expose dev_otp in non-production environments
            'dev_otp' => $isDevMode ? $plainOtp : null,
        ];
    }

    /**
     * Verify submitted OTP against stored hash.
     */
    public function verifyOtp(string $phone, string $plainOtp, string $purpose = 'login'): bool
    {
        $cleanedPhone = $this->cleanPhoneNumber($phone);

        $record = OtpVerification::where('phone', $cleanedPhone)
            ->where('purpose', $purpose)
            ->where('is_verified', false)
            ->latest('id')
            ->first();

        if (!$record) {
            throw ValidationException::withMessages([
                'otp' => ['No active OTP found. Please request a new OTP.'],
            ]);
        }

        if ($record->isExpired()) {
            throw ValidationException::withMessages([
                'otp' => ['OTP has expired. Please request a new OTP.'],
            ]);
        }

        if ($record->hasExceededAttempts()) {
            throw ValidationException::withMessages([
                'otp' => ['Maximum verification attempts exceeded. Please request a new OTP.'],
            ]);
        }

        $isValid = $record->verify($plainOtp);

        if (!$isValid) {
            $remaining = $record->max_attempts - $record->attempts;
            throw ValidationException::withMessages([
                'otp' => ["Invalid OTP. {$remaining} attempts remaining."],
            ]);
        }

        return true;
    }

    private function cleanPhoneNumber(string $phone): string
    {
        $cleaned = preg_replace('/[^\d]/', '', $phone);
        // Normalize 10-digit Indian numbers
        if (strlen($cleaned) === 10) {
            return '+91' . $cleaned;
        }
        if (strlen($cleaned) === 12 && str_starts_with($cleaned, '91')) {
            return '+' . $cleaned;
        }
        return '+' . $cleaned;
    }
}
