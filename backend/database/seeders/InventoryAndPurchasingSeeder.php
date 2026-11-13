<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\GoodsReceipt;
use App\Models\GoodsReceiptItem;
use App\Models\InventoryBatch;
use App\Models\InventoryMovement;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Seeder;

class InventoryAndPurchasingSeeder extends Seeder
{
    public function run(): void
    {
        $utkal = Store::where('slug', 'utkal-fresh-mart')->first();
        $kalinga = Store::where('slug', 'kalinga-mega-bazaar')->first();
        $owner = User::where('email', 'owner.utkal@odiamart.com')->first() ?? User::first();

        if (!$utkal) {
            return;
        }

        // 1. Regional Odisha Suppliers
        $omfedSupplier = Supplier::firstOrCreate(
            ['phone' => '+916742300123'],
            [
                'store_id' => $utkal->id,
                'name' => 'OMFED Dairy Supply Depot',
                'contact_person' => 'Debendra Sahoo',
                'email' => 'distribution@omfed.coop',
                'address' => 'Plot 45, Chandrasekharpur Industrial Estate',
                'city' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751024',
                'gstin' => '21AAACU9876D1Z2',
                'fssai_number' => '12022001000555',
                'payment_terms_days' => 15,
                'bank_name' => 'State Bank of India',
                'bank_account_number' => '30192837461',
                'bank_ifsc' => 'SBIN0007890',
                'is_active' => true,
            ]
        );

        $itcSupplier = Supplier::firstOrCreate(
            ['phone' => '+916742581234'],
            [
                'store_id' => $utkal->id,
                'name' => 'ITC Eastern Distribution Hub',
                'contact_person' => 'Ramesh Chandra Panda',
                'email' => 'sales.odisha@itc.in',
                'address' => 'Plot 108, Rasulgarh Commercial Complex',
                'city' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751010',
                'gstin' => '21AAACI1234E1Z8',
                'payment_terms_days' => 30,
                'is_active' => true,
            ]
        );

        $tribalSupplier = Supplier::firstOrCreate(
            ['phone' => '+916852250100'],
            [
                'store_id' => $utkal->id,
                'name' => 'Koraput Tribal Agro Producer Co.',
                'contact_person' => 'Sujata Muduli',
                'email' => 'agro@koraputtribal.org',
                'address' => 'Tribal Development Complex, Semiliguda',
                'city' => 'Koraput',
                'district' => 'Koraput',
                'state' => 'Odisha',
                'pincode' => '764036',
                'payment_terms_days' => 21,
                'is_active' => true,
            ]
        );

        // 2. Initialize Stock on Utkal Fresh Mart Products
        $utkalProducts = StoreProduct::where('store_id', $utkal->id)->with('product')->get();

        foreach ($utkalProducts as $sp) {
            $initialQty = 120.00;
            $reservedQty = 10.00;
            $costPrice = round((float) $sp->selling_price * 0.78, 2);

            // Update Store Product
            $sp->update([
                'physical_stock' => $initialQty,
                'reserved_stock' => $reservedQty,
                'low_stock_threshold' => 15.00,
                'stock_status' => 'in_stock',
                'is_available' => true,
                'is_visible' => true,
            ]);

            // Create Batch
            $batch = InventoryBatch::firstOrCreate(
                [
                    'store_id' => $utkal->id,
                    'store_product_id' => $sp->id,
                    'batch_number' => 'BAT-' . date('Ym') . '-UFM' . $sp->id,
                ],
                [
                    'branch_id' => $sp->branch_id,
                    'product_id' => $sp->product_id,
                    'product_variant_id' => $sp->product_variant_id,
                    'quantity_received' => $initialQty,
                    'current_quantity' => $initialQty,
                    'cost_price' => $costPrice,
                    'mrp' => $sp->mrp,
                    'manufacturing_date' => now()->subDays(15),
                    'expiry_date' => str_contains(strtolower($sp->product->name), 'milk') ? now()->addDays(2) : now()->addMonths(8),
                    'is_expired' => false,
                    'status' => 'active',
                ]
            );

            // Create Opening Stock Movement Entry
            InventoryMovement::firstOrCreate(
                [
                    'store_id' => $utkal->id,
                    'store_product_id' => $sp->id,
                    'movement_type' => 'opening_stock',
                ],
                [
                    'branch_id' => $sp->branch_id,
                    'batch_id' => $batch->id,
                    'quantity' => $initialQty,
                    'direction' => 'in',
                    'physical_stock_before' => 0.00,
                    'physical_stock_after' => $initialQty,
                    'reserved_stock_before' => 0.00,
                    'reserved_stock_after' => 0.00,
                    'available_stock_before' => 0.00,
                    'available_stock_after' => $initialQty,
                    'unit_cost' => $costPrice,
                    'reference_type' => 'initial_setup',
                    'reference_id' => 'INIT-2026-001',
                    'user_id' => $owner?->id,
                    'notes' => 'Opening stock audit count verified',
                ]
            );
        }

        // 3. Purchase Order & Received GRN for Utkal Fresh Mart
        $firstSp = $utkalProducts->first();
        if ($firstSp) {
            $po = PurchaseOrder::firstOrCreate(
                ['po_number' => 'PO-202611-0001'],
                [
                    'store_id' => $utkal->id,
                    'branch_id' => $firstSp->branch_id,
                    'supplier_id' => $itcSupplier->id,
                    'status' => 'received',
                    'subtotal' => 4500.00,
                    'tax_amount' => 225.00,
                    'grand_total' => 4725.00,
                    'payment_status' => 'paid',
                    'amount_paid' => 4725.00,
                    'expected_delivery_date' => now()->addDays(2),
                    'notes' => 'Priority supply for weekly wholesale replenishment',
                    'created_by' => $owner?->id,
                    'approved_by' => $owner?->id,
                    'approved_at' => now()->subDays(1),
                ]
            );

            $poItem = PurchaseOrderItem::firstOrCreate(
                ['purchase_order_id' => $po->id, 'product_id' => $firstSp->product_id],
                [
                    'product_variant_id' => $firstSp->product_variant_id,
                    'store_product_id' => $firstSp->id,
                    'quantity_ordered' => 100.00,
                    'quantity_received' => 100.00,
                    'unit_cost' => 45.00,
                    'tax_rate' => 5.00,
                    'tax_amount' => 225.00,
                    'total_cost' => 4725.00,
                ]
            );

            $grn = GoodsReceipt::firstOrCreate(
                ['grn_number' => 'GRN-202611-0001'],
                [
                    'purchase_order_id' => $po->id,
                    'store_id' => $utkal->id,
                    'branch_id' => $firstSp->branch_id,
                    'supplier_id' => $itcSupplier->id,
                    'received_by' => $owner->id,
                    'received_at' => now(),
                    'invoice_number' => 'ITC-INV-8921',
                    'invoice_date' => now()->subDay(),
                    'invoice_amount' => 4725.00,
                    'status' => 'verified',
                    'notes' => 'Challan verified and stock loaded into rack',
                ]
            );

            GoodsReceiptItem::firstOrCreate(
                ['goods_receipt_id' => $grn->id, 'product_id' => $firstSp->product_id],
                [
                    'purchase_order_item_id' => $poItem->id,
                    'product_variant_id' => $firstSp->product_variant_id,
                    'store_product_id' => $firstSp->id,
                    'quantity_received' => 100.00,
                    'quantity_rejected' => 0.00,
                    'unit_cost' => 45.00,
                    'batch_number' => 'BAT-ITC-202611',
                    'manufacturing_date' => now()->subDays(10),
                    'expiry_date' => now()->addMonths(9),
                ]
            );
        }

        AuditLog::record('inventory.seeded', null, null, ['status' => 'success']);
    }
}
