<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;

class CashOnDeliveryAdapter implements PaymentGatewayInterface
{
    public function getProviderName(): string
    {
        return 'cod';
    }

    public function charge(Order $order, array $params = []): PaymentResult
    {
        return PaymentResult::success(
            status: 'pending',
            transactionReference: 'COD-' . $order->order_number,
            rawResponse: ['mode' => 'cash_on_delivery', 'collection' => 'doorstep']
        );
    }

    public function verifyPayment(Payment $payment, array $params = []): PaymentResult
    {
        // When rider collects cash at doorstep
        return PaymentResult::success(
            status: 'captured',
            transactionReference: $payment->transaction_reference,
            rawResponse: ['verified_by' => $params['collected_by'] ?? 'rider']
        );
    }

    public function refund(Payment $payment, float $amount, string $reason): RefundResult
    {
        // COD refund handled in store cash or store credits
        return RefundResult::success(
            gatewayRefundId: 'COD-REF-' . strtoupper(substr(md5(uniqid()), 0, 10)),
            rawResponse: ['refund_mode' => 'cash_or_ledger']
        );
    }

    public function verifyWebhookSignature(Request $request): bool
    {
        return true;
    }

    public function parseWebhook(array $payload): array
    {
        return ['event' => 'cod.status_updated', 'data' => $payload];
    }
}
