<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\Log;

class LogSmsGateway implements SmsGatewayInterface
{
    public function sendOtp(string $phone, string $otp, string $purpose = 'login'): bool
    {
        Log::info("[OdiaMart SMS Gateway] OTP generated for phone {$phone}: [{$otp}] for purpose: {$purpose}");
        return true;
    }

    public function sendMessage(string $phone, string $message): bool
    {
        Log::info("[OdiaMart SMS Gateway] Message sent to {$phone}: {$message}");
        return true;
    }
}
