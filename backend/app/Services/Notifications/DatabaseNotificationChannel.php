<?php

namespace App\Services\Notifications;

use App\Models\Notification;

class DatabaseNotificationChannel implements NotificationChannelAdapterInterface
{
    public function getChannelName(): string
    {
        return 'in_app';
    }

    public function send(
        NotificationRecipient $recipient,
        string $title,
        string $body,
        array $data = [],
        string $eventType = 'general'
    ): array {
        try {
            $notification = Notification::create([
                'user_id' => $recipient->userId,
                'notifiable_type' => 'App\\Models\\User',
                'notifiable_id' => $recipient->userId,
                'event_type' => $eventType,
                'channel' => 'in_app',
                'title' => $title,
                'title_or' => $data['title_or'] ?? null,
                'body' => $body,
                'body_or' => $data['body_or'] ?? null,
                'data' => $data,
                'status' => 'sent',
                'read_at' => null,
            ]);

            return [
                'success' => true,
                'channel' => 'in_app',
                'notification_id' => $notification->id,
                'uuid' => $notification->uuid,
                'message_id' => 'INAPP-' . $notification->id,
                'error' => null,
            ];
        } catch (\Throwable $e) {
            return [
                'success' => false,
                'channel' => 'in_app',
                'notification_id' => null,
                'message_id' => null,
                'error' => $e->getMessage(),
            ];
        }
    }
}
