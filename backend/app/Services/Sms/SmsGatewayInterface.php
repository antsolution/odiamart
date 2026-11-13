<?php

namespace App\Services\Sms;

interface SmsGatewayInterface
{
    /**
     * Send a one-time password (OTP) to the given Indian mobile phone number.
     *
     * @param string $phone E.g. "+919437012345" or "9437012345"
     * @param string $otp 6-digit plain OTP
     * @param string $purpose Purpose of OTP ('login', 'register', 'password_reset', 'delivery_handover')
     * @return bool
     */
    public function sendOtp(string $phone, string $otp, string $purpose = 'login'): bool;

    /**
     * Send a generic SMS message to the given mobile number.
     *
     * @param string $phone
     * @param string $message
     * @return bool
     */
    public function sendMessage(string $phone, string $message): bool;
}
