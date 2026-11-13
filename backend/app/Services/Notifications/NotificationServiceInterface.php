<?php

namespace App\Services\Notifications;

use App\Models\User;

interface NotificationServiceInterface
{
    /**
     * Dispatch notification for a supported domain event across chosen channels.
     *
     * @param NotificationRecipient|User $recipient
     * @param string $eventType
     * @param array $data
     * @param array $channels (e.g. ['in_app', 'fcm', 'sms', 'whatsapp', 'email'])
     * @return array Channel execution results
     */
    public function dispatchEvent(
        NotificationRecipient|User $recipient,
        string $eventType,
        array $data = [],
        array $channels = ['in_app']
    ): array;

    /**
     * Get unread in-app notifications for a user.
     */
    public function getUnreadForUser(User $user, int $limit = 20): array;

    /**
     * Mark a specific notification as read.
     */
    public function markAsRead(int $notificationId, User $user): bool;

    /**
     * Mark all notifications as read for a user.
     */
    public function markAllAsRead(User $user): int;
}
