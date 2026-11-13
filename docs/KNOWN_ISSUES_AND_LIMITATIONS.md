# OdiaMart Known Issues, Design Constraints & Enhancement Roadmap

**Document Version:** 1.0.0  
**Phase:** Phase 12 Production Readiness & Launch  
**Audience:** Engineering Team, Product Managers, Operations & Customer Support

---

## 1. Architectural Design Choices & Intentional Constraints

The following constraints are deliberate architectural decisions made to prioritize data integrity, rapid fulfillment, and merchant trust in an Indian grocery marketplace:

### 1.1 Single-Supermarket Cart Constraint
- **Constraint:** A customer cart may only contain products sourced from a single physical supermarket at any given time. Attempting to add an item from another store prompts the customer to either clear their cart or cancel.
- **Architectural Rationale:** Hyperlocal grocery orders are fulfilled within a 45–60 minute delivery SLA. Sourcing items from multiple supermarkets in a single order would require complex multi-hop rider routing, split packing, cross-docking, and double delivery fees, resulting in poor customer experience and delayed deliveries.
- **Roadmap Mitigation (Phase 13):** Implement multi-cart split checkout where a customer can place simultaneous independent sub-orders dispatched to separate supermarkets in one payment flow.

### 1.2 Store-Specific Pricing Independence
- **Constraint:** While the Master Product Catalogue provides standard names, images, Odia translations, and GST rates, selling prices and MRPs are independently owned by each supermarket branch.
- **Architectural Rationale:** Independent supermarkets in Bhubaneswar and Cuttack operate with different distributor wholesale margins, local overheads, and promotional strategies. Global price standardization would disincentivize supermarket adoption.

---

## 2. Known Technical Edge Cases & Graceful Degradation

### 2.1 Offline POS Stock Discrepancy During Extended Network Outages
- **Condition:** A POS terminal operates offline for 2+ hours and sells the remaining physical units of a fast-moving item. Concurrently, an online customer orders the same item via the marketplace.
- **Behavior:** The online order acquires a database row lock first and reserves the inventory on the central server. When the POS terminal re-establishes connectivity and syncs its offline sales queue, the physical stock drops below zero.
- **Graceful Degradation:**
  - The synchronization engine in `PosController::syncOffline` does not reject the offline customer sale (which already took place physically at the counter).
  - Instead, the transaction is recorded, and an automatic reconciliation event is generated in `stock_adjustments` with reason `'offline_pos_concurrency_variance'`.
  - A high-priority notification (`low_stock_critical`) is dispatched to the Store Manager to replenish stock or offer an online substitution.

### 2.2 Mobile Browser Geolocation Precision on Budget Android Devices
- **Condition:** On budget Android smartphones without GPS hardware lock, browser HTML5 geolocation API may fall back to cellular tower triangulation, yielding an accuracy radius of 500m to 1.5km.
- **Behavior:** The customer may initially be placed outside their exact delivery zone.
- **Graceful Degradation:**
  - The customer Marketplace UI provides an explicit "Pincode Selector" and "Address Search" modal.
  - Saved customer addresses with street name, landmark, and verified 6-digit pincode take precedence over raw GPS estimates during checkout.

### 2.3 Indian Telecom DLT SMS Carrier Latency
- **Condition:** During high-traffic festivals (e.g. Durga Puja, Raja Parba, Diwali), Indian telecom SMS gateways experience network congestion, causing SMS delivery delays of 30 to 120 seconds.
- **Graceful Degradation:**
  - The OTP login screen incorporates an active 60-second countdown timer before enabling the "Resend OTP" button.
  - In-app notification center and push notifications operate over WebSockets/FCM independently of telecom carrier SMS queues.

### 2.4 Payment Gateway Webhook Delivery Retries
- **Condition:** A temporary network timeout between the payment gateway (Razorpay/Cashfree) and the OdiaMart Nginx proxy can trigger automatic gateway webhook retries over a 24-hour backoff window.
- **Graceful Degradation:**
  - `OrderPaymentService` enforces cryptographic idempotency keys (`X-Webhook-Idempotency` and HMAC-SHA256 signature hashes).
  - Repeated deliveries of already processed payment webhooks are immediately acknowledged with `HTTP 200` without duplicating ledger entries or double-crediting settlements.

---

## 3. Regulatory & Legal Operational Caveat

> [!WARNING] Legal & Tax Compliance Advisory
> While OdiaMart's codebase incorporates GST Section 52 Tax Collected at Source (1% TCS), Consumer Protection (E-Commerce) Rules 2020 mandatory disclosures, and DPDP Act 2023 consent mechanisms, **the platform operators must obtain professional legal and chartered accountant verification** of final GSTIN registration, FSSAI state e-commerce licenses, and merchant agreements prior to initiating live financial transactions.

---

## 4. Phase 13+ Enhancement Roadmap

The following non-blocking enhancements are prioritized for subsequent development iterations following the Phase 12 pilot launch:

1. **Direct WebUSB Thermal Printer Support:** Direct raw ESC/POS binary printing from POS without triggering the browser's operating system print dialog.
2. **Machine Learning Demand Forecasting:** Historical sales modeling per supermarket branch to automate purchase order recommendations before stock-outs occur.
3. **Multi-Order Batch Dispatching:** Rider dispatch algorithm allowing a single delivery partner to collect 2 orders from neighboring stores along the same delivery corridor.
4. **Automated WhatsApp Bot Inquiries:** Conversational order tracking and FAQ responses via WhatsApp Business API webhook integrations.
5. **Customer Loyalty Points Redemptions:** In-checkout one-click redemption of accrued loyalty points against grocery order totals.
