# Phase 8 — OdiaMart Order & Payment Management

## 1. Overview & Objectives

The **OdiaMart Order and Payment Management System** forms the central operational and financial engine connecting customers, supermarket branches, POS counters, riders, and platform administrators.

Key capabilities:
- **Strict Order Lifecycle State Machine**: Governs deterministic transitions from order placement through store picking, packing, dispatch, and final doorstep delivery. Invalid state transitions (e.g., jumping from `pending_payment` directly to `delivered`) are rejected with HTTP 422.
- **Provider-Independent Payment Interface**: Decouples payment processors behind a polymorphic `PaymentGatewayInterface` with pluggable adapters:
  - `CashOnDeliveryAdapter`: Zero upfront charge, collected at customer doorstep.
  - `ManualUpiAdapter`: Records 12-digit Indian UPI UTR (Transaction Reference) numbers with store manager reconciliation.
  - `SimulatorPaymentAdapter`: Test harness simulating instant authorizations, card declines, refunds, and HMAC-SHA256 signed webhooks.
- **Full Inventory Ledger Integration**: Transactional locking (`lockForUpdate()`) ensures stock reservations upon order placement, releasing reserved stock immediately if an order fails, is rejected, or is cancelled.
- **API Idempotency Protection**: Enforces unique `X-Idempotency-Key` headers on mutating checkout and payment endpoints via `api_idempotency_keys`, preventing double-charges and duplicate orders on network retries.
- **Auditable Refund & Item Substitution Engine**: Handles partial or complete refunds with line-item condition tracking (`resellable`, `damaged`, `missing`, `rejected_substitution`) and customer acceptance workflows for out-of-stock item substitutions.
- **Webhook Security**: Cryptographic HMAC-SHA256 signature verification preventing spoofed payment notifications.

---

## 2. Architecture & Order Lifecycle

```mermaid
flowchart TD
    subgraph OrderStateMachine ["Order State Machine Transitions"]
        PP["Pending Payment"] -->|Charge Success / COD| Confirmed["Confirmed"]
        PP -->|Payment Fail| PF["Payment Failed 🛑"]
        PP -->|Customer Abandon| C1["Cancelled 🛑"]

        Confirmed -->|Store Accept| Accepted["Accepted"]
        Confirmed -->|Store Reject / Out of Stock| Rejected["Rejected 🛑"]
        Confirmed -->|Cancellation Request| C2["Cancelled 🛑"]

        Accepted -->|Picker Assigned| Picking["Picking"]
        Accepted -->|Cancellation Request| C3["Cancelled 🛑"]

        Picking -->|Bagged & Weighed| Packed["Packed"]
        Picking -->|Cancellation Request| C4["Cancelled 🛑"]

        Packed -->|Rider Dispatched| RiderAssigned["Rider Assigned"]
        Packed -->|Cancellation Request| C5["Cancelled 🛑"]

        RiderAssigned -->|Pickup Verification| PickedUp["Picked Up"]
        RiderAssigned -->|Emergency Reassign/Cancel| C6["Cancelled 🛑"]

        PickedUp -->|Transit to Doorstep| OutForDelivery["Out for Delivery"]
        OutForDelivery -->|4-Digit Handover OTP| Delivered["Delivered 🎉"]
    end
```

> [!IMPORTANT]
> Whenever an order moves into a terminal failure state (`rejected`, `cancelled`, or `payment_failed`), `OrderStateMachine` immediately releases reserved stock back into the supermarket's available inventory.

---

## 3. Database Schema

Phase 8 introduces and extends 14 relational tables in MySQL Community Server:

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| `carts` | Server-side customer shopping cart | `id`, `user_id`, `store_id`, `branch_id`, `expires_at` |
| `cart_items` | Individual line items in active cart | `cart_id`, `store_product_id`, `quantity`, `custom_notes` |
| `orders` | Master consumer order (Phase 8 additions) | `id`, `order_number`, `customer_id`, `store_id`, `branch_id`, `order_status`, `payment_status`, `payment_method`, `subtotal`, `delivery_fee`, `packaging_fee`, `tax_amount`, `discount_amount`, `total_amount`, `delivery_otp`, `confirmed_at`, `picked_up_at`, `delivered_at` |
| `order_items` | Immutable snapshot of purchased products | `order_id`, `store_product_id`, `product_name`, `unit_price`, `quantity`, `tax_rate`, `tax_amount`, `total_amount` |
| `order_addresses` | Snapshot of delivery address at checkout | `order_id`, `recipient_name`, `phone_number`, `alternate_phone`, `address_line1`, `address_line2`, `landmark`, `city`, `state`, `pincode`, `latitude`, `longitude` |
| `order_status_history` | Complete immutable audit trail | `order_id`, `from_status`, `to_status`, `reason`, `changed_by_user_id`, `created_at` |
| `order_cancellations` | Cancellation reason and fee records | `order_id`, `cancelled_by_user_id`, `reason_category`, `reason_description`, `cancellation_fee`, `refund_required` |
| `order_substitutions` | Out-of-stock item replacement approval | `order_id`, `original_store_product_id`, `proposed_store_product_id`, `original_quantity`, `proposed_quantity`, `price_difference`, `customer_status` |
| `payments` | Master payment transaction record | `order_id`, `payment_provider`, `transaction_reference`, `amount`, `currency`, `status`, `authorized_at`, `captured_at` |
| `payment_transactions` | Micro-ledger of gateway interactions | `payment_id`, `transaction_type` (`authorization`, `capture`, `refund`, `chargeback`), `amount`, `status`, `raw_payload` |
| `refunds` | Refund records for orders/items | `order_id`, `payment_id`, `refund_number`, `amount`, `reason`, `status`, `processed_by_user_id`, `processed_at` |
| `refund_items` | Line-item inventory disposition for refunds | `refund_id`, `order_item_id`, `quantity`, `restock_condition` (`resellable`, `damaged`, `missing`, `rejected_substitution`) |
| `payment_webhooks` | Webhook delivery log & HMAC tracking | `provider`, `event_type`, `idempotency_key`, `payload_hash`, `status`, `processed_at` |
| `api_idempotency_keys` | Central API request deduplication | `key`, `request_hash`, `response_code`, `response_body`, `expires_at` |

---

## 4. State Machine Transition Matrix

| Current Status | Allowed Target Statuses | Trigger Event / Actor |
| :--- | :--- | :--- |
| `pending_payment` | `confirmed`, `payment_failed`, `cancelled` | Payment gateway charge success, gateway decline, or timeout |
| `confirmed` | `accepted`, `rejected`, `cancelled` | Supermarket manager accepts or rejects order |
| `accepted` | `picking`, `cancelled` | Floor order picker starts gathering items |
| `picking` | `packed`, `cancelled` | Floor picker finishes item collection and bags order |
| `packed` | `rider_assigned`, `cancelled` | Delivery dispatch assigns available rider partner |
| `rider_assigned` | `picked_up`, `cancelled` | Delivery rider reaches store and picks up bagged order |
| `picked_up` | `out_for_delivery` | Rider starts transit toward delivery destination |
| `out_for_delivery`| `delivered` | Customer verifies 4-digit handover OTP at doorstep |
| `payment_failed` | *Terminal State* | Stock released |
| `rejected` | *Terminal State* | Stock released, customer notification issued |
| `cancelled` | *Terminal State* | Stock released, refund triggered if previously charged |
| `delivered` | *Terminal State* | Order complete, financial settlement ledger updated |

---

## 5. Provider-Independent Payment Gateway Architecture

All payment gateways implement the `PaymentGatewayInterface`:

```php
interface PaymentGatewayInterface
{
    public function getProviderName(): string;
    public function charge(Order $order, array $paymentData): PaymentResult;
    public function verifyPayment(string $transactionReference): PaymentResult;
    public function refund(Payment $payment, float $amount, string $reason): RefundResult;
    public function verifyWebhookSignature(Request $request): bool;
    public function parseWebhook(Request $request): array;
}
```

### Pluggable Adapters:

1. **`CashOnDeliveryAdapter` (`cod`)**:
   - Pre-approves order as `confirmed` with payment status `pending`.
   - Doorstep collection recorded upon `delivered` transition.
2. **`ManualUpiAdapter` (`manual_upi`)**:
   - Collects 12-digit Indian UPI UTR (e.g., `432109876543`) from customer.
   - Puts payment in `pending_verification` until supermarket cashier verifies against store bank/UPI soundbox.
3. **`SimulatorPaymentAdapter` (`simulator`)**:
   - Supports automated test flows:
     - `action: "approve"` $\rightarrow$ instant authorization and transaction reference (`SIM-TXN-...`).
     - `action: "decline"` $\rightarrow$ raises payment failure and triggers automated stock release.
     - Webhook verification with `X-Simulator-Signature: hash_hmac('sha256', payload, secret)`.

---

## 6. API Idempotency Specification

Clients issue mutating requests (such as checkout and payment submissions) with an `X-Idempotency-Key` header:
- **Storage**: Key and SHA-256 request payload hash stored in `api_idempotency_keys` table.
- **Replay Protection**: If an identical key is sent with the same payload within 24 hours, the cached response is immediately returned without re-executing transactions or re-charging payments.
- **Tampering Detection**: If the key matches but the payload differs, HTTP 422 Conflict is returned.

---

## 7. API Endpoints Reference

All endpoints are organized under `/api/v1/orders`:

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/orders/checkout` | Authenticated | Place order from cart/items, reserve stock, and charge payment |
| `GET` | `/api/v1/orders/{orderNumber}` | Authenticated | Fetch complete order with line items, address, and payments |
| `GET` | `/api/v1/orders/{orderNumber}/history` | Authenticated | Retrieve immutable timeline audit history |
| `POST` | `/api/v1/orders/{orderNumber}/transition` | Staff / Admin | Execute state machine transition with validation |
| `POST` | `/api/v1/orders/{orderNumber}/refund` | Staff / Admin | Issue full or partial refund with line item restock conditions |
| `POST` | `/api/v1/orders/{orderNumber}/substitutions` | Staff / Admin | Propose product substitution for out-of-stock item |
| `POST` | `/api/v1/orders/{orderNumber}/substitutions/{id}/respond` | Authenticated | Customer accepts or rejects proposed substitution |
| `POST` | `/api/v1/webhooks/payments/{provider}` | Public / Gateway | Gateway webhook ingestion with HMAC signature verification |

---

## 8. Automated Test Coverage

The test suite in `backend/tests/Feature/OrderAndPaymentManagementTest.php` provides end-to-end verification:
- `test_order_checkout_creates_order_and_reserves_stock` (Verifies stock decrements and reservations).
- `test_order_checkout_idempotency_prevents_duplicate_charge` (Verifies `X-Idempotency-Key` caching).
- `test_order_state_machine_valid_transitions` (Verifies `confirmed` $\rightarrow$ `accepted` $\rightarrow$ `picking` $\rightarrow$ `packed`).
- `test_order_state_machine_invalid_transition_rejected` (Verifies 422 on invalid jumps).
- `test_order_cancellation_releases_reserved_stock` (Verifies available stock restoration).
- `test_payment_failure_releases_stock` (Verifies stock recovery on card decline).
- `test_full_refund_processing` (Verifies ledger updates and refund amounts).
- `test_order_item_substitution_workflow` (Verifies proposal, acceptance, and stock adjustment).
- `test_payment_webhook_signature_verification` (Verifies HMAC-SHA256 rejection and valid processing).

Total Backend Automated Test Suite: **86 Tests, 507 Assertions, 0 Failures**.
