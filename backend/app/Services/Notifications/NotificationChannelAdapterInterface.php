<?php

namespace App\Services\Notifications;

interface NotificationChannelAdapterInterface
{
    /**
     * Get unique channel name (in_app, fcm, sms, whatsapp, email).
     */
    public function getChannelName(): string;

    /**
     * Send notification through this channel.
     *
     * @param NotificationRecipient $recipient
     * @param string $title
     * @param string $body
     * @param array $data
     * @param string $eventType
     * @return array [success => bool, message_id => string|null, error => string|null, channel => string]
     */
    public function send(
        NotificationRecipient $recipient,
        string $title,
        string $body,
        array $data = [],
        string $eventType = 'general'
    ): array;
}
