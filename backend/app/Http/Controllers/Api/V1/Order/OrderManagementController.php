<?php

namespace App\Http\Controllers\Api\V1\Order;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderSubstitution;
use App\Policies\OrderPolicy;
use App\Services\OrderPaymentService;
use App\Services\OrderStateMachine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class OrderManagementController extends Controller
{
    public function __construct(
        protected OrderPaymentService $orderPaymentService,
        protected OrderStateMachine $stateMachine,
        protected OrderPolicy $orderPolicy
    ) {}

    /**
     * Checkout, reserve stock, and process payment with idempotency.
     */
    public function checkout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'store_id' => 'required|integer',
            'branch_id' => 'nullable|integer',
            'delivery_address_id' => 'nullable|integer',
            'recipient_name' => 'nullable|string',
            'recipient_phone' => 'nullable|string',
            'address_line1' => 'nullable|string',
            'pincode' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.store_product_id' => 'required|integer',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:cash_on_delivery,upi,card',
            'payment_provider' => 'nullable|in:cod,manual_upi,simulator,razorpay,stripe',
            'coupon_code' => 'nullable|string',
            'tip_amount' => 'nullable|numeric|min:0',
            'special_instructions' => 'nullable|string',
            'simulate_failure' => 'nullable|boolean',
        ]);

        $idempotencyKey = $request->header('X-Idempotency-Key') ?? $request->header('Idempotency-Key');

        try {
            $result = $this->orderPaymentService->checkoutAndPay($request->user(), $validated, $idempotencyKey);

            $headers = [];
            if ($result['idempotent_replay']) {
                $headers['X-Cache'] = 'HIT';
                $headers['X-Idempotency-Replay'] = 'true';
            }

            return response()->json([
                'success' => true,
                'message' => $result['idempotent_replay'] ? 'Order retrieved from idempotent cache.' : 'Order processed successfully.',
                'data' => $result['data'],
            ], $result['status_code'], $headers);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        }
    }

    /**
     * Get detailed order state, items, payments, refunds, and history.
     */
    public function show(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::where('order_number', $orderNumber)
            ->with([
                'items.storeProduct.product',
                'addresses',
                'statusHistory.changedByUser',
                'substitutions.substituteStoreProduct.product',
                'payments.transactions',
                'refunds.items',
                'store',
                'branch',
                'rider',
            ])
            ->firstOrFail();

        if (!$this->orderPolicy->view($request->user(), $order)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You are not authorized to view this order.',
            ], 403);
        }

        return response()->json([
            'success' => true,
            'data' => $order,
        ]);
    }

    /**
     * Transition order to a new lifecycle state enforcing transition matrix.
     */
    public function transition(Request $request, string $orderNumber): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|string',
            'reason' => 'nullable|string',
            'notes' => 'nullable|string',
            'rider_id' => 'nullable|integer',
        ]);

        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        if (!$this->orderPolicy->transition($request->user(), $order, $validated['status'])) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You are not authorized to transition this order to ' . $validated['status'] . '.',
            ], 403);
        }

        try {
            $updated = $this->stateMachine->transition(
                $order,
                $validated['status'],
                $request->user(),
                $validated['reason'] ?? null,
                [
                    'notes' => $validated['notes'] ?? null,
                    'rider_id' => $validated['rider_id'] ?? null,
                ]
            );

            return response()->json([
                'success' => true,
                'message' => "Order transitioned to '{$validated['status']}' successfully.",
                'data' => [
                    'order' => $updated,
                ],
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        }
    }

    /**
     * Process order refund.
     */
    public function refund(Request $request, string $orderNumber): JsonResponse
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'reason' => 'required|string',
            'items' => 'nullable|array',
            'items.*.order_item_id' => 'required_with:items|integer',
            'items.*.quantity' => 'required_with:items|numeric',
            'items.*.amount' => 'required_with:items|numeric',
            'items.*.condition' => 'nullable|string|in:resellable,damaged,missing,rejected_substitution',
        ]);

        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        if (!$this->orderPolicy->refund($request->user(), $order)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You are not authorized to issue refunds for this order.',
            ], 403);
        }

        try {
            $refund = $this->orderPaymentService->processRefund(
                $order,
                (float)$validated['amount'],
                $validated['reason'],
                $request->user(),
                $validated['items'] ?? []
            );

            return response()->json([
                'success' => true,
                'message' => 'Refund processed successfully.',
                'data' => [
                    'refund' => $refund,
                ],
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        }
    }

    /**
     * Propose an out-of-stock item substitution during picking.
     */
    public function proposeSubstitution(Request $request, string $orderNumber): JsonResponse
    {
        $validated = $request->validate([
            'original_order_item_id' => 'required|integer',
            'substitute_store_product_id' => 'required|integer',
            'notes' => 'nullable|string',
        ]);

        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        if (!$this->orderPolicy->proposeSubstitution($request->user(), $order)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You are not authorized to propose substitutions for this order.',
            ], 403);
        }

        try {
            $sub = $this->orderPaymentService->proposeSubstitution(
                $order,
                $validated['original_order_item_id'],
                $validated['substitute_store_product_id'],
                $request->user(),
                $validated['notes'] ?? null
            );

            return response()->json([
                'success' => true,
                'message' => 'Substitution proposed to customer.',
                'data' => [
                    'substitution' => $sub,
                ],
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Customer responds to proposed substitution.
     */
    public function respondSubstitution(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'accept' => 'required|boolean',
        ]);

        $substitution = OrderSubstitution::with('order')->findOrFail($id);

        if (!$substitution->order || !$this->orderPolicy->respondSubstitution($request->user(), $substitution->order)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You are not authorized to respond to this substitution.',
            ], 403);
        }

        $updated = $this->orderPaymentService->respondToSubstitution($substitution, $validated['accept']);

        return response()->json([
            'success' => true,
            'message' => $validated['accept'] ? 'Substitution accepted.' : 'Substitution rejected.',
            'data' => [
                'substitution' => $updated,
            ],
        ]);
    }

    /**
     * Gateway webhook ingress.
     */
    public function handleWebhook(Request $request, string $provider): JsonResponse
    {
        $webhook = $this->orderPaymentService->handleWebhook($request, $provider);

        if (!$webhook->is_valid_signature) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid signature verification.',
            ], 401);
        }

        return response()->json([
            'success' => true,
            'message' => 'Webhook received and processed.',
            'webhook_id' => $webhook->id,
        ]);
    }

    /**
     * Get order status transition history audit trail.
     */
    public function getStatusHistory(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        if (!$this->orderPolicy->view($request->user(), $order)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You are not authorized to view status history for this order.',
            ], 403);
        }

        $history = $order->statusHistory()->with('changedByUser')->get();

        return response()->json([
            'success' => true,
            'data' => $history,
        ]);
    }
}
