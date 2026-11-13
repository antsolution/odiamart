# OdiaMart — Inventory, Batch Tracking & Purchasing Architecture (Phase 5)

## 1. Overview & Architectural Principles

OdiaMart operates a production-oriented multi-supermarket grocery marketplace with integrated quick delivery across Odisha. A central challenge in multi-tenant grocery fulfillment is ensuring absolute stock integrity across both offline POS cashiers and online mobile app shoppers.

To eliminate overselling, phantom inventory, and stock discrepancies, OdiaMart Phase 5 establishes:
1. **Critical Stock Formula**:
   $$\text{Available Stock} = \text{Physical Stock} - \text{Reserved Stock}$$
2. **Strict Concurrency Control**:
   All stock reservations, deductions, and releases execute inside atomic database transactions (`DB::transaction`) utilizing MySQL row-level exclusive locks (`lockForUpdate()`).
3. **Unified Inventory Ledger**:
   Direct point-of-sale offline purchases and online app orders hit the identical inventory ledger. Neither sales channel operates in a silo.
4. **Immutable Movement Records**:
   Direct stock manipulation is prohibited. Every change in physical or reserved inventory requires an immutable `inventory_movements` ledger entry containing balances before, balances after, user attribution, and reference UUID.
5. **Batch & Expiry Governance**:
   Goods receipt (GRN) requires batch identification, manufacturing dates, and expiration dates. Automated triggers detect expired stock and alert managers to batches nearing expiration within 30 days.

---

## 2. Database Schema

The inventory and purchasing domain comprises 9 purpose-built database tables:

```mermaid
erDiagram
    STORES ||--o{ STORE_PRODUCTS : listings
    STORES ||--o{ SUPPLIERS : manages
    STORES ||--o{ PURCHASE_ORDERS : issues
    STORES ||--o{ INVENTORY_BATCHES : owns
    STORES ||--o{ INVENTORY_MOVEMENTS : audits
    
    STORE_PRODUCTS ||--o{ INVENTORY_BATCHES : batches
    STORE_PRODUCTS ||--o{ STOCK_RESERVATIONS : reserves
    STORE_PRODUCTS ||--o{ STOCK_ADJUSTMENTS : adjusts
    STORE_PRODUCTS ||--o{ INVENTORY_MOVEMENTS : movements
    
    SUPPLIERS ||--o{ PURCHASE_ORDERS : receives
    SUPPLIERS ||--o{ GOODS_RECEIPTS : supplies
    
    PURCHASE_ORDERS ||--|{ PURCHASE_ORDER_ITEMS : contains
    PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : fulfills
    GOODS_RECEIPTS ||--|{ GOODS_RECEIPT_ITEMS : receives
```

### Table Specifications:
- `suppliers`: Supermarket vendor directory (contact person, phone, email, address, GSTIN, payment terms days, status).
- `purchase_orders`: Supermarket PO records with lifecycle (`draft`, `issued`, `partially_received`, `received`, `cancelled`).
- `purchase_order_items`: Line items with ordered qty, received qty, unit cost, and tax rates.
- `goods_receipts`: Goods Received Notes (GRN) logging invoice number, supplier reference, and receipt timestamps.
- `goods_receipt_items`: Line items linking received quantities to generated inventory batches.
- `inventory_batches`: Per-lot tracking with batch number, mfg date, expiry date, initial qty, current qty, unit cost, and status (`active`, `exhausted`, `expired`, `damaged`, `quarantine`).
- `stock_reservations`: Real-time stock locks for active customer shopping carts and pending online orders with automatic expiration TTL (`active`, `committed`, `released`, `expired`).
- `stock_adjustments`: Formal adjustment records for write-offs (`damaged`, `expired`, `theft_loss`, `audit_shortage`, `audit_surplus`, `customer_return`, `supplier_return`).
- `inventory_movements`: Immutable double-entry inventory audit trail recording before/after balances for physical and reserved stock.
- `store_products` columns: `physical_stock`, `reserved_stock`, `low_stock_threshold`.

---

## 3. Stock Lifecycle & Concurrency Engine (`InventoryService`)

### Critical Formula Verification
```php
// Calculated atomically in InventoryService and dynamically on StoreProduct
$availableStock = max(0, $storeProduct->physical_stock - $storeProduct->reserved_stock);
```

### 1. Online Cart Reservation (`reserveStock`)
- Locks the `store_products` row using `lockForUpdate()`.
- Verifies available stock $\ge$ requested quantity. Throws exception if insufficient.
- Increments `reserved_stock` by the requested quantity.
- Generates a `stock_reservations` record with a 15-minute TTL.
- Writes an `inventory_movements` record of type `online_reservation`.

### 2. Cart Abandonment / Expiry (`releaseReservation`)
- Locks the `store_products` row.
- Decrements `reserved_stock` by the reservation quantity.
- Sets reservation status to `released`.
- Writes an `inventory_movements` record of type `reservation_release`.

### 3. Order Payment & Commitment (`commitReservation`)
- Deducts both `physical_stock` and `reserved_stock` by the committed quantity.
- If a batch ID is provided, decrements `current_quantity` on `inventory_batches`.
- Sets reservation status to `committed`.
- Writes an `inventory_movements` record of type `reservation_commit`.

### 4. Direct POS Offline Barcode Scan (`recordDirectSale`)
- Locks the `store_products` row.
- Verifies available stock $\ge$ sold quantity.
- Directly decrements `physical_stock`.
- Writes an `inventory_movements` record of type `direct_sale`.

### 5. Manual Stock Adjustments (`adjustStock`)
- Accommodates damaged, expired, stolen, or audit surplus stock.
- Re-calculates physical stock and updates `stock_status` (`in_stock`, `low_stock`, `out_of_stock`).
- Records a `stock_adjustments` row and an immutable `inventory_movements` row.

### 6. Goods Receipt / GRN Processing (`receiveGoods`)
- Matches delivery against an issued Purchase Order.
- Generates `inventory_batches` with lot numbers and expiry dates.
- Increments `physical_stock` on `store_products`.
- Marks Purchase Order as `received` once all quantities are verified.

---

## 4. API Endpoints

### Store Inventory Endpoints (`/api/v1/store/inventory`)
- `GET /api/v1/store/inventory/overview` — Supermarket KPI metrics (valuation, physical/reserved/available counts, batches).
- `GET /api/v1/store/inventory/batches` — Filterable batch ledger (`expiring_soon`, `expired`, `status`).
- `GET /api/v1/store/inventory/movements` — Complete immutable audit log of inventory movements.
- `GET /api/v1/store/inventory/low-stock` — Products below threshold.
- `POST /api/v1/store/inventory/adjust` — Create stock adjustment.
- `POST /api/v1/store/inventory/transfer` — Transfer stock between supermarket branches.

### Store Purchasing & Supplier Endpoints (`/api/v1/store`)
- `GET /api/v1/store/suppliers` / `POST /api/v1/store/suppliers` — Manage FMCG vendors.
- `GET /api/v1/store/purchase-orders` / `POST /api/v1/store/purchase-orders` — Issue POs.
- `POST /api/v1/store/purchase-orders/{id}/approve` — Approve and dispatch PO.
- `POST /api/v1/store/purchase-orders/{id}/cancel` — Cancel PO.
- `GET /api/v1/store/goods-receipts` / `POST /api/v1/store/goods-receipts` — Receive GRN & activate batches.

### Admin Governance Endpoints (`/api/v1/admin/inventory`)
- `GET /api/v1/admin/inventory/overview` — Marketplace-wide inventory valuation and unit totals.
- `GET /api/v1/admin/inventory/exception-reports` — Perishable expiry alerts (<30 days), store health status, and shrinkage write-offs.

---

## 5. Verification & Test Suite

The module is verified with an automated Pest PHP / PHPUnit feature test suite (`tests/Feature/InventoryAndPurchasingTest.php`):
- `test_critical_stock_calculation_available_equals_physical_minus_reserved`: Validates formula invariants.
- `test_stock_reservation_prevents_overselling`: Confirms exception throw when reserving beyond available stock.
- `test_valid_reservation_and_release_restores_available_stock`: Tests cart abandonment restoration.
- `test_commit_reservation_deducts_physical_and_reserved_stock`: Verifies checkout completion.
- `test_direct_pos_sale_deducts_physical_stock_and_records_movement`: Verifies unified POS offline ledger.
- `test_manual_stock_adjustment_creates_adjustment_and_movement_records`: Verifies write-offs.
- `test_store_can_register_and_manage_suppliers`: Verifies supplier CRUD.
- `test_store_can_create_and_approve_purchase_order`: Verifies PO lifecycle.
- `test_receiving_goods_via_grn_increments_batch_and_physical_stock`: Verifies GRN intake and batch creation.
- `test_batch_expiry_and_low_stock_detection`: Verifies automated alerts.
- `test_admin_can_view_marketplace_inventory_and_exception_reports`: Verifies central admin visibility.
