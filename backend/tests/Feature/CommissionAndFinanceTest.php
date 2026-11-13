<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\CommissionRule;
use App\Models\FinancialAccount;
use App\Models\FinancialLedger;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductTaxRate;
use App\Models\Refund;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\StoreSettlement;
use App\Models\User;
use App\Services\Finance\CommissionEngine;
use App\Services\Finance\FinancialLedgerService;
use App\Services\Finance\SettlementService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use LogicException;
use Tests\TestCase;

class CommissionAndFinanceTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;
    protected User $storeOwner;
    protected User $customerUser;
    protected Store $store;
    protected StoreBranch $branch;
    protected Category $category;
    protected Brand $brand;
    protected Product $product;
    protected StoreProduct $storeProduct;
    protected Order $order;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::factory()->create([
            'name' => 'Finance Admin',
            'email' => 'finance@odiamart.com',
            'phone' => '9999999999',
            'role' => 'super_admin',
        ]);

        $this->storeOwner = User::factory()->create([
            'name' => 'Pradeep Kumar',
            'email' => 'owner.utkal@odiamart.com',
            'phone' => '9861000000',
            'role' => 'store_owner',
        ]);

        $this->customerUser = User::factory()->create([
            'name' => 'Subhashree Dash',
            'email' => 'subhashree@odiamart.com',
            'phone' => '9437012345',
            'role' => 'customer',
        ]);

        $this->store = Store::create([
            'name' => 'Utkal Fresh Mart',
            'slug' => 'utkal-fresh-mart',
            'owner_name' => 'Pradeep Kumar',
            'contact_phone' => '9861000000',
            'contact_email' => 'pradeep@utkalfresh.com',
            'address' => 'Plot 142, Saheed Nagar',
            'town' => 'Bhubaneswar',
            'district' => 'Khordha',
            'state' => 'Odisha',
            'pincode' => '751007',
            'pan_number' => 'ABCDE1234F',
            'fssai_license_number' => '12024999000123',
            'fssai_expiry_date' => Carbon::now()->addYear(),
            'bank_account_name' => 'Utkal Fresh Mart',
            'bank_account_number' => '123456789012',
            'bank_ifsc' => 'SBIN0001234',
            'verification_status' => 'approved',
            'commission_rate' => 8.00, // 8% default
            'is_active' => true,
        ]);

        $this->branch = StoreBranch::create([
            'store_id' => $this->store->id,
            'name' => 'Saheed Nagar Branch',
            'branch_code' => 'UFM-001',
            'slug' => 'saheed-nagar',
            'contact_phone' => '0674-2540001',
            'contact_email' => 'branch.saheed@utkalfresh.com',
            'address_line1' => 'Plot 142, Main Road, Saheed Nagar',
            'town' => 'Bhubaneswar',
            'district' => 'Khordha',
            'state' => 'Odisha',
            'pincode' => '751007',
            'latitude' => 20.2961000,
            'longitude' => 85.8245000,
            'delivery_radius_km' => 6.0,
            'is_active' => true,
            'is_accepting_orders' => true,
            'status' => 'active',
        ]);

        $this->category = Category::create([
            'name' => 'Atta & Flours',
            'name_or' => 'ଅଟା ଓ ମଇଦା',
            'slug' => 'atta-flours',
            'is_active' => true,
        ]);

        $this->brand = Brand::create([
            'name' => 'Aashirvaad',
            'slug' => 'aashirvaad',
            'is_active' => true,
        ]);

        $taxRate = ProductTaxRate::create([
            'name' => 'GST 5%',
            'rate' => 5.00,
            'hsn_code' => '1101',
            'is_active' => true,
        ]);

        $this->product = Product::create([
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'tax_rate_id' => $taxRate->id,
            'name' => 'Aashirvaad Shudh Chakki Atta 5kg',
            'slug' => 'aashirvaad-shudh-chakki-atta-5kg',
            'sku' => 'SKU-AASH-5KG',
            'unit' => 'kg',
            'status' => 'published',
        ]);

        $this->storeProduct = StoreProduct::create([
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'selling_price' => 245.00,
            'mrp' => 275.00,
            'discount_percentage' => 10.9,
            'physical_stock' => 100,
            'reserved_stock' => 0,
            'low_stock_threshold' => 10,
            'is_available' => true,
            'is_visible' => true,
        ]);

        $this->order = Order::create([
            'order_number' => 'OM-ORD-20261113-FIN01',
            'customer_id' => $this->customerUser->id,
            'store_id' => $this->store->id,
            'branch_id' => $this->branch->id,
            'customer_name' => 'Subhashree Dash',
            'customer_phone' => '9437012345',
            'delivery_pincode' => '751007',
            'delivery_address_snapshot' => [
                'recipient_name' => 'Subhashree Dash',
                'phone_number' => '9437012345',
                'address_line1' => 'Plot 55, Saheed Nagar',
                'city' => 'Bhubaneswar',
                'pincode' => '751007',
            ],
            'status' => 'delivered',
            'order_lifecycle_status' => 'delivered',
            'payment_method' => 'upi',
            'payment_status' => 'paid',
            'subtotal' => 490.00, // 2 items of 245.00
            'delivery_fee' => 29.00,
            'packaging_fee' => 15.00,
            'tax_amount' => 24.50,
            'discount_amount' => 0.00,
            'total_amount' => 558.50,
            'delivery_otp' => '3344',
            'placed_at' => Carbon::now(),
            'confirmed_at' => Carbon::now(),
            'delivered_at' => Carbon::now(),
        ]);

        OrderItem::create([
            'order_id' => $this->order->id,
            'product_id' => $this->product->id,
            'store_product_id' => $this->storeProduct->id,
            'product_name' => 'Aashirvaad Shudh Chakki Atta 5kg',
            'unit_price' => 245.00,
            'quantity' => 2,
            'tax_rate' => 5.00,
            'tax_amount' => 24.50,
            'total_amount' => 490.00,
        ]);
    }

    public function test_commission_rule_hierarchy_resolution(): void
    {
        $engine = new CommissionEngine();
        $item = $this->order->items->first();

        // 1. Fallback: Store default commission (8%)
        $calc1 = $engine->calculateItemCommission($this->order, $item);
        $this->assertEquals(39.20, $calc1['commission']); // 8% of 490.00
        $this->assertEquals(7.06, $calc1['gst']); // 18% GST on 39.20

        // 2. Store-specific rule (7%) overrides store default
        $storeRule = CommissionRule::create([
            'name' => 'Utkal Mart Special 7%',
            'store_id' => $this->store->id,
            'rate_type' => 'percentage',
            'commission_percentage' => 7.00,
            'priority' => 10,
            'is_active' => true,
        ]);

        $calc2 = $engine->calculateItemCommission($this->order, $item);
        $this->assertEquals(34.30, $calc2['commission']); // 7% of 490.00
        $this->assertEquals('Utkal Mart Special 7%', $calc2['rule']->name);

        // 3. Category-specific rule (6%) overrides store-specific rule
        $catRule = CommissionRule::create([
            'name' => 'Atta & Flours Category Promo (6%)',
            'category_id' => $this->category->id,
            'rate_type' => 'percentage',
            'commission_percentage' => 6.00,
            'priority' => 20,
            'is_active' => true,
        ]);

        $calc3 = $engine->calculateItemCommission($this->order, $item);
        $this->assertEquals(29.40, $calc3['commission']); // 6% of 490.00
        $this->assertEquals('Atta & Flours Category Promo (6%)', $calc3['rule']->name);

        // 4. Product-specific rule (Flat ₹20.00) overrides category rule
        $prodRule = CommissionRule::create([
            'name' => 'Aashirvaad 5kg Flat ₹20',
            'product_id' => $this->product->id,
            'rate_type' => 'fixed',
            'fixed_commission_amount' => 20.00,
            'priority' => 30,
            'is_active' => true,
        ]);

        $calc4 = $engine->calculateItemCommission($this->order, $item);
        $this->assertEquals(20.00, $calc4['commission']);
        $this->assertEquals(3.60, $calc4['gst']); // 18% of 20.00
        $this->assertEquals('Aashirvaad 5kg Flat ₹20', $calc4['rule']->name);
        $this->assertArrayHasKey('rule_snapshot', $calc4);
    }

    public function test_immutable_financial_ledger_prevents_updates_and_deletions(): void
    {
        $ledgerService = new FinancialLedgerService();

        $entry = $ledgerService->recordDoubleEntry(
            'order_payment',
            'TXN-TEST-001',
            '1002-GATEWAY-ESCROW',
            '2001-STORE-PAYABLE',
            500.00,
            'Customer order payment received'
        );

        $this->assertNotNull($entry->id);
        $this->assertEquals(500.00, $entry->amount);

        // Assert direct update throws LogicException
        $this->expectException(LogicException::class);
        $entry->update(['amount' => 450.00]);
    }

    public function test_immutable_financial_ledger_prevents_deletions(): void
    {
        $ledgerService = new FinancialLedgerService();

        $entry = $ledgerService->recordDoubleEntry(
            'order_payment',
            'TXN-TEST-002',
            '1002-GATEWAY-ESCROW',
            '2001-STORE-PAYABLE',
            300.00,
            'Customer payment'
        );

        $this->expectException(LogicException::class);
        $entry->delete();
    }

    public function test_ledger_double_entry_and_trial_balance(): void
    {
        $ledgerService = new FinancialLedgerService();

        $ledgerService->recordDoubleEntry(
            'order_payment',
            'ORD-001',
            '1002-GATEWAY-ESCROW',
            '2001-STORE-PAYABLE',
            1000.00,
            'Order customer payment'
        );

        $ledgerService->recordDoubleEntry(
            'commission_charged',
            'ORD-001',
            '2001-STORE-PAYABLE',
            '4001-COMMISSION-REVENUE',
            80.00,
            'Marketplace commission fee'
        );

        $audit = $ledgerService->verifyLedgerBalance();

        $this->assertTrue($audit['is_balanced']);
        $this->assertEquals(0.00, $audit['difference']);
        $this->assertEquals(2, $audit['total_entries']);
    }

    public function test_ledger_reversal_entry(): void
    {
        $ledgerService = new FinancialLedgerService();

        $entry = $ledgerService->recordDoubleEntry(
            'subscription_billed',
            'SUB-001',
            '2001-STORE-PAYABLE',
            '4003-SUBSCRIPTION-REVENUE',
            999.00,
            'Monthly subscription billed erroneously'
        );

        $reversal = $ledgerService->recordReversal($entry, 'Billed to wrong store tier');

        $this->assertTrue($reversal->is_reversal);
        $this->assertEquals($entry->id, $reversal->reversed_entry_id);
        $this->assertEquals($entry->credit_account_id, $reversal->debit_account_id);
        $this->assertEquals($entry->debit_account_id, $reversal->credit_account_id);

        $audit = $ledgerService->verifyLedgerBalance();
        $this->assertTrue($audit['is_balanced']);
    }

    public function test_store_settlement_calculation_and_payout_execution(): void
    {
        $settlementService = new SettlementService();

        // 1. Generate store settlement
        $settlement = $settlementService->generateStoreSettlement(
            $this->store,
            Carbon::now()->subDays(7)->toDateString(),
            Carbon::now()->addDay()->toDateString(),
            $this->adminUser->id
        );

        $this->assertNotNull($settlement->id);
        $this->assertEquals(1, $settlement->orders_count);
        $this->assertEquals(558.50, $settlement->gross_order_value);
        $this->assertEquals(490.00, $settlement->eligible_product_sales);
        $this->assertEquals(15.00, $settlement->packaging_fee_total);
        $this->assertEquals(39.20, $settlement->commission_total); // 8% of 490.00
        $this->assertEquals(7.06, $settlement->commission_gst); // 18% of 39.20

        // Expected Net Payable: 490.00 (sales) + 15.00 (packaging) - 39.20 (comm) - 7.06 (gst) = 458.74
        $this->assertEquals(458.74, $settlement->net_payable_amount);
        $this->assertEquals('pending_approval', $settlement->status);

        // 2. Approve Settlement
        $approved = $settlementService->approveSettlement($settlement, $this->adminUser);
        $this->assertEquals('approved', $approved->status);
        $this->assertEquals($this->adminUser->id, $approved->approved_by);

        // 3. Initiate and Complete Payout
        $payout = $settlementService->initiatePayout($approved, $this->adminUser);

        $this->assertNotNull($payout->id);
        $this->assertEquals('completed', $payout->status);
        $this->assertEquals(458.74, $payout->amount);
        $this->assertNotNull($payout->gateway_reference);

        $approved->refresh();
        $this->assertEquals('settled', $approved->status);
        $this->assertEquals(458.74, $approved->paid_amount);
        $this->assertEquals(0.00, $approved->remaining_balance);
    }

    public function test_settlement_with_all_revenue_streams_deductions(): void
    {
        $settlementService = new SettlementService();

        $settlement = $settlementService->generateStoreSettlement(
            $this->store,
            Carbon::now()->subDays(7)->toDateString(),
            Carbon::now()->addDay()->toDateString(),
            $this->adminUser->id,
            [
                'subscription' => 100.00, // Monthly tier fee
                'sponsored_ads' => 50.00, // Search sponsor fee
                'promotions' => 25.00, // Banner promo fee
                'adjustments' => 10.00, // Credit adjustment
            ]
        );

        $this->assertEquals(100.00, $settlement->subscription_deduction);
        $this->assertEquals(50.00, $settlement->sponsored_deduction);
        $this->assertEquals(25.00, $settlement->promotional_deduction);
        $this->assertEquals(10.00, $settlement->adjustments_total);

        // Formula: 458.74 - 100 - 50 - 25 + 10 = 293.74
        $this->assertEquals(293.74, $settlement->net_payable_amount);
    }

    public function test_finance_dashboard_metrics_endpoint(): void
    {
        $settlementService = new SettlementService();
        $settlementService->generateStoreSettlement(
            $this->store,
            Carbon::now()->subDays(7)->toDateString(),
            Carbon::now()->addDay()->toDateString(),
            $this->adminUser->id
        );

        $res = $this->actingAs($this->adminUser, 'sanctum')->getJson('/api/v1/finance/dashboard');

        $res->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'data' => [
                    'total_gmv',
                    'total_revenue',
                    'revenue_sources' => [
                        'store_commissions',
                        'delivery_charges',
                        'store_subscriptions',
                        'sponsored_placements',
                        'promotional_charges',
                    ],
                    'pending_payouts',
                    'total_settled',
                    'store_sales',
                ],
            ]);

        $this->assertGreaterThan(0, $res->json('data.total_gmv'));
    }
}
