# Phase 6 — OdiaMart POS (Point-of-Sale) System

## 1. Overview & Objective

The **OdiaMart POS Terminal** (`@odiamart/app-pos`) is a high-speed, touch-and-keyboard-optimized supermarket billing application built for Odisha retail cashiers, store managers, and supermarket owners.

It bridges brick-and-mortar checkout counters with the centralized OdiaMart cloud backend, providing:
- **Zero-Downtime Offline Billing** via IndexedDB (Dexie.js) and Progressive Web App (PWA) caching.
- **Unified Inventory Ledger Integration** where in-store checkouts atomically deduct real-time inventory using Phase 5's `InventoryService`.
- **Intra-State Odisha GST Compliance** (CGST 2.5% + SGST 2.5% for standard grocery commodities, HSN code tracking).
- **Split Payment Reconciliation** across Cash, UPI (Dynamic QR / UTR), and Cards (RuPay, Visa, Mastercard).
- **Cashier Shift Float & Drawer Reconciliation** (Opening cash, expected cash calculation, variance audit, and daily Z-reports).
- **Customer Returns & Restocking Engine** with automated ledger adjustments based on return condition (`resellable`, `damaged`, `expired`).

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Frontend ["POS Frontend Terminal (React 18 + Vite + Dexie.js)"]
        UI["Touch / Keyboard POS UI (F2, F4, F8, F9, F10)"]
        Cart["Cart & Tax Calculator (CGST + SGST + Round-off)"]
        DexieDB[("IndexedDB Local Store\n- products\n- offline_sales")]
        SyncEngine["Offline Sync Engine (UUID Idempotency)"]
    end

    subgraph Backend ["Laravel 11 Backend (REST API)"]
        PosCtrl["PosController (/api/v1/pos/*)"]
        PosSvc["PosService"]
        InvSvc["InventoryService (Direct Sale & Adjustment)"]
        MySQL[("MySQL Database\n- pos_shifts\n- pos_sales\n- pos_sale_items\n- pos_payments\n- pos_returns")]
        Ledger[("Inventory Ledger\n- inventory_movements\n- stock_adjustments")]
    end

    UI --> Cart
    Cart --> DexieDB
    DexieDB --> SyncEngine
    SyncEngine -- "HTTP /api/v1/pos/sync-offline" --> PosCtrl
    UI -- "Immediate Checkout (when online)" --> PosCtrl
    PosCtrl --> PosSvc
    PosSvc --> MySQL
    PosSvc --> InvSvc
    InvSvc --> Ledger
```

---

## 3. Database Schema

The POS system introduces 6 relational tables under strict branch and store isolation:

| Table | Description | Key Columns |
| :--- | :--- | :--- |
| `pos_shifts` | Cashier drawer session | `cashier_id`, `opening_cash`, `closing_cash`, `expected_cash`, `cash_difference`, `status` |
| `pos_sales` | Master sales ledger | `invoice_number`, `client_sale_uuid`, `store_id`, `branch_id`, `shift_id`, `subtotal`, `tax_amount`, `discount_amount`, `total_amount`, `has_conflict`, `status` |
| `pos_sale_items` | Individual sale line items | `pos_sale_id`, `store_product_id`, `quantity`, `unit_price`, `discount_amount`, `tax_rate`, `tax_amount`, `total_amount` |
| `pos_payments` | Tender records (split-friendly) | `pos_sale_id`, `payment_method` (`cash`, `upi`, `card`), `amount`, `reference_number`, `tendered_amount`, `change_returned` |
| `pos_returns` | Sale returns and refunds | `pos_sale_id`, `refund_amount`, `refund_method`, `reason`, `status` |
| `pos_return_items`| Returned line items | `pos_return_id`, `pos_sale_item_id`, `quantity`, `refund_amount`, `condition` (`resellable`, `damaged`, `expired`) |

---

## 4. Offline Synchronization & Conflict Policy

### Core Principle
> **"Never claim an offline sale is synced until confirmed by the server HTTP response."**

1. **Client-Generated UUIDs**: Every offline sale receives a `crypto.randomUUID()` in the browser before hitting disk or network.
2. **Double-Submission Prevention**: The backend verifies `client_sale_uuid` against existing sales to guarantee idempotency.
3. **Stock Deficit & Conflict Resolution**:
   - In rare occurrences where an item is sold offline while online orders simultaneously depleted physical inventory, the backend does **not** fail the financial transaction.
   - It completes the sale, sets `has_conflict = 1` and `conflict_notes`, while `InventoryService::recordDirectSale` utilizes `$allowDeficit = true` to log an auditable negative delta.
   - The cashier and store manager see a prominent `⚠️ Conflict` badge in their POS status drawer for investigation.

---

## 5. Keyboard Shortcuts & Fast POS Ergonomics

| Shortcut | Action | Description |
| :--- | :--- | :--- |
| `F2` | **Focus Barcode Input** | Instantly focus the barcode scanner input field |
| `F4` | **Tender & Settle** | Open payment modal (Cash / UPI / Card / Split) |
| `F8` | **Returns & Refunds** | Search past invoice and process line item return |
| `F9` | **Shift Drawer Register** | Open new shift float or close current shift with reconciliation |
| `F10` | **Sync Offline Queue** | Manually trigger background IndexedDB sync to API |

---

## 6. Thermal Receipt Specification (80mm)

- **Header**: OdiaMart Supermarket, Branch name, Address, GSTIN, FSSAI.
- **Invoice Metadata**: Tax Invoice No, Date & Time, Cashier Name, Shift ID, Customer Phone.
- **Itemized Breakdown**: Item Description, Quantity x Unit Price, Taxable Net, GST.
- **GST Breakdown**: CGST (2.5%) + SGST (2.5%) intra-state Odisha summary.
- **Payment Method**: Cash tendered / change returned, UPI UTR ref, Card last 4.
- **Bilingual Footer**:
  > `ଓଡ଼ିଆମାର୍ଟକୁ ପୁଣି ଆସନ୍ତୁ — ଧନ୍ୟବାଦ!`
  > `Thank you for shopping with OdiaMart!`

---

## 7. Verification & Test Suite

All 11 POS test scenarios are verified in `backend/tests/Feature/PosSystemTest.php`:
1. `test_cashier_can_open_shift_with_cash_float`
2. `test_cashier_can_retrieve_branch_pos_catalog`
3. `test_cashier_can_process_complete_pos_sale_with_cash`
4. `test_pos_sale_deducts_inventory_from_unified_ledger`
5. `test_pos_sale_supports_split_payments_cash_and_upi`
6. `test_pos_sale_with_bill_discount`
7. `test_offline_sale_sync_creates_sale_idempotently`
8. `test_offline_sale_sync_detects_and_flags_stock_conflicts`
9. `test_process_sale_return_with_inventory_restock`
10. `test_process_damaged_return_does_not_restock_resellable_inventory`
11. `test_close_shift_calculates_cash_reconciliation_and_difference`
