<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;

class ManualUpiAdapter implements PaymentGatewayInterface
{
    public function getProviderName(): string
    {
        return 'manual_upi';
    }

    public function charge(Order $order, array $params = []): PaymentResult
    {
        $utr = $params['utr'] ?? $params['payment_reference'] ?? null;
        if (!$utr) {
            return PaymentResult::failure(
                'MISSING_UTR',
                'UPI UTR reference number is mandatory for manual UPI verification.'
            );
        }

        return PaymentResult::success(
            status: 'pending', // Pending cashier/admin verification
            transactionReference: $utr,
            gatewayOrderId: 'UPI-ORD-' . $order->order_number,
            rawResponse: ['utr' => $utr, 'method' => 'manual_upi']
        );
    }

    public function verifyPayment(Payment $payment, array $params = []): PaymentResult
    {
        $isVerified = $params['is_verified'] ?? true;
        if (!$isVerified) {
            return PaymentResult::failure('UTR_REJECTED', 'Bank settlement not found for provided UTR.');
        }

        return PaymentResult::success(
            status: 'captured',
            transactionReference: $payment->transaction_reference,
            gatewayPaymentId: 'UPI-TXN-' . time(),
            rawResponse: ['verified_by' => $params['verified_by'] ?? 'admin']
        );
    }

    public function refund(Payment $payment, float $amount, string $reason): RefundResult
    {
        return RefundResult::success(
            gatewayRefundId: 'UPI-REF-' . time(),
            rawResponse: ['refund_type' => 'manual_payout_or_upi']
        );
    }

    public function verifyWebhookSignature(Request $request): bool
    {
        $secret = config('services.upi.webhook_secret', 'odiamart_upi_secret_key');
        $signature = $request->header('X-Webhook-Signature');
        if (!$signature) {
            return false;
        }

        $computed = hash_hmac('sha256', $request->getContent(), $secret);
        return hash_equals($computed, $signature);
    }

    public function parseWebhook(array $payload): array
    {
        return [
            'event' => $payload['event'] ?? 'payment.settled',
            'utr' => $payload['utr'] ?? null,
            'amount' => $payload['amount'] ?? 0,
            'status' => $payload['status'] ?? 'captured',
        ];
    }
}
