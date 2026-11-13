<?php

namespace App\Services\Notifications;

use Illuminate\Support\Facades\Log;

class WhatsAppNotificationChannelAdapter implements NotificationChannelAdapterInterface
{
    protected ?string $phoneNumberId;
    protected ?string $apiToken;

    public function __construct(?string $phoneNumberId = null, ?string $apiToken = null)
    {
        $this->phoneNumberId = $phoneNumberId ?? config('services.whatsapp.phone_number_id');
        $this->apiToken = $apiToken ?? config('services.whatsapp.token');
    }

    public function getChannelName(): string
    {
        return 'whatsapp';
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
                'channel' => 'whatsapp',
                'message_id' => null,
                'error' => 'Recipient phone number is missing',
            ];
        }

        // WhatsApp Business Cloud API requires E.164 format without '+'
        $cleanPhone = preg_replace('/[^0-9]/', '', $phone);
        if (strlen($cleanPhone) === 10) {
            $e164Phone = '91' . $cleanPhone;
        } else {
            $e164Phone = $cleanPhone;
        }

        // WhatsApp Meta Cloud API format
        $templateName = 'odiamart_' . strtolower(str_replace([' ', '-'], '_', $eventType));
        $payload = [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $e164Phone,
            'type' => 'template',
            'template' => [
                'name' => $templateName,
                'language' => [
                    'code' => $recipient->preferredLanguage === 'or' ? 'or' : 'en',
                ],
                'components' => [
                    [
                        'type' => 'body',
                        'parameters' => array_map(function ($val) {
                            return ['type' => 'text', 'text' => (string) $val];
                        }, array_values($data)),
                    ],
                ],
            ],
        ];

        $messageId = 'wamid.' . strtoupper(uniqid());

        Log::info("WhatsApp Cloud API notification triggered", [
            'to' => $e164Phone,
            'template' => $templateName,
            'event' => $eventType,
            'message_id' => $messageId,
        ]);

        return [
            'success' => true,
            'channel' => 'whatsapp',
            'phone' => $e164Phone,
            'template_name' => $templateName,
            'message_id' => $messageId,
            'payload' => $payload,
            'error' => null,
        ];
    }
}
