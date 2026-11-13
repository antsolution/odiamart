# Phase 7 — OdiaMart Customer Marketplace & Grocery Shopping PWA

## 1. Overview & Objectives

The **OdiaMart Customer Marketplace** (`@odiamart/app-customer`) is a mobile-first, installable Progressive Web App (PWA) designed for Odisha families and households to order groceries from verified local supermarkets with a guaranteed **20–45 minute delivery SLA**.

Key capabilities:
- **Location-Based Discovery**: Automatic detection or neighborhood selector (Saheed Nagar `751007`, Patia `751024`, Khandagiri `751030`, Badambadi `753012`) filtering only approved, active supermarkets.
- **Strict Single-Supermarket Cart Policy**: Ensures all items in a single delivery batch originate from one supermarket to honor the 20–45 minute delivery promise. If a user adds an item from another store, an explicit prompt allows starting a fresh cart or retaining the current one.
- **Real-Time Inventory Guard**: Unavailable or out-of-stock items (`physical_stock - reserved_stock <= 0`) are marked unpurchasable.
- **Stock Reservation Engine**: Upon order placement, stock is reserved for 45 minutes to prevent overselling between concurrent in-store POS checkouts and online shoppers.
- **Bilingual Experience**: Instant toggle between English and native Odia (`ଓଡ଼ିଆ`), with bilingual product names, Odia categories, and Odia coupons.
- **Promotional Coupons Engine**: Percentage and fixed discount rules (e.g. `ODIAFIRST` for 10% off up to ₹100, `FESTIVE50` for flat ₹50 off).
- **Secure 4-Digit Handover Delivery OTP**: Generated upon order placement; customer provides it to the delivery partner upon physical doorstep handover.
- **Real-Time Order Tracking & Reordering**: Live 5-stage timeline tracker (`placed` -> `confirmed` -> `preparing` -> `out_for_delivery` -> `delivered`), cancellation support, and one-click reorder.

---

## 2. Architecture Diagram

```mermaid
flowchart TD
    subgraph PWA ["Customer PWA (React 18 + Vite + Tailwind + PWA Manifest)"]
        Loc["Location & Pincode Picker (751007, 751024, etc.)"]
        StoreDisc["Supermarket Discovery (Approved & Active Only)"]
        CatBrowse["Bilingual Product Catalog & Search"]
        CartRule["Single-Store Cart Guard & Replace Warning"]
        Checkout["Checkout Quote (GST + Free Delivery >= ₹500 + Coupons)"]
        LiveTrack["Live 5-Step Order Tracking & 4-Digit Handover OTP"]
    end

    subgraph Backend ["Laravel 11 Modular Monolith (/api/v1/customer/*)"]
        CustCtrl["CustomerMarketplaceController"]
        OrderSvc["CustomerOrderService"]
        InvLedger["InventoryService & Stock Reservations"]
        DB[("MySQL Database\n- orders\n- order_items\n- order_status_logs\n- coupons\n- customer_favourites\n- customer_support_tickets")]
    end

    Loc --> StoreDisc
    StoreDisc --> CatBrowse
    CatBrowse --> CartRule
    CartRule --> Checkout
    Checkout -- "POST /orders" --> CustCtrl
    CustCtrl --> OrderSvc
    OrderSvc --> InvLedger
    OrderSvc --> DB
    DB --> LiveTrack
```

---

## 3. Database Schema

The Customer Marketplace introduces 6 relational tables:

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| `coupons` | Promo codes & discounts | `code`, `discount_type`, `discount_value`, `min_order_amount`, `max_discount_amount`, `usage_limit`, `used_count`, `is_active` |
| `orders` | Master consumer order | `order_number`, `customer_id`, `store_id`, `branch_id`, `delivery_address_snapshot`, `status`, `payment_method`, `subtotal`, `delivery_fee`, `packaging_fee`, `tax_amount`, `discount_amount`, `total_amount`, `delivery_otp` |
| `order_items` | Purchased grocery items | `order_id`, `store_product_id`, `product_name`, `unit_price`, `quantity`, `tax_rate`, `tax_amount`, `total_amount` |
| `order_status_logs`| Audit timeline tracker | `order_id`, `status`, `notes`, `created_by`, `created_at` |
| `customer_favourites`| Saved stores & items | `user_id`, `favourable_type` (`store`, `product`), `favourable_id` |
| `customer_support_tickets`| Customer inquiries | `ticket_number`, `user_id`, `order_id`, `subject`, `category`, `status` |

---

## 4. Key Business Rules & Enforcements

1. **Single-Store Cart Enforcement**:
   - Products from multiple supermarkets cannot be mixed in one basket.
   - If a customer browses Store B while having items from Store A, a confirmation modal alerts the customer and offers to replace the basket or cancel.
2. **Real-Time Stock Availability**:
   - $\text{Available Stock} = \text{Physical Stock} - \text{Reserved Stock}$.
   - If available stock is 0, the item is tagged `Out of Stock` and cannot be added to the cart.
3. **Delivery Charges Policy**:
   - Orders $< ₹500$: Flat delivery charge of **₹29.00**.
   - Orders $\ge ₹500$: **FREE Quick Delivery**.
   - Packaging & Handling: Flat **₹15.00**.
4. **Doorstep Handover OTP Security**:
   - Every placed order generates a unique 4-digit numeric OTP (`delivery_otp`).
   - The delivery rider must verify this OTP with the customer at the doorstep in Phase 8 before completing delivery handover.

---

## 5. API Endpoints Reference

All endpoints are prefixed under `/api/v1/customer`:

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/stores` | Public | List approved & active supermarkets near coordinates/pincode |
| `GET` | `/stores/{slug}` | Public | Detailed supermarket profile and branch operating hours |
| `GET` | `/stores/{slug}/products` | Public | Store product catalog with stock status and category filter |
| `GET` | `/coupons` | Public | List active customer promo coupons (`ODIAFIRST`, `FESTIVE50`) |
| `POST` | `/cart/quote` | Public | Calculate live checkout quote with taxes, fees, and coupons |
| `POST` | `/orders` | Authenticated | Place customer order, reserve stock, and generate delivery OTP |
| `GET` | `/orders` | Authenticated | List customer past order history |
| `GET` | `/orders/{orderNumber}` | Authenticated | Track order lifecycle with status steps and delivery OTP |
| `POST` | `/orders/{orderNumber}/cancel` | Authenticated | Cancel order before preparation & release reserved stock |
| `POST` | `/orders/{orderNumber}/reorder` | Authenticated | Re-add available items from past order to active cart |
| `GET` | `/favourites` | Authenticated | Get saved stores and products |
| `POST` | `/favourites/toggle` | Authenticated | Toggle favorite status on store or product |
| `POST` | `/support/tickets` | Authenticated | Submit customer care inquiry ticket |

---

## 6. Automated Test Suite

Verified in `backend/tests/Feature/CustomerMarketplaceTest.php` (13 tests, 51 assertions):
- `test_customer_can_browse_approved_active_supermarkets`
- `test_unapproved_stores_are_hidden_from_customer_marketplace`
- `test_customer_can_browse_store_products_with_real_availability`
- `test_single_store_cart_validation_rejects_products_from_another_supermarket`
- `test_checkout_quote_calculation_with_gst_and_delivery_fee`
- `test_checkout_quote_applies_valid_coupon_discount`
- `test_customer_can_place_order_with_cash_on_delivery`
- `test_placing_order_fails_if_insufficient_stock`
- `test_customer_can_view_order_tracking_and_delivery_otp`
- `test_customer_can_cancel_placed_order_and_release_reserved_stock`
- `test_customer_can_prepare_reorder_from_past_order`
- `test_customer_can_toggle_favourites_and_retrieve_list`
- `test_customer_can_submit_support_ticket`
