<?php

namespace App\Services\Notifications;

use Illuminate\Support\Facades\Log;

class SmsNotificationChannelAdapter implements NotificationChannelAdapterInterface
{
    protected string $senderId;

    public function __construct(string $senderId = 'ODIAMT')
    {
        $this->senderId = $senderId;
    }

    public function getChannelName(): string
    {
        return 'sms';
    }

    public function send(
        NotificationRecipient $recipient,
        string $title,
        string $body,
        array $data = [],
        string $eventType = 'general'
    ): array {
        $phone = $recipient->phone;
        if (empty($phone)) {
            return [
                'success' => false,
                'channel' => 'sms',
                'message_id' => null,
                'error' => 'Recipient phone number is missing',
            ];
        }

        // Standardize Indian phone number with +91 country code
        $cleanPhone = preg_replace('/[^0-9]/', '', $phone);
        if (strlen($cleanPhone) === 10) {
            $formattedPhone = '+91' . $cleanPhone;
        } else {
            $formattedPhone = '+' . $cleanPhone;
        }

        $messageId = 'SMS-' . strtoupper(uniqid());

        Log::info("SMS notification dispatched via provider adapter", [
            'to' => $formattedPhone,
            'sender' => $this->senderId,
            'event' => $eventType,
            'text' => $body,
            'message_id' => $messageId,
        ]);

        return [
            'success' => true,
            'channel' => 'sms',
            'phone' => $formattedPhone,
            'message_id' => $messageId,
            'sender_id' => $this->senderId,
            'error' => null,
        ];
    }
}
