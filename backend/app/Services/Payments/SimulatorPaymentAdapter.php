<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SimulatorPaymentAdapter implements PaymentGatewayInterface
{
    protected string $webhookSecret;

    public function __construct(?string $webhookSecret = null)
    {
        $this->webhookSecret = $webhookSecret ?? 'odiamart_simulator_secret_key';
    }

    public function getProviderName(): string
    {
        return 'simulator';
    }

    public function charge(Order $order, array $params = []): PaymentResult
    {
        // Check for simulated failure trigger
        if (!empty($params['simulate_failure']) || ($params['action'] ?? null) === 'fail') {
            return PaymentResult::failure(
                $params['failure_code'] ?? 'SIMULATED_CARD_DECLINED',
                $params['failure_reason'] ?? 'Simulated bank card decline or insufficient customer balance.',
                ['simulated' => true]
            );
        }

        $gatewayOrderId = 'SIM-ORD-' . $order->order_number;
        $gatewayPaymentId = 'SIM-PAY-' . strtoupper(Str::random(10));
        $txnRef = 'TXN-' . time() . '-' . rand(1000, 9999);

        return PaymentResult::success(
            status: 'captured',
            transactionReference: $txnRef,
            gatewayOrderId: $gatewayOrderId,
            gatewayPaymentId: $gatewayPaymentId,
            rawResponse: [
                'provider' => 'simulator',
                'amount' => $order->total_amount,
                'currency' => 'INR',
                'captured' => true,
            ]
        );
    }

    public function verifyPayment(Payment $payment, array $params = []): PaymentResult
    {
        return PaymentResult::success(
            status: 'captured',
            transactionReference: $payment->transaction_reference,
            gatewayOrderId: $payment->gateway_order_id,
            gatewayPaymentId: $payment->gateway_payment_id,
            rawResponse: ['verified' => true]
        );
    }

    public function refund(Payment $payment, float $amount, string $reason): RefundResult
    {
        if ($amount > (float)$payment->amount) {
            return RefundResult::failure(
                'REFUND_EXCEEDS_PAYMENT',
                'Refund amount cannot exceed captured payment amount.'
            );
        }

        $gatewayRefundId = 'SIM-REF-' . strtoupper(Str::random(10));

        return RefundResult::success(
            gatewayRefundId: $gatewayRefundId,
            rawResponse: [
                'refunded_amount' => $amount,
                'reason' => $reason,
                'status' => 'processed',
            ]
        );
    }

    public function verifyWebhookSignature(Request $request): bool
    {
        $signature = $request->header('X-Simulator-Signature') ?? $request->header('X-Webhook-Signature');
        if (!$signature) {
            return false;
        }

        $expected = hash_hmac('sha256', $request->getContent(), $this->webhookSecret);
        return hash_equals($expected, $signature);
    }

    public function parseWebhook(array $payload): array
    {
        return [
            'event' => $payload['event'] ?? 'payment.captured',
            'gateway_payment_id' => $payload['payment_id'] ?? null,
            'gateway_order_id' => $payload['order_id'] ?? null,
            'amount' => $payload['amount'] ?? 0,
            'status' => $payload['status'] ?? 'captured',
        ];
    }
}
