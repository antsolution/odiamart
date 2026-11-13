<?php

namespace App\Services;

use App\Models\ApiIdempotencyKey;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderAddress;
use App\Models\OrderItem;
use App\Models\OrderSubstitution;
use App\Models\Payment;
use App\Models\PaymentTransaction;
use App\Models\PaymentWebhook;
use App\Models\Refund;
use App\Models\RefundItem;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\User;
use App\Models\UserAddress;
use App\Services\Payments\PaymentGatewayManager;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderPaymentService
{
    public function __construct(
        protected PaymentGatewayManager $gatewayManager,
        protected OrderStateMachine $stateMachine
    ) {}

    /**
     * Checkout, reserve stock, and process payment with strict idempotency.
     */
    public function checkoutAndPay(User $customer, array $data, ?string $idempotencyKey = null): array
    {
        // 1. Idempotency Check
        if ($idempotencyKey) {
            $existing = ApiIdempotencyKey::where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return [
                    'idempotent_replay' => true,
                    'status_code' => $existing->response_code,
                    'data' => $existing->response_body,
                ];
            }
        }

        // 2. Validate Store & Operating Status
        $storeId = (int)$data['store_id'];
        $branchId = (int)($data['branch_id'] ?? 1);
        $items = $data['items'] ?? [];
        $paymentProvider = $data['payment_provider'] ?? ($data['payment_method'] === 'cash_on_delivery' ? 'cod' : 'simulator');

        if (empty($items)) {
            throw ValidationException::withMessages([
                'items' => 'Cart is empty. Add products to checkout.',
            ]);
        }

        $store = Store::findOrFail($storeId);
        if (!$store->canReceiveOrders()) {
            throw ValidationException::withMessages([
                'store_id' => "Supermarket '{$store->name}' is not currently taking orders.",
            ]);
        }

        $branch = StoreBranch::where('store_id', $storeId)->find($branchId);
        if (!$branch || !$branch->is_active || !$branch->is_accepting_orders) {
            throw ValidationException::withMessages([
                'branch_id' => 'Supermarket branch is currently closed or offline.',
            ]);
        }

        // 3. Address Resolution
        $deliveryAddressId = $data['delivery_address_id'] ?? null;
        $deliverySnapshot = [];
        $pincode = '751007';

        if ($deliveryAddressId) {
            $addr = UserAddress::where('user_id', $customer->id)->find($deliveryAddressId);
            if ($addr) {
                $deliverySnapshot = [
                    'recipient_name' => $addr->recipient_name,
                    'recipient_phone' => $addr->recipient_phone,
                    'address_line1' => $addr->address_line1,
                    'city' => $addr->city,
                    'district' => $addr->district,
                    'state' => $addr->state,
                    'pincode' => $addr->pincode,
                ];
                $pincode = $addr->pincode;
            }
        }

        if (empty($deliverySnapshot)) {
            $deliverySnapshot = [
                'recipient_name' => $data['recipient_name'] ?? $customer->name,
                'recipient_phone' => $data['recipient_phone'] ?? $customer->phone,
                'address_line1' => $data['address_line1'] ?? 'Saheed Nagar Market Road',
                'city' => $data['city'] ?? 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => $data['pincode'] ?? '751007',
            ];
            $pincode = $deliverySnapshot['pincode'];
        }

        // 4. Atomic Execution: Pricing, Stock Reservation, Order Creation, Payment Processing
        $result = DB::transaction(function () use (
            $customer,
            $store,
            $branch,
            $items,
            $data,
            $deliverySnapshot,
            $pincode,
            $deliveryAddressId,
            $paymentProvider
        ) {
            $subtotal = 0.0;
            $taxAmount = 0.0;
            $orderItemsData = [];

            // Lock and validate items
            foreach ($items as $item) {
                $sp = StoreProduct::with('product.taxRate')
                    ->where('store_id', $store->id)
                    ->where('id', $item['store_product_id'])
                    ->lockForUpdate()
                    ->first();

                if (!$sp) {
                    throw ValidationException::withMessages([
                        'store_product_id' => "Item #{$item['store_product_id']} does not belong to {$store->name}.",
                    ]);
                }

                $qty = (float)$item['quantity'];
                $available = (float)$sp->physical_stock - (float)$sp->reserved_stock;

                if (!$sp->is_available || $available < $qty) {
                    throw ValidationException::withMessages([
                        'stock' => "Product '{$sp->product->name}' is out of stock or has insufficient quantity (Available: {$available}).",
                    ]);
                }

                // Reserve stock
                $sp->increment('reserved_stock', $qty);

                $unitPrice = (float)$sp->selling_price;
                $lineGross = round($qty * $unitPrice, 2);
                $taxRate = $sp->product->taxRate ? (float)$sp->product->taxRate->rate : 0.0;
                $lineTax = round(($lineGross * $taxRate) / 100, 2);
                $lineTotal = round($lineGross + $lineTax, 2);

                $subtotal += $lineGross;
                $taxAmount += $lineTax;

                $orderItemsData[] = [
                    'store_product_id' => $sp->id,
                    'product_id' => $sp->product_id,
                    'product_name' => $sp->product->name,
                    'product_name_or' => $sp->product->name_or,
                    'unit' => $sp->product->unit ?? 'piece',
                    'unit_price' => $unitPrice,
                    'quantity' => $qty,
                    'tax_rate' => $taxRate,
                    'tax_amount' => $lineTax,
                    'total_amount' => $lineTotal,
                ];
            }

            // Calculations
            $deliveryFee = $subtotal >= 500.0 ? 0.00 : 29.00;
            $packagingFee = 15.00;
            $tipAmount = max(0.0, (float)($data['tip_amount'] ?? 0.0));
            $discountAmount = 0.00;
            $couponCode = !empty($data['coupon_code']) ? strtoupper(trim($data['coupon_code'])) : null;

            if ($couponCode) {
                $coupon = Coupon::where('code', $couponCode)->where('is_active', true)->first();
                if ($coupon && $coupon->isValidForAmount($subtotal)) {
                    $discountAmount = $coupon->calculateDiscount($subtotal);
                    $coupon->increment('used_count');
                }
            }

            $totalAmount = max(0.00, round($subtotal + $taxAmount + $deliveryFee + $packagingFee - $discountAmount + $tipAmount, 2));

            // Create Order in pending_payment state
            $order = Order::create([
                'customer_id' => $customer->id,
                'store_id' => $store->id,
                'branch_id' => $branch->id,
                'delivery_address_id' => $deliveryAddressId,
                'customer_name' => $deliverySnapshot['recipient_name'],
                'customer_phone' => $deliverySnapshot['recipient_phone'],
                'delivery_address_snapshot' => $deliverySnapshot,
                'delivery_pincode' => $pincode,
                'status' => 'pending_payment',
                'order_lifecycle_status' => 'pending_payment',
                'payment_method' => $data['payment_method'] ?? 'cash_on_delivery',
                'payment_status' => 'pending',
                'subtotal' => round($subtotal, 2),
                'delivery_fee' => round($deliveryFee, 2),
                'packaging_fee' => round($packagingFee, 2),
                'tax_amount' => round($taxAmount, 2),
                'discount_amount' => round($discountAmount, 2),
                'coupon_code' => $couponCode,
                'tip_amount' => round($tipAmount, 2),
                'total_amount' => round($totalAmount, 2),
                'estimated_delivery_minutes' => 30,
                'special_instructions' => $data['special_instructions'] ?? null,
                'placed_at' => now(),
            ]);

            // Save line items snapshot
            foreach ($orderItemsData as $itemData) {
                OrderItem::create(array_merge($itemData, ['order_id' => $order->id]));
            }

            // Save formal order_address record
            OrderAddress::create([
                'order_id' => $order->id,
                'address_type' => 'shipping',
                'recipient_name' => $deliverySnapshot['recipient_name'],
                'recipient_phone' => $deliverySnapshot['recipient_phone'],
                'address_line1' => $deliverySnapshot['address_line1'],
                'city' => $deliverySnapshot['city'],
                'district' => $deliverySnapshot['district'] ?? 'Khordha',
                'state' => $deliverySnapshot['state'] ?? 'Odisha',
                'pincode' => $pincode,
            ]);

            // Create initial Payment record
            $payment = Payment::create([
                'order_id' => $order->id,
                'customer_id' => $customer->id,
                'provider' => $paymentProvider,
                'method' => $data['payment_method'] === 'cash_on_delivery' ? 'cash' : ($data['payment_method'] ?? 'card'),
                'currency' => 'INR',
                'amount' => $order->total_amount,
                'status' => 'initiated',
            ]);

            // Trigger payment gateway charge
            $gateway = $this->gatewayManager->gateway($paymentProvider);
            $chargeResult = $gateway->charge($order, $data);

            if ($chargeResult->success) {
                $payment->update([
                    'status' => $chargeResult->status,
                    'transaction_reference' => $chargeResult->transactionReference,
                    'gateway_order_id' => $chargeResult->gatewayOrderId,
                    'gateway_payment_id' => $chargeResult->gatewayPaymentId,
                    'captured_at' => $chargeResult->status === 'captured' ? now() : null,
                ]);

                PaymentTransaction::create([
                    'payment_id' => $payment->id,
                    'transaction_type' => 'charge',
                    'amount' => $payment->amount,
                    'status' => 'success',
                    'gateway_reference' => $chargeResult->gatewayPaymentId ?? $chargeResult->transactionReference,
                    'raw_payload' => $chargeResult->rawResponse,
                ]);

                // Transition order to confirmed
                $this->stateMachine->transition($order, 'confirmed', $customer, 'Payment verified & order confirmed');

                $order->update([
                    'payment_status' => $chargeResult->status === 'captured' ? 'paid' : 'pending',
                    'payment_reference' => $chargeResult->transactionReference,
                ]);
            } else {
                $payment->update([
                    'status' => 'failed',
                    'failure_code' => $chargeResult->errorCode,
                    'failure_reason' => $chargeResult->errorMessage,
                ]);

                PaymentTransaction::create([
                    'payment_id' => $payment->id,
                    'transaction_type' => 'charge',
                    'amount' => $payment->amount,
                    'status' => 'failed',
                    'error_details' => $chargeResult->errorMessage,
                    'raw_payload' => $chargeResult->rawResponse,
                ]);

                // Transition order to payment_failed and release stock
                $this->stateMachine->transition(
                    $order,
                    'payment_failed',
                    $customer,
                    "Payment charge failed: {$chargeResult->errorMessage}"
                );

                $order->update(['payment_status' => 'failed']);
            }

            return [
                'order' => $order->fresh(['items', 'statusHistory', 'store', 'branch']),
                'payment' => $payment->fresh(),
            ];
        });

        // 5. Store Idempotency Key
        if ($idempotencyKey) {
            ApiIdempotencyKey::create([
                'idempotency_key' => $idempotencyKey,
                'user_id' => $customer->id,
                'endpoint' => '/api/v1/customer/orders/checkout',
                'request_hash' => md5(json_encode($data)),
                'response_code' => 201,
                'response_body' => [
                    'order' => $result['order']->toArray(),
                    'payment' => $result['payment']->toArray(),
                ],
                'created_at' => now(),
                'expires_at' => now()->addDay(),
            ]);
        }

        return [
            'idempotent_replay' => false,
            'status_code' => 201,
            'data' => $result,
        ];
    }

    /**
     * Process order refund with gateway interaction.
     */
    public function processRefund(
        Order $order,
        float $amount,
        string $reason,
        User $actor,
        array $items = []
    ): Refund {
        if ($amount <= 0) {
            throw ValidationException::withMessages(['amount' => 'Refund amount must be greater than zero.']);
        }

        $refundableBalance = (float)$order->total_amount - (float)$order->refunded_amount;
        if ($amount > $refundableBalance) {
            throw ValidationException::withMessages([
                'amount' => "Refund of ₹{$amount} exceeds available refundable balance of ₹{$refundableBalance}.",
            ]);
        }

        $payment = $order->payments()->whereIn('status', ['captured', 'authorized'])->latest()->first();
        if (!$payment) {
            // For COD or uncaptured orders, create refund audit record directly
            $payment = $order->payments()->latest()->firstOrFail();
        }

        return DB::transaction(function () use ($order, $payment, $amount, $reason, $actor, $items) {
            $gateway = $this->gatewayManager->gateway($payment->provider);
            $refundResult = $gateway->refund($payment, $amount, $reason);

            if (!$refundResult->success) {
                throw ValidationException::withMessages([
                    'refund' => "Payment gateway rejected refund: {$refundResult->errorMessage}",
                ]);
            }

            $refund = Refund::create([
                'payment_id' => $payment->id,
                'order_id' => $order->id,
                'amount' => $amount,
                'reason' => $reason,
                'status' => 'processed',
                'gateway_refund_id' => $refundResult->gatewayRefundId,
                'processed_at' => now(),
            ]);

            // Save line items if provided
            foreach ($items as $it) {
                RefundItem::create([
                    'refund_id' => $refund->id,
                    'order_item_id' => $it['order_item_id'],
                    'quantity' => $it['quantity'] ?? 1,
                    'amount' => $it['amount'] ?? 0.0,
                    'condition' => $it['condition'] ?? 'resellable',
                    'reason' => $reason,
                ]);
            }

            // Update order financial balances
            $newRefundedTotal = (float)$order->refunded_amount + $amount;
            $refundStatus = $newRefundedTotal >= (float)$order->total_amount ? 'full' : 'partial';

            $order->update([
                'refunded_amount' => $newRefundedTotal,
                'refund_status' => $refundStatus,
                'payment_status' => $refundStatus === 'full' ? 'refunded' : 'paid',
            ]);

            $payment->update([
                'status' => $refundStatus === 'full' ? 'refunded' : 'partially_refunded',
            ]);

            return $refund->load(['items', 'order']);
        });
    }

    /**
     * Propose picking substitution when item is out of stock.
     */
    public function proposeSubstitution(
        Order $order,
        int $originalItemId,
        int $substituteStoreProductId,
        User $picker,
        ?string $notes = null
    ): OrderSubstitution {
        $originalItem = OrderItem::where('order_id', $order->id)->findOrFail($originalItemId);
        $substituteSp = StoreProduct::with('product')->where('store_id', $order->store_id)->findOrFail($substituteStoreProductId);

        $priceDiff = (float)$substituteSp->selling_price - (float)$originalItem->unit_price;

        return OrderSubstitution::create([
            'order_id' => $order->id,
            'original_order_item_id' => $originalItem->id,
            'substitute_store_product_id' => $substituteSp->id,
            'substitute_product_name' => $substituteSp->product->name,
            'original_price' => $originalItem->unit_price,
            'substitute_price' => $substituteSp->selling_price,
            'price_difference' => $priceDiff,
            'status' => 'proposed',
            'proposed_by_user_id' => $picker->id,
            'notes' => $notes,
        ]);
    }

    /**
     * Customer responds to proposed substitution.
     */
    public function respondToSubstitution(OrderSubstitution $substitution, bool $accept): OrderSubstitution
    {
        $status = $accept ? 'accepted_by_customer' : 'rejected_by_customer';
        $substitution->update(['status' => $status]);

        if ($accept) {
            $subSp = $substitution->substituteStoreProduct;
            $origItem = $substitution->originalItem;
            // Update line item
            $origItem->update([
                'store_product_id' => $subSp->id,
                'product_id' => $subSp->product_id,
                'product_name' => $subSp->product->name . ' (Substituted)',
                'unit_price' => $subSp->selling_price,
                'total_amount' => round((float)$origItem->quantity * (float)$subSp->selling_price, 2),
            ]);
        }

        return $substitution->fresh(['originalItem', 'substituteStoreProduct']);
    }

    /**
     * Handle incoming payment gateway webhook idempotently.
     */
    public function handleWebhook(Request $request, string $provider): PaymentWebhook
    {
        $gateway = $this->gatewayManager->gateway($provider);
        $isValid = $gateway->verifyWebhookSignature($request);

        $payload = $request->json()->all();
        $signatureHeader = $request->header('X-Webhook-Signature') ?? $request->header('X-Simulator-Signature') ?? '';
        $idempotencyKey = $request->header('X-Webhook-Idempotency') ?? md5($request->getContent() . ':' . $signatureHeader);

        $existing = PaymentWebhook::where('idempotency_key', $idempotencyKey)->first();
        if ($existing) {
            return $existing;
        }

        $webhook = PaymentWebhook::create([
            'provider' => $provider,
            'event_type' => $payload['event'] ?? 'unknown',
            'payload' => $payload,
            'signature' => $signatureHeader,
            'is_valid_signature' => $isValid,
            'idempotency_key' => $idempotencyKey,
            'processed' => false,
        ]);

        if ($isValid) {
            $parsed = $gateway->parseWebhook($payload);
            // Process event
            $webhook->update([
                'processed' => true,
                'processed_at' => now(),
            ]);
        } else {
            $webhook->update([
                'error_message' => 'Invalid webhook HMAC signature.',
            ]);
        }

        return $webhook;
    }
}
