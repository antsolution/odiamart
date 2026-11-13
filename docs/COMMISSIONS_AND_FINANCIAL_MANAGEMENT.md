# Phase 10 — OdiaMart Commissions & Financial Management

## 1. Overview & Objectives

The **OdiaMart Commissions and Financial Management System** governs marketplace economics, merchant settlements, multi-tier commission calculation, automated payouts, and enterprise double-entry accounting for hyper-local grocery operations in Odisha.

### Key Objectives & Principles:
- **Multi-Channel Revenue Streams**:
  1. **Store Commissions**: Dynamic percentage and fixed commissions deducted from gross product sales.
  2. **Delivery Charges**: Retained platform fees or allocated merchant share for delivery fulfillment.
  3. **Store Subscriptions**: Recurring periodic SaaS listing fees.
  4. **Sponsored Product Placements**: Featured search and banner listing fees.
  5. **Promotional & Marketing Charges**: Shared festival campaigns (e.g. Raja Parba, Ratha Yatra specials).
- **Hierarchical Commission Engine**:
  - Deterministic 5-level rule resolution hierarchy: **Product Rule > Category Rule > Store Rule > Store Default Rate > Platform Default (8%)**.
  - Rate modes: `percentage`, `fixed`, `hybrid` (percentage + fixed).
  - Exact rule snapshotting: captures rule ID, priority, rate type, base sales, commission amount, and 18% GST for complete audit trails.
- **Store Settlements Workflow**:
  - Transparent weekly/bi-weekly settlement cycle with clear deductions and net payable calculation.
  - Strict status lifecycle: `pending_approval` $\rightarrow$ `approved` $\rightarrow$ `settled` (or `cancelled`).
- **Immutable Double-Entry Ledger**:
  - Enterprise accounting model with 13 system accounts across Assets, Liabilities, Equity, Revenue, and Expense classes.
  - Invariant: $\sum \text{Debits} \equiv \sum \text{Credits}$ across all postings.
  - Strict immutability enforced at the database and application levels: entries cannot be updated or deleted; errors must be corrected exclusively via balanced reversal journal entries.
- **Safe Payout Transactions**:
  - Payouts are never marked as completed without a confirmed transaction reference.
  - Integrated with sandbox payout adapters for deterministic verification prior to real banking gateway connectivity.

---

## 2. Multi-Channel Marketplace Revenue Sources

```
+---------------------------------------------------------------------------------------------------+
|                                  OdiaMart Marketplace Revenue Streams                             |
+--------------------------+-----------------------+-----------------------+------------------------+
| 1. Store Commissions     | 2. Delivery Revenue   | 3. Subscriptions      | 4. Sponsored & Promo   |
| (5% - 15% on orders)     | (Platform delivery)   | (Premium store tiers) | (Featured items/ads)   |
+--------------------------+-----------------------+-----------------------+------------------------+
                                            │
                                            ▼
                        +───────────────────────────────────────+
                        |      Central Financial Ledger         |
                        |      (Immutable Double-Entry)         |
                        +───────────────────────────────────────+
```

1. **Store Commission Revenue**:
   - Primary revenue source earned on completed supermarket transactions.
   - OdiaMart acts as a marketplace facilitator, earning commission on gross product sales (excluding delivery and packaging fees).
   - In India, GST of 18% applies on marketplace commission fees (`commission_gst = commission_amount * 0.18`).
2. **Delivery Revenue**:
   - Customer-paid delivery fees credited to platform logistics accounts or split with store branches handling self-delivery.
3. **Store Subscriptions**:
   - Optional monthly or quarterly store platform fees for premier tier placement, advanced analytics, and multi-counter POS features.
4. **Sponsored Product Placements**:
   - FMCG and local brands sponsor top carousel placements, search boosts, and category hero banners.
5. **Promotional & Co-Marketing Deductions**:
   - Platform promotional campaigns where merchant co-funds promotional coupon discounts.

---

## 3. Commission Rule Resolution Hierarchy

When an order item is settled, the `CommissionEngine` traverses a strict 5-tier hierarchy to find the single most specific active rule based on current timestamps:

```mermaid
flowchart TD
    Start["Order Item Commission Evaluation"] --> CheckProduct{"1. Active Product Rule?<br/>(product_id match)"}
    CheckProduct -- Yes --> ApplyProduct["Apply Product Rule<br/>(e.g., Aashirvaad Atta 5kg: ₹20 flat)"]
    CheckProduct -- No --> CheckCat{"2. Active Category Rule?<br/>(category_id match)"}
    
    CheckCat -- Yes --> ApplyCat["Apply Category Rule<br/>(e.g., Atta & Flours: 6.0%)"]
    CheckCat -- No --> CheckStore{"3. Active Store Rule?<br/>(store_id match)"}
    
    CheckStore -- Yes --> ApplyStore["Apply Store Rule<br/>(e.g., Utkal Mart Special: 7.0%)"]
    CheckStore -- No --> CheckStoreDef{"4. Store Commission Rate?<br/>(store.commission_rate set)"}
    
    CheckStoreDef -- Yes --> ApplyStoreDef["Apply Store Profile Rate<br/>(e.g., store.commission_rate)"]
    CheckStoreDef -- No --> ApplyPlatformDef["5. Fallback: Platform Default<br/>(8.0% standard)"]

    ApplyProduct --> Snapshot["Record Rule Snapshot in Settlement Item"]
    ApplyCat --> Snapshot
    ApplyStore --> Snapshot
    ApplyStoreDef --> Snapshot
    ApplyPlatformDef --> Snapshot
```

### Rate Types:
- **`percentage`**: $\text{Commission} = \text{Item Total} \times \left(\frac{R_{\%}}{100}\right)$
- **`fixed`**: $\text{Commission} = \text{Fixed Amount}$
- **`hybrid`**: $\text{Commission} = \left(\text{Item Total} \times \frac{R_{\%}}{100}\right) + \text{Fixed Amount}$

### Rule Snapshot Audit Record:
Every `settlement_items` record stores a JSON snapshot:
```json
{
  "rule_id": 14,
  "rule_name": "Atta Category Promotional Rate",
  "priority": 70,
  "rate_type": "percentage",
  "commission_percentage": 6.0,
  "fixed_commission_amount": 0.0,
  "effective_rate_type": "category"
}
```

---

## 4. Supermarket Settlement Engine

Settlements aggregate all confirmed or delivered orders within a specified date window for a store branch.

### Formula for Net Payable Amount:
$$\begin{aligned}
\text{Net Payable} = &\; \text{Gross Product Sales} \\
&+ \text{Packaging Charges} \\
&- \text{Marketplace Commission} \\
&- \text{Commission GST (18\%)} \\
&- \text{Store-Funded Discounts} \\
&- \text{Customer Refunds Deducted} \\
&- \text{Subscription Deductions} \\
&- \text{Sponsored Product Deductions} \\
&- \text{Promotional Co-Fund Deductions} \\
&\pm \text{Manual Operational Adjustments}
\end{aligned}$$

### Settlement Lifecycle State Machine:

```mermaid
stateDiagram-v2
    [*] --> pending_approval: Batch Generated (SettlementService)
    pending_approval --> approved: Platform Finance Admin Approves
    pending_approval --> cancelled: Voided / Recalculated
    approved --> processing: Payout Transfer Initiated
    processing --> settled: Bank Gateway Confirms Payout
    processing --> failed: Bank Gateway Rejects / Invalid IFSC
    failed --> approved: Retry Payout
    settled --> [*]
```

---

## 5. Immutable Double-Entry Financial Ledger

To comply with statutory accounting requirements and prevent reconciliation discrepancies, OdiaMart maintains an immutable double-entry ledger.

### Standard Chart of Accounts:
| Code | Name | Type | Description |
|------|------|------|-------------|
| `1001` | Gateway Escrow Cash | Asset | Funds received from PG (Razorpay/Cashfree/UPI) |
| `1002` | Operating Bank Account | Asset | Platform corporate bank balance |
| `1101` | Accounts Receivable - Stores | Asset | Outstanding merchant fees & subscriptions |
| `2001` | Merchant Settlement Payable | Liability | Accrued funds owed to store partners |
| `2002` | Rider Settlement Payable | Liability | Accrued earnings owed to delivery partners |
| `2003` | Customer Refund Payable | Liability | Accrued balances pending customer return |
| `2004` | Tax Liability - GST Output | Liability | 18% GST collected on commission & services |
| `3001` | Platform Equity | Equity | Retained earnings & platform capital |
| `4001` | Marketplace Commission Revenue | Revenue | Core commissions earned on order GMV |
| `4002` | Delivery Services Revenue | Revenue | Delivery charges collected from customers |
| `4003` | Store Subscription Revenue | Revenue | Recurring SaaS listings collected |
| `4004` | Advertising & Sponsored Revenue| Revenue | Featured search and product placements |
| `5001` | Payout Gateway Processing Expense | Expense | Banking & payout gateway charges |

### Immutability & Reversal Protocol:
1. **Zero Updates / Zero Deletes**:
   - `FinancialLedger` model implements lifecycle hooks that throw a `LogicException` on any update or delete call.
2. **Double-Entry Equilibrium**:
   - Every transaction posts matching debits and credits:
     $$\sum \text{Debits} - \sum \text{Credits} = 0.00$$
3. **Reversal Entries**:
   - If an entry was booked in error or an order is refunded, a reversal entry is posted with `is_reversal = true` referencing the `reversal_for_entry_id`.
4. **Trial Balance Verification API**:
   - `/api/v1/finance/ledger/trial-balance` verifies the absolute zero-difference balance across all debits and credits in real time.

---

## 6. Payout Execution & Sandbox Transfer Gateway

OdiaMart follows a strict security policy for banking payouts:
- **No Premature Settlement Claims**: An admin clicking "Payout" creates a `payout_transactions` entry in `pending` or `processing` state. It is **never** presented as `settled` without a confirmed bank settlement reference (`bank_ref_no`).
- **Transfer Adapter (`PayoutAdapterInterface`)**:
  - `SandboxPayoutAdapter`: Generates deterministic bank references (`ODIA-BNK-XXXX`) for automated testing and staging validation.
  - Production implementations for Cashfree Payouts, RazorpayX, or ICICI Eazypay plug in seamlessly without altering business logic.

---

## 7. REST API Endpoints

The finance suite is exposed under `/api/v1/finance/*`:

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/finance/dashboard` | Aggregated GMV, net revenue, 5 revenue streams, store sales |
| `GET` | `/api/v1/finance/commission-rules` | List all active commission rules with hierarchy order |
| `POST` | `/api/v1/finance/commission-rules` | Create a new product, category, or store commission rule |
| `PUT` | `/api/v1/finance/commission-rules/{id}` | Update an existing commission rule |
| `DELETE`| `/api/v1/finance/commission-rules/{id}` | Archive/delete an existing rule |
| `GET` | `/api/v1/finance/settlements` | List store settlements with filters (store, status, dates) |
| `GET` | `/api/v1/finance/settlements/{id}` | Detailed settlement with item breakdown & rule snapshots |
| `POST` | `/api/v1/finance/settlements/generate` | Generate a new settlement batch for a store & date window |
| `POST` | `/api/v1/finance/settlements/{id}/approve` | Approve a settlement for payout execution |
| `POST` | `/api/v1/finance/settlements/{id}/payout` | Initiate bank payout transfer with gateway reference |
| `GET` | `/api/v1/finance/payouts` | List all payout transactions with banking status |
| `GET` | `/api/v1/finance/ledger` | Query the immutable double-entry journal ledger |
| `POST` | `/api/v1/finance/ledger/{id}/reverse` | Post a double-entry reversing transaction for an entry |
| `GET` | `/api/v1/finance/accounts` | Fetch the active Chart of Accounts |
| `GET` | `/api/v1/finance/ledger/trial-balance` | Verify double-entry Trial Balance ($\sum D == \sum C$) |

---

## 8. Verification & Test Suite

The test suite in `backend/tests/Feature/CommissionAndFinanceTest.php` guarantees end-to-end reliability:

```powershell
php artisan test --filter CommissionAndFinanceTest
```

### Verified Test Cases:
1. `test_commission_hierarchy_resolves_product_over_category_and_store`: Validates that product-level rules override category and store defaults.
2. `test_commission_hierarchy_falls_back_to_store_and_platform_defaults`: Validates cascading fallback when no product or category rule exists.
3. `test_store_settlement_generation_calculates_correct_net_payable`: Verifies mathematical accuracy of product sales, deductions, commission, GST, and net payable.
4. `test_store_settlement_approval_and_payout_execution`: Tests settlement approval, payout transaction creation, bank reference generation, and status progression.
5. `test_financial_ledger_enforces_immutability`: Asserts that updating or deleting ledger records directly throws `LogicException`.
6. `test_ledger_maintains_double_entry_balance_and_trial_balance_verification`: Proves that total debits equal total credits and trial balance audit passes with zero discrepancy.
7. `test_ledger_reversal_entry_posts_correct_offsetting_records`: Validates that posting a reversal creates opposing journal entries.
8. `test_finance_dashboard_aggregates_gmv_revenue_and_streams`: Tests platform GMV, commissions, delivery charges, subscriptions, and sponsored ad revenue rollups.

**Full Test Suite Run**:
- 104 tests passed
- 630 assertions
- 0 failures, 0 errors
