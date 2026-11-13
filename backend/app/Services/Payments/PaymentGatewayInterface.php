<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;

interface PaymentGatewayInterface
{
    public function getProviderName(): string;

    public function charge(Order $order, array $params = []): PaymentResult;

    public function verifyPayment(Payment $payment, array $params = []): PaymentResult;

    public function refund(Payment $payment, float $amount, string $reason): RefundResult;

    public function verifyWebhookSignature(Request $request): bool;

    public function parseWebhook(array $payload): array;
}
