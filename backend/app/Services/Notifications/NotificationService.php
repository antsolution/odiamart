<?php

namespace App\Services\Notifications;

use App\Models\Notification;
use App\Models\NotificationTemplate;
use App\Models\User;
use Illuminate\Support\Facades\Log;

class NotificationService implements NotificationServiceInterface
{
    /** @var array<string, NotificationChannelAdapterInterface> */
    protected array $channels = [];

    /** @var array<string, array> Default bilingual event templates */
    protected array $defaultTemplates = [
        'order_confirmed' => [
            'title_en' => 'Order #{{order_number}} Confirmed!',
            'title_or' => 'ଅର୍ଡର #{{order_number}} ନିଶ୍ଚିତ ହେଲା!',
            'body_en' => 'Your grocery order worth ₹{{amount}} from {{store_name}} has been placed successfully.',
            'body_or' => '{{store_name}} ରୁ ₹{{amount}} ମୂଲ୍ୟର ଆପଣଙ୍କ ଅର୍ଡର ସଫଳତାର ସହ ଦାଖଲ ହୋଇଛି।',
        ],
        'store_accepted_order' => [
            'title_en' => 'Store Accepted Your Order',
            'title_or' => 'ଷ୍ଟୋର ଆପଣଙ୍କ ଅର୍ଡର ଗ୍ରହଣ କଲା',
            'body_en' => '{{store_name}} has accepted order #{{order_number}} and started gathering items.',
            'body_or' => '{{store_name}} ଅର୍ଡର #{{order_number}} ଗ୍ରହଣ କରି ଜିନିଷ ସଂଗ୍ରହ ଆରମ୍ଭ କରିଛି।',
        ],
        'order_packed' => [
            'title_en' => 'Order Packed & Ready',
            'title_or' => 'ଅର୍ଡର ପ୍ୟାକ୍ ହୋଇ ପ୍ରସ୍ତୁତ ଅଛି',
            'body_en' => 'Order #{{order_number}} is packed and ready for delivery partner pickup.',
            'body_or' => 'ଅର୍ଡର #{{order_number}} ପ୍ୟାକ୍ ହୋଇ ଡେଲିଭରି ପାର୍ଟନରଙ୍କ ପାଇଁ ପ୍ରସ୍ତୁତ।',
        ],
        'rider_assigned' => [
            'title_en' => 'Delivery Partner Assigned',
            'title_or' => 'ଡେଲିଭରି ପାର୍ଟନର ନିଯୁକ୍ତ ହେଲେ',
            'body_en' => 'Rider {{rider_name}} (Phone: {{rider_phone}}) has been assigned to your order #{{order_number}}.',
            'body_or' => 'ରାଇଡର {{rider_name}} ଆପଣଙ୍କ ଅର୍ଡର #{{order_number}} ପାଇଁ ନିଯୁକ୍ତ ହୋଇଛନ୍ତି।',
        ],
        'order_picked_up' => [
            'title_en' => 'Order Picked Up',
            'title_or' => 'ଅର୍ଡର ଷ୍ଟୋରରୁ ନିଆଗଲା',
            'body_en' => 'Rider {{rider_name}} has picked up order #{{order_number}} from {{store_name}} and is on the way.',
            'body_or' => 'ରାଇଡର {{rider_name}} {{store_name}} ରୁ ଅର୍ଡର ନେଇ ବାହାରିଛନ୍ତି।',
        ],
        'order_delivered' => [
            'title_en' => 'Order #{{order_number}} Delivered! 🎉',
            'title_or' => 'ଅର୍ଡର #{{order_number}} ଡେଲିଭର ହୋଇଛି! 🎉',
            'body_en' => 'Your grocery order has been safely delivered to {{customer_name}}. Thank you for shopping with OdiaMart!',
            'body_or' => 'ଆପଣଙ୍କ ସଉଦା ସୁରକ୍ଷିତ ଭାବରେ ପହଞ୍ଚିଛି। ଓଡ଼ିଆମାର୍ଟ ସହିତ ସପିଂ କରିଥିବାରୁ ଧନ୍ୟବାଦ!',
        ],
        'order_cancelled' => [
            'title_en' => 'Order #{{order_number}} Cancelled',
            'title_or' => 'ଅର୍ଡର #{{order_number}} ବାତିଲ ହେଲା',
            'body_en' => 'Order #{{order_number}} was cancelled. Reason: {{reason}}.',
            'body_or' => 'ଅର୍ଡର #{{order_number}} ବାତିଲ ହୋଇଛି। କାରଣ: {{reason}}।',
        ],
        'refund_status' => [
            'title_en' => 'Refund Status Update: ₹{{refund_amount}}',
            'title_or' => 'ରିଫଣ୍ଡ ସ୍ଥିତି: ₹{{refund_amount}}',
            'body_en' => 'Refund for order #{{order_number}} is {{status}}. Amount: ₹{{refund_amount}}.',
            'body_or' => 'ଅର୍ଡର #{{order_number}} ପାଇଁ ₹{{refund_amount}} ରିଫଣ୍ଡ {{status}} ହୋଇଛି।',
        ],
        'low_stock_alert' => [
            'title_en' => 'Low Stock Alert: {{product_name}}',
            'title_or' => 'କମ୍ ଷ୍ଟକ୍ ସତର୍କତା: {{product_name}}',
            'body_en' => 'Product {{product_name}} is low on stock at {{store_name}} (Available: {{available_stock}} {{unit}}).',
            'body_or' => '{{store_name}} ରେ {{product_name}} ର ଷ୍ଟକ୍ କମ୍ ଅଛି (ଉପଲବ୍ଧ: {{available_stock}} {{unit}})।',
        ],
        'store_verification_status' => [
            'title_en' => 'Store Verification: {{status}}',
            'title_or' => 'ଷ୍ଟୋର ଯାଞ୍ଚ ସ୍ଥିତି: {{status}}',
            'body_en' => 'Your supermarket {{store_name}} verification status is now: {{status}}.',
            'body_or' => 'ଆପଣଙ୍କ ଷ୍ଟୋର {{store_name}} ର ଯାଞ୍ଚ ସ୍ଥିତି ବର୍ତ୍ତମାନ: {{status}}।',
        ],
    ];

    public function __construct()
    {
        $this->registerChannel(new DatabaseNotificationChannel());
        $this->registerChannel(new FcmNotificationChannelAdapter());
        $this->registerChannel(new SmsNotificationChannelAdapter());
        $this->registerChannel(new WhatsAppNotificationChannelAdapter());
        $this->registerChannel(new EmailNotificationChannelAdapter());
    }

    public function registerChannel(NotificationChannelAdapterInterface $adapter): void
    {
        $this->channels[$adapter->getChannelName()] = $adapter;
    }

    public function dispatchEvent(
        NotificationRecipient|User $recipient,
        string $eventType,
        array $data = [],
        array $channels = ['in_app']
    ): array {
        if ($recipient instanceof User) {
            $recipient = NotificationRecipient::fromUser($recipient);
        }

        $results = [];
        $lang = $recipient->preferredLanguage ?? 'en';

        foreach ($channels as $channelName) {
            if (!isset($this->channels[$channelName])) {
                $results[$channelName] = [
                    'success' => false,
                    'error' => "Unsupported notification channel: {$channelName}",
                ];
                continue;
            }

            $adapter = $this->channels[$channelName];
            $rendered = $this->renderMessage($eventType, $channelName, $data, $lang);

            $callData = array_merge($data, [
                'title_or' => $rendered['title_or'],
                'body_or' => $rendered['body_or'],
            ]);

            $results[$channelName] = $adapter->send(
                $recipient,
                $rendered['title'],
                $rendered['body'],
                $callData,
                $eventType
            );
        }

        return $results;
    }

    public function renderMessage(string $eventType, string $channel, array $data, string $lang = 'en'): array
    {
        // 1. Check if a custom NotificationTemplate exists in DB
        $dbTemplate = NotificationTemplate::where('event_type', $eventType)
            ->where('channel', $channel)
            ->where('is_active', true)
            ->first();

        if ($dbTemplate) {
            $rendered = $dbTemplate->render($data, $lang);
            return [
                'title' => $rendered['title'],
                'body' => $rendered['body'],
                'title_or' => $dbTemplate->title_or ? $dbTemplate->render($data, 'or')['title'] : null,
                'body_or' => $dbTemplate->body_or ? $dbTemplate->render($data, 'or')['body'] : null,
            ];
        }

        // 2. Fall back to default template
        $template = $this->defaultTemplates[$eventType] ?? [
            'title_en' => 'OdiaMart Notification: ' . ucfirst(str_replace('_', ' ', $eventType)),
            'title_or' => 'ଓଡ଼ିଆମାର୍ଟ ସୂଚନା',
            'body_en' => 'You have an update regarding your OdiaMart account.',
            'body_or' => 'ଆପଣଙ୍କ ଓଡ଼ିଆମାର୍ଟ ଆକାଉଣ୍ଟ ପାଇଁ ଏକ ସୂଚନା ଅଛି।',
        ];

        $titleEn = $template['title_en'];
        $titleOr = $template['title_or'] ?? $titleEn;
        $bodyEn = $template['body_en'];
        $bodyOr = $template['body_or'] ?? $bodyEn;

        foreach ($data as $key => $value) {
            $valStr = is_scalar($value) ? (string) $value : json_encode($value);
            $titleEn = str_replace('{{' . $key . '}}', $valStr, $titleEn);
            $titleOr = str_replace('{{' . $key . '}}', $valStr, $titleOr);
            $bodyEn = str_replace('{{' . $key . '}}', $valStr, $bodyEn);
            $bodyOr = str_replace('{{' . $key . '}}', $valStr, $bodyOr);
        }

        $activeTitle = ($lang === 'or') ? $titleOr : $titleEn;
        $activeBody = ($lang === 'or') ? $bodyOr : $bodyEn;

        return [
            'title' => $activeTitle,
            'body' => $activeBody,
            'title_or' => $titleOr,
            'body_or' => $bodyOr,
        ];
    }

    public function getUnreadForUser(User $user, int $limit = 20): array
    {
        return Notification::where('user_id', $user->id)
            ->whereNull('read_at')
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get()
            ->toArray();
    }

    public function markAsRead(int $notificationId, User $user): bool
    {
        $notification = Notification::where('id', $notificationId)
            ->where('user_id', $user->id)
            ->first();

        if ($notification) {
            return $notification->markAsRead();
        }

        return false;
    }

    public function markAllAsRead(User $user): int
    {
        return Notification::where('user_id', $user->id)
            ->whereNull('read_at')
            ->update([
                'read_at' => now(),
                'status' => 'read',
            ]);
    }
}
