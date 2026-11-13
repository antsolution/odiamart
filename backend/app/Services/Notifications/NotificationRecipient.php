<?php

namespace App\Services\Notifications;

use App\Models\User;

class NotificationRecipient
{
    public function __construct(
        public readonly int $userId,
        public readonly string $name,
        public readonly ?string $phone = null,
        public readonly ?string $email = null,
        public readonly string $preferredLanguage = 'en',
        public readonly ?string $fcmToken = null
    ) {}

    public static function fromUser(User $user, ?string $fcmToken = null): self
    {
        return new self(
            userId: $user->id,
            name: $user->name,
            phone: $user->phone,
            email: $user->email,
            preferredLanguage: $user->preferred_language ?? 'en',
            fcmToken: $fcmToken
        );
    }
}
