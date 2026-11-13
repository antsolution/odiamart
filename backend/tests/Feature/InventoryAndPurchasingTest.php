<?php

namespace Tests\Feature;

use App\Models\InventoryBatch;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\StockAdjustment;
use App\Models\StockReservation;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\Supplier;
use App\Models\User;
use App\Services\InventoryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InventoryAndPurchasingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_critical_stock_calculation_available_equals_physical_minus_reserved(): void
    {
        $store = Store::where('slug', 'utkal-fresh-mart')->first();
        $sp = StoreProduct::where('store_id', $store->id)->first();

        $sp->update([
            'physical_stock' => 100.00,
            'reserved_stock' => 25.00,
            'low_stock_threshold' => 10.00,
        ]);

        $this->assertEquals(75.00, $sp->available_stock);
    }

    public function test_stock_reservation_prevents_overselling(): void
    {
        $service = app(InventoryService::class);
        $store = Store::where('slug', 'utkal-fresh-mart')->first();
        $sp = StoreProduct::where('store_id', $store->id)->first();

        $sp->update([
            'physical_stock' => 10.00,
            'reserved_stock' => 0.00,
        ]);

        // Attempting to reserve 15 when only 10 available should throw exception
        $this->expectException(\InvalidArgumentException::class);
        $this->expectExceptionMessage('Insufficient available stock');

        $service->reserveStock($sp, 15.00, 'app_checkout', 'CHK-12345');
    }

    public function test_valid_reservation_and_release_restores_available_stock(): void
    {
        $service = app(InventoryService::class);
        $store = Store::where('slug', 'utkal-fresh-mart')->first();
        $sp = StoreProduct::where('store_id', $store->id)->first();

        $sp->update([
            'physical_stock' => 50.00,
            'reserved_stock' => 0.00,
        ]);

        // 1. Reserve 20 units
        $reservation = $service->reserveStock($sp, 20.00, 'app_checkout', 'CHK-9999');
        $sp->refresh();

        $this->assertEquals(50.00, (float) $sp->physical_stock);
        $this->assertEquals(20.00, (float) $sp->reserved_stock);
        $this->assertEquals(30.00, $sp->available_stock);
        $this->assertEquals('active', $reservation->status);

        // 2. Release reservation (cart abandoned)
        $service->releaseReservation($reservation, 'Customer abandoned session');
        $sp->refresh();

        $this->assertEquals(50.00, (float) $sp->physical_stock);
        $this->assertEquals(0.00, (float) $sp->reserved_stock);
        $this->assertEquals(50.00, $sp->available_stock);
        $this->assertEquals('released', $reservation->fresh()->status);
    }

    public function test_commit_reservation_deducts_physical_and_reserved_stock(): void
    {
        $service = app(InventoryService::class);
        $store = Store::where('slug', 'utkal-fresh-mart')->first();
        $sp = StoreProduct::where('store_id', $store->id)->first();

        $sp->update([
            'physical_stock' => 40.00,
            'reserved_stock' => 0.00,
        ]);

        // 1. Reserve 15 units
        $reservation = $service->reserveStock($sp, 15.00, 'order', 'ORD-777');

        // 2. Commit reservation (order fulfilled and paid)
        $service->commitReservation($reservation, 'online_sale');
        $sp->refresh();

        $this->assertEquals(25.00, (float) $sp->physical_stock);
        $this->assertEquals(0.00, (float) $sp->reserved_stock);
        $this->assertEquals(25.00, $sp->available_stock);

        // Verify ledger entry
        $this->assertDatabaseHas('inventory_movements', [
            'store_id' => $store->id,
            'store_product_id' => $sp->id,
            'movement_type' => 'online_sale',
            'quantity' => 15.00,
            'direction' => 'out',
        ]);
    }

    public function test_direct_pos_sale_deducts_physical_stock_and_records_movement(): void
    {
        $service = app(InventoryService::class);
        $store = Store::where('slug', 'utkal-fresh-mart')->first();
        $sp = StoreProduct::where('store_id', $store->id)->first();

        $sp->update([
            'physical_stock' => 30.00,
            'reserved_stock' => 5.00,
        ]);

        // POS cashier scans barcode and sells 10 units directly
        $service->recordDirectSale($sp, 10.00, 'POS-BILL-001', 'pos_sale');
        $sp->refresh();

        $this->assertEquals(20.00, (float) $sp->physical_stock);
        $this->assertEquals(5.00, (float) $sp->reserved_stock);
        $this->assertEquals(15.00, $sp->available_stock);

        $this->assertDatabaseHas('inventory_movements', [
            'store_id' => $store->id,
            'store_product_id' => $sp->id,
            'movement_type' => 'pos_sale',
            'quantity' => 10.00,
            'direction' => 'out',
            'reference_id' => 'POS-BILL-001',
        ]);
    }

    public function test_manual_stock_adjustment_creates_adjustment_and_movement_records(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $store = Store::where('slug', 'utkal-fresh-mart')->first();
        $sp = StoreProduct::where('store_id', $store->id)->first();

        $sp->update(['physical_stock' => 50.00, 'reserved_stock' => 0.00]);

        // Store manager reports 5 packs damaged by moisture
        $response = $this->actingAs($owner)->postJson('/api/v1/store/inventory/adjust', [
            'store_product_id' => $sp->id,
            'quantity_adjusted' => -5.00,
            'adjustment_type' => 'damaged',
            'reason' => 'Water damage during cyclone rain',
            'unit_cost' => 42.50,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true);

        $sp->refresh();
        $this->assertEquals(45.00, (float) $sp->physical_stock);
        $this->assertEquals(45.00, $sp->available_stock);

        $this->assertDatabaseHas('stock_adjustments', [
            'store_id' => $store->id,
            'store_product_id' => $sp->id,
            'adjustment_type' => 'damaged',
            'quantity_adjusted' => -5.00,
        ]);

        $this->assertDatabaseHas('inventory_movements', [
            'store_id' => $store->id,
            'store_product_id' => $sp->id,
            'movement_type' => 'adjustment_subtract',
            'quantity' => 5.00,
            'direction' => 'out',
        ]);
    }

    public function test_store_can_register_and_manage_suppliers(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();

        $response = $this->actingAs($owner)->postJson('/api/v1/store/suppliers', [
            'name' => 'Kandhamal Organic Spices Federation',
            'contact_person' => 'Bishnu Charan Das',
            'phone' => '+916842251122',
            'email' => 'spices@kandhamal.org',
            'address' => 'Main Tribal Market, Phulbani',
            'city' => 'Phulbani',
            'district' => 'Kandhamal',
            'state' => 'Odisha',
            'pincode' => '762001',
            'gstin' => '21AAACK9999F1Z1',
            'payment_terms_days' => 15,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Kandhamal Organic Spices Federation');

        $list = $this->actingAs($owner)->getJson('/api/v1/store/suppliers');
        $list->assertStatus(200)
            ->assertJsonPath('success', true);
    }

    public function test_store_can_create_and_approve_purchase_order(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $supplier = Supplier::first();
        $product = Product::first();
        $sp = StoreProduct::where('product_id', $product->id)->first();

        // 1. Create Purchase Order
        $createRes = $this->actingAs($owner)->postJson('/api/v1/store/purchase-orders', [
            'supplier_id' => $supplier->id,
            'expected_delivery_date' => now()->addDays(3)->format('Y-m-d'),
            'notes' => 'Weekly staple procurement',
            'items' => [
                [
                    'product_id' => $product->id,
                    'store_product_id' => $sp->id,
                    'quantity_ordered' => 50.00,
                    'unit_cost' => 40.00,
                    'tax_rate' => 5.00,
                ],
            ],
        ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.grand_total', '2100.00'); // 50 * 40 = 2000 + 5% tax (100) = 2100

        $poId = $createRes->json('data.id');

        // 2. Approve Purchase Order
        $approveRes = $this->actingAs($owner)->postJson("/api/v1/store/purchase-orders/{$poId}/approve");
        $approveRes->assertStatus(200)
            ->assertJsonPath('data.status', 'approved');
    }

    public function test_receiving_goods_via_grn_increments_batch_and_physical_stock(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $store = Store::where('slug', 'utkal-fresh-mart')->first();
        $supplier = Supplier::first();
        $product = Product::first();
        $sp = StoreProduct::where('store_id', $store->id)->where('product_id', $product->id)->first();

        $initialPhys = (float) $sp->physical_stock;

        // Create PO
        $po = PurchaseOrder::create([
            'po_number' => 'PO-TEST-' . rand(1000, 9999),
            'store_id' => $store->id,
            'supplier_id' => $supplier->id,
            'status' => 'approved',
            'grand_total' => 1000.00,
        ]);

        $poItem = \App\Models\PurchaseOrderItem::create([
            'purchase_order_id' => $po->id,
            'product_id' => $product->id,
            'store_product_id' => $sp->id,
            'quantity_ordered' => 20.00,
            'unit_cost' => 50.00,
            'total_cost' => 1000.00,
        ]);

        // Receive GRN
        $response = $this->actingAs($owner)->postJson('/api/v1/store/goods-receipts', [
            'purchase_order_id' => $po->id,
            'invoice_number' => 'INV-SUP-9001',
            'invoice_date' => now()->format('Y-m-d'),
            'invoice_amount' => 1000.00,
            'items' => [
                [
                    'purchase_order_item_id' => $poItem->id,
                    'product_id' => $product->id,
                    'store_product_id' => $sp->id,
                    'quantity_received' => 20.00,
                    'unit_cost' => 50.00,
                    'batch_number' => 'BAT-RECEIPT-01',
                    'manufacturing_date' => now()->subDays(5)->format('Y-m-d'),
                    'expiry_date' => now()->addMonths(6)->format('Y-m-d'),
                ],
            ],
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true);

        // Verify physical stock incremented
        $sp->refresh();
        $this->assertEquals($initialPhys + 20.00, (float) $sp->physical_stock);

        // Verify batch created
        $this->assertDatabaseHas('inventory_batches', [
            'store_id' => $store->id,
            'store_product_id' => $sp->id,
            'batch_number' => 'BAT-RECEIPT-01',
            'quantity_received' => 20.00,
        ]);

        // Verify movement recorded
        $this->assertDatabaseHas('inventory_movements', [
            'store_id' => $store->id,
            'store_product_id' => $sp->id,
            'movement_type' => 'purchase_in',
            'quantity' => 20.00,
            'direction' => 'in',
        ]);
    }

    public function test_batch_expiry_and_low_stock_detection(): void
    {
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $store = Store::where('slug', 'utkal-fresh-mart')->first();

        // Check batches endpoint
        $resBatches = $this->actingAs($owner)->getJson('/api/v1/store/inventory/batches?expiring_soon=true&days=30');
        $resBatches->assertStatus(200)
            ->assertJsonPath('success', true);

        // Check low stock endpoint
        $resLowStock = $this->actingAs($owner)->getJson('/api/v1/store/inventory/low-stock');
        $resLowStock->assertStatus(200)
            ->assertJsonPath('success', true);
    }

    public function test_admin_can_view_marketplace_inventory_and_exception_reports(): void
    {
        $admin = User::where('email', 'admin@odiamart.com')->first();

        $resOverview = $this->actingAs($admin)->getJson('/api/v1/admin/inventory/overview');
        $resOverview->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'total_supermarkets',
                    'total_listed_skus',
                    'total_physical_units',
                    'total_reserved_units',
                    'total_available_units',
                    'total_marketplace_value',
                    'expiring_batches_count',
                    'out_of_stock_count',
                ],
            ]);

        $resExceptions = $this->actingAs($admin)->getJson('/api/v1/admin/inventory/exception-reports');
        $resExceptions->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'expiring_batches',
                    'store_stock_health',
                    'recent_loss_adjustments',
                ],
            ]);
    }
}
