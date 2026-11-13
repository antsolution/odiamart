# Phase 11 — OdiaMart Notifications, Analytics, Support & Marketing

## 1. Overview & Objectives

The **OdiaMart Notifications, Analytics, Customer Support & Marketing Suite** provides centralized omnichannel messaging, real-time business intelligence, threaded customer support desk, and marketing engagement tools for hyper-local grocery operations in Odisha.

```
+───────────────────────────────────────────────────────────────────────────────────────────────────+
|                                    OdiaMart Operational Nerve Center                               |
+───────────────────────────+───────────────────────────+───────────────────────────────────────────+
| 1. Omnichannel Alerts     | 2. Unified Analytics      | 3. Customer Care & Marketing              |
| • 10 Domain Events        | • Platform GMV & Revenue  | • Threaded Support Desk & Internal Notes  |
| • In-App Notifications    | • Store Performance GMV   | • Promotional Banners & Discount Coupons  |
| • FCM, SMS, WhatsApp, Mail| • POS vs Online Split     | • Verified Reviews & Loyalty Points       |
+───────────────────────────+───────────────────────────+───────────────────────────────────────────+
```

---

## 2. Omnichannel Notifications Architecture

OdiaMart implements a **provider-independent notification pipeline** (`NotificationServiceInterface`) decoupling domain event triggers from messaging gateways.

```mermaid
flowchart TD
    Event["Domain Event Trigger<br/>(e.g., Order Delivered, Low Stock)"] --> Service["NotificationService (dispatchEvent)"]
    Service --> TemplateCheck{"Custom DB Template?"}
    TemplateCheck -- Yes --> RenderDB["Render DB Template (Tokens + Odia)"]
    TemplateCheck -- No --> RenderDefault["Render Built-In Bilingual Template"]
    
    RenderDB --> Channels
    RenderDefault --> Channels

    subgraph Channels ["Channel Adapters (NotificationChannelAdapterInterface)"]
        InApp["1. DatabaseNotificationChannel<br/>(In-App Bell / Tray)"]
        FCM["2. FcmNotificationChannelAdapter<br/>(Push to Android / PWA)"]
        SMS["3. SmsNotificationChannelAdapter<br/>(DLT / Fast2SMS / MSG91)"]
        WhatsApp["4. WhatsAppNotificationChannelAdapter<br/>(Meta Cloud API)"]
        Email["5. EmailNotificationChannelAdapter<br/>(Laravel Mailer / SMTP)"]
    end
```

### Supported Domain Events (10 Types):
1. **`order_confirmed`**: Dispatched to customer on payment authorization or COD confirmation.
2. **`store_accepted_order`**: Dispatched to customer when supermarket accepts order and begins gathering items.
3. **`order_packed`**: Dispatched to customer and delivery partner when supermarket finishes packing.
4. **`rider_assigned`**: Dispatched to customer with delivery partner details (name, phone, vehicle).
5. **`order_picked_up`**: Dispatched to customer when rider confirms pickup and heads to destination.
6. **`order_delivered`**: Celebratory notification upon doorstep delivery with 4-digit OTP validation.
7. **`order_cancelled`**: Dispatched to customer and store with structured cancellation reason.
8. **`refund_status`**: Dispatched when refund is initiated or completed with amount.
9. **`low_stock_alert`**: Automated alert to store manager when physical stock falls below threshold ($\le 5$ units).
10. **`store_verification_status`**: Governance alert when supermarket documents are approved, rejected, or put under review.

### Channel Adapters:
- **`DatabaseNotificationChannel`**: Persists in-app notifications to `notifications` table with live unread badge counting, read timestamps, and JSON metadata.
- **`FcmNotificationChannelAdapter`**: Constructs Firebase HTTP v1 push notifications with Android notification priority channels and device tokens.
- **`SmsNotificationChannelAdapter`**: Standardizes Indian phone numbers (`+91`), enforces DLT template IDs, and dispatches via SMS gateway.
- **`WhatsAppNotificationChannelAdapter`**: Interfaces Meta WhatsApp Business Cloud API with structured template components and parameters.
- **`EmailNotificationChannelAdapter`**: Dispatches transactional customer and administrative emails.

---

## 3. Platform & Store Analytics

### A. Admin Platform Analytics (`AdminAnalyticsService`)
- **Gross Merchandise Value (GMV)**: Real-time sum of completed and delivered grocery orders.
- **Platform Net Revenue**: Aggregated commission earnings, delivery fees collected, store subscriptions, and sponsored brand ads.
- **Order Volume**: Live counter of orders today, completed orders, and cancellation percentages.
- **Supermarket Rankings**: Ranked list of supermarkets by GMV, completed order count, and commission contribution.
- **Delivery Fleet SLA**: Average doorstep delivery time in minutes, on-time delivery rate percentage ($\le 45$ min SLA), and active rider counts.
- **Product & Inventory Health**: Best-selling products by units and revenue, plus real-time counts of out-of-stock and low-stock items.

### B. Supermarket Store Analytics (`StoreAnalyticsService`)
- **Periodic Sales Reports**: Daily (today), weekly (last 7 days), and monthly (last 30 days) sales and order counts.
- **POS vs. Online Channels Comparison**:
  - In-Store POS: Total transaction count, counter sales revenue, and average ticket size.
  - Online Deliveries: App order volume, delivery sales revenue, and average basket size.
  - Interactive percentage split bar showing volume distribution.
- **Inventory Alerts**: Real-time list of products needing immediate replenishment.
- **Store Fulfilment SLA**: Fulfilment completion rate, cancellation rate, and average prep/picking time.

---

## 4. Customer Support Desk

The support desk (`SupportTicketController`) provides a full incident management lifecycle:

```mermaid
stateDiagram-v2
    [*] --> open: Customer Creates Ticket
    open --> in_progress: Support Agent Takes Ownership
    in_progress --> waiting_on_customer: Agent Requests Photos / Info
    waiting_on_customer --> in_progress: Customer Replies
    in_progress --> resolved: Resolution Provided (Notes Logged)
    resolved --> closed: Ticket Closed
    resolved --> open: Reopened by Customer
    closed --> [*]
```

### Key Capabilities:
- **Category & Priority**: Categorization (`order_issue`, `payment_issue`, `delivery_delay`, `damaged_item`, `missing_item`, `refund_request`, `store_issue`, `general`) with priorities (`low`, `medium`, `high`, `urgent`).
- **Threaded Conversation**: Bi-directional messaging between customers and platform support agents.
- **Internal Staff Notes**: Support staff can record internal notes (`is_internal_note = true`) that are strictly isolated and invisible to customers.
- **Satisfaction Rating**: Customers can rate resolution quality from 1 to 5 stars.

---

## 5. Marketing & Customer Engagement

### A. Promotional Banners (`Banner`)
- Placement options: `home_hero`, `category_banner`, `store_hero`, `checkout_banner`.
- Bilingual titles in English and Odia script (`title_or`).
- Deep-linking to specific supermarkets, categories, products, or external URLs.

### B. Discount Coupons & Vouchers (`Coupon`)
- Discount types: `percentage` (%) and `fixed` (₹).
- Controls: Minimum order amount, maximum discount cap, and start/expiry timestamps.
- **Per-User Limits**: Configurable usage cap per customer (`per_user_limit`) tracked in `coupon_redemptions`.

### C. Customer Favourites (`CustomerFavourite`)
- Customers can bookmark preferred supermarkets and favourite grocery items for 1-click reordering.

### D. Verified Product Reviews (`Review`)
- 1 to 5 star ratings with verified purchase badge (`verified_purchase = true` when customer bought the item in a delivered order).
- Store manager reply workflow.

### E. Loyalty Program (`LoyaltyService`)
- Automated point accrual: 1 point per ₹50 spent on delivered orders.
- Tier progression: **Bronze** $\rightarrow$ **Silver** (500 pts) $\rightarrow$ **Gold** (2,000 pts) $\rightarrow$ **Platinum** (5,000 pts).
- Checkout redemption: Points redeemed as rupee discounts (e.g. 100 points = ₹10 discount).

---

## 6. Database Schema (10 Tables)

Migration: `backend/database/migrations/2026_11_13_920001_create_notifications_and_analytics_tables.php`

1. **`notification_templates`**: Bilingual templates with variable token interpolation.
2. **`notifications`**: In-app notifications with read status and event metadata.
3. **`support_tickets`**: Customer support tickets with category, priority, and resolution tracking.
4. **`support_messages`**: Threaded messages with internal staff note isolation.
5. **`reviews`**: Product ratings, comments, verified purchase flags, and store replies.
6. **`banners`**: Promotional marketing banners with placement targets and click counters.
7. **`coupons`**: Enhanced with `store_id`, `category_id`, and `per_user_limit`.
8. **`coupon_redemptions`**: Redemption logs preventing coupon abuse.
9. **`loyalty_accounts`**: User coin balances, lifetime points, and loyalty tiers.
10. **`loyalty_transactions`**: Audit trail of earned, redeemed, expired, and bonus points.

---

## 7. REST API Endpoints

### Notifications:
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/notifications` | List user in-app notifications with unread count |
| `POST` | `/api/v1/notifications/{id}/read` | Mark specific notification as read |
| `POST` | `/api/v1/notifications/read-all` | Mark all notifications as read |
| `POST` | `/api/v1/notifications/dispatch-test` | Broadcast test notification across channels |
| `GET` | `/api/v1/notifications/templates` | List notification templates |
| `POST` | `/api/v1/notifications/templates` | Create/update notification template |

### Analytics:
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/analytics/admin/overview` | Platform overview (GMV, platform revenue, order counts) |
| `GET` | `/api/v1/analytics/admin/stores` | Supermarket performance and commission ranking |
| `GET` | `/api/v1/analytics/admin/delivery` | Delivery logistics, SLA, and active rider fleet |
| `GET` | `/api/v1/analytics/admin/products` | Top-selling items and low-stock exception alerts |
| `GET` | `/api/v1/analytics/store/{storeId}` | Store analytics: daily/weekly/monthly, POS vs online split |

### Support Desk:
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/support/tickets` | List support tickets (filtered by status/category) |
| `POST` | `/api/v1/support/tickets` | Open new support ticket |
| `GET` | `/api/v1/support/tickets/{id}` | View ticket with threaded message history |
| `POST` | `/api/v1/support/tickets/{id}/messages` | Add reply or internal staff note |
| `POST` | `/api/v1/support/tickets/{id}/assign` | Assign ticket to support agent |
| `POST` | `/api/v1/support/tickets/{id}/status` | Update ticket status (`in_progress`, `resolved`, `closed`) |
| `POST` | `/api/v1/support/tickets/{id}/rate` | Customer satisfaction rating (1–5) |

### Marketing:
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/marketing/banners` | Fetch active promotional banners by placement |
| `POST` | `/api/v1/marketing/banners` | Create promotional banner (Admin) |
| `GET` | `/api/v1/marketing/coupons` | List active coupons |
| `POST` | `/api/v1/marketing/coupons/validate` | Validate coupon for cart subtotal & customer |
| `GET` | `/api/v1/marketing/favourites` | Get customer bookmarked stores and products |
| `POST` | `/api/v1/marketing/favourites/toggle` | Toggle favourite for supermarket or product |
| `GET` | `/api/v1/marketing/reviews/product/{id}` | Fetch approved product reviews & average score |
| `POST` | `/api/v1/marketing/reviews` | Submit product review (with verified purchase flag) |
| `GET` | `/api/v1/marketing/loyalty` | Get loyalty points balance, tier, and transaction history |
| `POST` | `/api/v1/marketing/loyalty/redeem` | Redeem loyalty points for checkout discount |

---

## 8. Verification & Test Suite

Automated feature test file: [NotificationAndAnalyticsTest.php](file:///c:/Users/ADMIN/Documents/OdiaMart/backend/tests/Feature/NotificationAndAnalyticsTest.php)

```powershell
php artisan test --filter NotificationAndAnalyticsTest
```

### Verified Test Cases:
1. `test_notification_service_dispatches_events_across_channels`: Validates dispatching across `in_app`, `fcm`, `sms`, `whatsapp`, and `email`.
2. `test_in_app_notification_retrieval_and_read_status`: Verifies unread count, listing, and marking read.
3. `test_admin_analytics_aggregates_gmv_revenue_and_counts`: Verifies GMV aggregation, revenue calculation, and ranking.
4. `test_store_analytics_reports_sales_inventory_and_pos_split`: Verifies POS vs online channel metrics and low stock alerts.
5. `test_support_ticket_creation_and_threaded_messaging`: Verifies ticket opening, customer replies, and internal notes hiding from customers.
6. `test_support_ticket_resolution_and_customer_rating`: Verifies ticket resolution and customer satisfaction ratings.
7. `test_coupon_validation_and_per_user_limit`: Verifies code validation, discount calculations, and per-user limits.
8. `test_promotional_banners_and_customer_favourites`: Verifies banner placement queries and bookmarking.
9. `test_product_reviews_and_verified_purchase_tag`: Verifies verified purchase tagging, review submission, and store replies.
10. `test_loyalty_points_earning_and_redemption`: Verifies points accrual, tier upgrades, and checkout point deductions.

**Full Test Suite Run**:
- 114 tests passed
- 697 assertions
- 0 failures, 0 errors
