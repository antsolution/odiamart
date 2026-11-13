<?php

namespace Tests\Feature;

use App\Models\InventoryBatch;
use App\Models\InventoryMovement;
use App\Models\PosPayment;
use App\Models\PosReturn;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\StoreStaff;
use App\Models\User;
use Database\Seeders\OdiaMartSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class PosSystemTest extends TestCase
{
    use RefreshDatabase;

    protected Store $store;
    protected StoreBranch $branch;
    protected User $cashier;
    protected StoreProduct $storeProduct;
    protected StoreProduct $weightProduct;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(OdiaMartSeeder::class);

        $this->store = Store::first();
        $this->branch = StoreBranch::where('store_id', $this->store->id)->first();
        $this->cashier = User::where('email', 'cashier.utkal@odiamart.com')->first();

        // Ensure cashier staff assignment has branch_id
        StoreStaff::updateOrCreate(
            ['user_id' => $this->cashier->id],
            [
                'store_id' => $this->store->id,
                'branch_id' => $this->branch->id,
                'store_role' => 'cashier',
                'is_active' => true,
            ]
        );

        $this->storeProduct = StoreProduct::where('store_id', $this->store->id)
            ->where('physical_stock', '>', 10)
            ->firstOrFail();

        // Create or find a weight-based product (e.g. Potatoes / Rice in kg)
        $weightMaster = Product::firstOrCreate(
            ['sku' => 'POTATO-ODIA-KG'],
            [
                'category_id' => 1,
                'name' => 'Fresh Desi Potatoes',
                'name_or' => 'ତାଜା ଆଳୁ',
                'unit' => 'kg',
                'unit_value' => 1,
                'is_weight_based' => true,
                'mrp' => 30.00,
                'is_active' => true,
            ]
        );

        $this->weightProduct = StoreProduct::firstOrCreate(
            [
                'store_id' => $this->store->id,
                'product_id' => $weightMaster->id,
            ],
            [
                'branch_id' => $this->branch->id,
                'selling_price' => 28.00,
                'mrp' => 30.00,
                'physical_stock' => 100.000,
                'reserved_stock' => 0.000,
                'low_stock_threshold' => 10,
                'stock_status' => 'in_stock',
                'is_available' => true,
                'is_visible' => true,
            ]
        );
    }

    public function test_cashier_can_open_shift_with_opening_cash(): void
    {
        $response = $this->actingAs($this->cashier)
            ->postJson('/api/v1/pos/shifts/open', [
                'opening_cash' => 2000.00,
                'notes' => 'Starting morning counter shift with ₹2000 float',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'open',
                    'opening_cash' => '2000.00',
                ],
            ]);

        $this->assertDatabaseHas('pos_shifts', [
            'cashier_user_id' => $this->cashier->id,
            'status' => 'open',
            'opening_cash' => 2000.00,
        ]);
    }

    public function test_cashier_can_process_live_sale_with_cash_and_change_tendered(): void
    {
        // Open shift first
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/open', ['opening_cash' => 1000]);

        $initialStock = (float) $this->storeProduct->physical_stock;

        $response = $this->actingAs($this->cashier)
            ->postJson('/api/v1/pos/sales', [
                'client_sale_uuid' => (string) Str::uuid(),
                'customer_name' => 'Subham Jena',
                'customer_phone' => '+919876543210',
                'items' => [
                    [
                        'store_product_id' => $this->storeProduct->id,
                        'quantity' => 2,
                        'unit_price' => (float) $this->storeProduct->selling_price,
                        'tax_rate' => 5.00,
                    ],
                ],
                'payment_method' => 'cash',
                'tendered_amount' => 500.00,
            ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'payment_status' => 'paid',
                    'customer_name' => 'Subham Jena',
                ],
            ]);

        $saleData = $response->json('data');
        $this->assertNotEmpty($saleData['invoice_number']);
        $this->assertEquals(1, count($saleData['items']));
        $this->assertEquals(1, count($saleData['payments']));

        // Verify Inventory Ledger updated via Phase 5 InventoryService
        $this->storeProduct->refresh();
        $this->assertEquals($initialStock - 2, (float) $this->storeProduct->physical_stock);

        $this->assertDatabaseHas('inventory_movements', [
            'store_product_id' => $this->storeProduct->id,
            'movement_type' => 'pos_sale',
            'quantity' => 2.00,
        ]);
    }

    public function test_sale_supports_weight_based_decimal_quantities_and_gst_calculation(): void
    {
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/open', ['opening_cash' => 1000]);

        // Purchasing 2.500 kg of potatoes at ₹28.00/kg
        // Subtotal = 2.5 * 28 = 70.00
        // GST (5%) = 70 * 0.05 = 3.50 -> CGST: 1.75, SGST: 1.75
        // Total = 73.50 -> Rounded to 74.00 (with +0.50 adjustment)

        $response = $this->actingAs($this->cashier)
            ->postJson('/api/v1/pos/sales', [
                'items' => [
                    [
                        'store_product_id' => $this->weightProduct->id,
                        'quantity' => 2.500,
                        'is_weight_based' => true,
                        'unit' => 'kg',
                        'unit_price' => 28.00,
                        'tax_rate' => 5.00,
                    ],
                ],
                'payment_method' => 'cash',
                'tendered_amount' => 100.00,
            ]);

        $response->assertStatus(201);
        $data = $response->json('data');

        $this->assertEquals('70.00', $data['subtotal']);
        $this->assertEquals('3.50', $data['tax_amount']);
        $this->assertEquals('1.75', $data['cgst_amount']);
        $this->assertEquals('1.75', $data['sgst_amount']);
        $this->assertEquals('74.00', $data['total_amount']);

        $this->weightProduct->refresh();
        $this->assertEquals(97.500, (float) $this->weightProduct->physical_stock);
    }

    public function test_split_payment_with_cash_and_upi(): void
    {
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/open', ['opening_cash' => 1000]);

        $response = $this->actingAs($this->cashier)
            ->postJson('/api/v1/pos/sales', [
                'items' => [
                    [
                        'store_product_id' => $this->weightProduct->id,
                        'quantity' => 10, // 10 * 28 = 280, GST 5% = 14, Total = 294
                        'unit_price' => 28.00,
                        'tax_rate' => 5.00,
                    ],
                ],
                'payments' => [
                    [
                        'payment_method' => 'cash',
                        'amount' => 200.00,
                        'tendered_amount' => 200.00,
                    ],
                    [
                        'payment_method' => 'upi',
                        'amount' => 94.00,
                        'transaction_reference' => 'UPI987654321012',
                    ],
                ],
            ]);

        $response->assertStatus(201);
        $sale = $response->json('data');

        $this->assertEquals('294.00', $sale['total_amount']);
        $this->assertCount(2, $sale['payments']);

        $this->assertDatabaseHas('pos_payments', [
            'pos_sale_id' => $sale['id'],
            'payment_method' => 'cash',
            'amount' => 200.00,
        ]);

        $this->assertDatabaseHas('pos_payments', [
            'pos_sale_id' => $sale['id'],
            'payment_method' => 'upi',
            'amount' => 94.00,
            'transaction_reference' => 'UPI987654321012',
        ]);
    }

    public function test_discount_application_on_pos_bill(): void
    {
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/open', ['opening_cash' => 1000]);

        // 10 units at ₹28 = ₹280. Flat discount of ₹30 -> ₹250 taxable + 5% GST (₹12.50) = ₹262.50 -> ₹263.00
        $response = $this->actingAs($this->cashier)
            ->postJson('/api/v1/pos/sales', [
                'items' => [
                    [
                        'store_product_id' => $this->weightProduct->id,
                        'quantity' => 10,
                        'unit_price' => 28.00,
                        'tax_rate' => 5.00,
                    ],
                ],
                'discount_type' => 'flat',
                'discount_value' => 30.00,
                'payment_method' => 'cash',
                'tendered_amount' => 300.00,
            ]);

        $response->assertStatus(201);
        $data = $response->json('data');

        $this->assertEquals('30.00', $data['discount_amount']);
        $this->assertEquals('264.00', $data['total_amount']);
    }

    public function test_idempotent_offline_sync_prevents_duplicate_billing(): void
    {
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/open', ['opening_cash' => 1000]);

        $fixedClientUuid = (string) Str::uuid();

        $payload = [
            'sales' => [
                [
                    'client_sale_uuid' => $fixedClientUuid,
                    'customer_name' => 'Offline Shopper',
                    'items' => [
                        [
                            'store_product_id' => $this->storeProduct->id,
                            'quantity' => 1,
                            'unit_price' => 50.00,
                            'tax_rate' => 0.00,
                        ],
                    ],
                    'payment_method' => 'cash',
                ],
            ],
        ];

        // First sync call
        $firstRes = $this->actingAs($this->cashier)->postJson('/api/v1/pos/sales/sync', $payload);
        $firstRes->assertStatus(200);
        $this->assertEquals(1, $firstRes->json('data.synced_count'));

        // Second duplicate sync call with identical client_sale_uuid
        $secondRes = $this->actingAs($this->cashier)->postJson('/api/v1/pos/sales/sync', $payload);
        $secondRes->assertStatus(200);
        $this->assertEquals(1, $secondRes->json('data.synced_count'));

        // Exactly 1 record in database with that UUID
        $this->assertEquals(1, PosSale::where('client_sale_uuid', $fixedClientUuid)->count());
    }

    public function test_offline_sale_sync_detects_and_flags_stock_conflicts(): void
    {
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/open', ['opening_cash' => 1000]);

        // Force zero physical stock for a product
        $this->weightProduct->update(['physical_stock' => 0.000, 'reserved_stock' => 0.000]);

        // Sync an offline bill that was captured before local device knew stock was depleted
        $clientUuid = (string) Str::uuid();
        $payload = [
            'sales' => [
                [
                    'client_sale_uuid' => $clientUuid,
                    'customer_name' => 'Customer during outage',
                    'items' => [
                        [
                            'store_product_id' => $this->weightProduct->id,
                            'quantity' => 5.000,
                            'unit_price' => 28.00,
                        ],
                    ],
                    'payment_method' => 'cash',
                ],
            ],
        ];

        $response = $this->actingAs($this->cashier)->postJson('/api/v1/pos/sales/sync', $payload);
        $response->assertStatus(200);

        $this->assertEquals(1, $response->json('data.conflicts_count'));

        $syncedSale = PosSale::where('client_sale_uuid', $clientUuid)->firstOrFail();
        $this->assertTrue($syncedSale->has_conflict);
        $this->assertStringContainsString('Stock deficit', $syncedSale->conflict_notes);
    }

    public function test_customer_returns_and_refunds_restocks_inventory(): void
    {
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/open', ['opening_cash' => 1000]);

        // Make a sale of 4 units
        $saleRes = $this->actingAs($this->cashier)->postJson('/api/v1/pos/sales', [
            'items' => [
                [
                    'store_product_id' => $this->storeProduct->id,
                    'quantity' => 4,
                    'unit_price' => 50.00,
                    'tax_rate' => 0.00,
                ],
            ],
            'payment_method' => 'cash',
        ]);

        $saleId = $saleRes->json('data.id');
        $saleItemId = $saleRes->json('data.items.0.id');

        $stockBeforeReturn = (float) $this->storeProduct->fresh()->physical_stock;

        // Customer returns 2 units in resellable condition
        $returnRes = $this->actingAs($this->cashier)->postJson('/api/v1/pos/returns', [
            'pos_sale_id' => $saleId,
            'refund_payment_method' => 'cash',
            'reason' => 'Customer purchased excess quantity by mistake',
            'restock_inventory' => true,
            'items' => [
                [
                    'pos_sale_item_id' => $saleItemId,
                    'quantity' => 2,
                    'condition' => 'resellable',
                ],
            ],
        ]);

        $returnRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'total_refund_amount' => '100.00',
                ],
            ]);

        // Verify inventory restocked by 2 units in ledger
        $this->assertEquals($stockBeforeReturn + 2, (float) $this->storeProduct->fresh()->physical_stock);

        $this->assertDatabaseHas('pos_returns', [
            'pos_sale_id' => $saleId,
            'total_refund_amount' => 100.00,
        ]);
    }

    public function test_cashier_can_close_shift_and_generate_z_report_with_reconciliation(): void
    {
        // 1. Open shift with ₹1,000 float
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/open', ['opening_cash' => 1000.00]);

        // 2. Perform cash sale of ₹200
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/sales', [
            'items' => [
                ['store_product_id' => $this->storeProduct->id, 'quantity' => 2, 'unit_price' => 100.00, 'tax_rate' => 0],
            ],
            'payment_method' => 'cash',
            'tendered_amount' => 200.00,
        ]);

        // 3. Expected cash in drawer = ₹1,000 + ₹200 = ₹1,200
        // Cashier counts and enters ₹1,210 (₹10 surplus)
        $closeRes = $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/close', [
            'closing_cash' => 1210.00,
            'notes' => 'Shift ended with ₹10 surplus cash tips',
        ]);

        $closeRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'closed',
                    'opening_cash' => '1000.00',
                    'expected_cash' => '1200.00',
                    'closing_cash' => '1210.00',
                    'cash_difference' => '10.00',
                    'sales_count' => 1,
                ],
            ]);
    }

    public function test_daily_sales_report_aggregates_totals_and_taxes(): void
    {
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/shifts/open', ['opening_cash' => 1000]);

        // Perform sale
        $this->actingAs($this->cashier)->postJson('/api/v1/pos/sales', [
            'items' => [
                ['store_product_id' => $this->storeProduct->id, 'quantity' => 1, 'unit_price' => 100.00, 'tax_rate' => 5.00],
            ],
            'payment_method' => 'upi',
            'transaction_reference' => 'UPI1234567890',
        ]);

        $reportRes = $this->actingAs($this->cashier)->getJson('/api/v1/pos/reports/daily');

        $reportRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'sales_count' => 1,
                    'financial_summary' => [
                        'gross_sales' => 100,
                        'total_tax' => 5,
                        'net_sales' => 105,
                    ],
                    'payment_breakdown' => [
                        'upi' => 105,
                    ],
                ],
            ]);
    }

    public function test_customer_cannot_access_pos_endpoints(): void
    {
        $customer = User::where('email', 'customer@odiamart.com')->first();

        $response = $this->actingAs($customer)->getJson('/api/v1/pos/products');
        $response->assertStatus(403);
    }
}
