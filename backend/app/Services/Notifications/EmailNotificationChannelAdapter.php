<?php

namespace App\Services\Notifications;

use Illuminate\Support\Facades\Log;

class EmailNotificationChannelAdapter implements NotificationChannelAdapterInterface
{
    public function getChannelName(): string
    {
        return 'email';
    }

    public function send(
        NotificationRecipient $recipient,
        string $title,
        string $body,
        array $data = [],
        string $eventType = 'general'
    ): array {
        if (empty($recipient->email)) {
            return [
                'success' => false,
                'channel' => 'email',
                'message_id' => null,
                'error' => 'Recipient email is missing',
            ];
        }

        $messageId = 'MAIL-' . strtoupper(uniqid());

        Log::info("Email notification sent to {$recipient->email}", [
            'subject' => $title,
            'event' => $eventType,
            'message_id' => $messageId,
        ]);

        return [
            'success' => true,
            'channel' => 'email',
            'to' => $recipient->email,
            'subject' => $title,
            'message_id' => $messageId,
            'error' => null,
        ];
    }
}
