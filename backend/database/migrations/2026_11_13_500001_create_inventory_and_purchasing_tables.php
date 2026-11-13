<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Add physical & reserved stock cache columns to store_products
        Schema::table('store_products', function (Blueprint $table) {
            $table->decimal('physical_stock', 10, 2)->default(0.00)->after('mrp');
            $table->decimal('reserved_stock', 10, 2)->default(0.00)->after('physical_stock');
            $table->decimal('low_stock_threshold', 10, 2)->default(10.00)->after('reserved_stock');
        });

        // 2. Suppliers Table
        Schema::create('suppliers', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('store_id')->nullable()->constrained('stores')->cascadeOnDelete();
            $table->string('name'); // e.g. "OMFED Dairy Supply Depot", "ITC Eastern Hub"
            $table->string('contact_person')->nullable();
            $table->string('phone');
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->string('city')->nullable();
            $table->string('district')->nullable();
            $table->string('state')->default('Odisha');
            $table->string('pincode', 10)->nullable();
            $table->string('gstin', 15)->nullable();
            $table->string('pan_number', 10)->nullable();
            $table->string('fssai_number', 14)->nullable();
            $table->integer('payment_terms_days')->default(30);
            $table->string('bank_name')->nullable();
            $table->string('bank_account_number')->nullable();
            $table->string('bank_ifsc')->nullable();
            $table->decimal('outstanding_balance', 12, 2)->default(0.00);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['store_id', 'is_active']);
            $table->index('name');
        });

        // 3. Purchase Orders Table
        Schema::create('purchase_orders', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('po_number', 50)->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->nullOnDelete();
            $table->foreignId('supplier_id')->constrained('suppliers')->cascadeOnDelete();
            $table->enum('status', ['draft', 'submitted', 'approved', 'ordered', 'partially_received', 'received', 'cancelled'])->default('draft');
            $table->decimal('subtotal', 12, 2)->default(0.00);
            $table->decimal('tax_amount', 12, 2)->default(0.00);
            $table->decimal('grand_total', 12, 2)->default(0.00);
            $table->enum('payment_status', ['pending', 'partial', 'paid', 'waived'])->default('pending');
            $table->decimal('amount_paid', 12, 2)->default(0.00);
            $table->date('expected_delivery_date')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['store_id', 'status']);
            $table->index(['supplier_id', 'status']);
        });

        // 4. Purchase Order Items Table
        Schema::create('purchase_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_order_id')->constrained('purchase_orders')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->foreignId('store_product_id')->nullable()->constrained('store_products')->nullOnDelete();
            $table->decimal('quantity_ordered', 10, 2);
            $table->decimal('quantity_received', 10, 2)->default(0.00);
            $table->decimal('unit_cost', 10, 2);
            $table->decimal('tax_rate', 5, 2)->default(0.00);
            $table->decimal('tax_amount', 10, 2)->default(0.00);
            $table->decimal('total_cost', 12, 2);
            $table->timestamps();

            $table->index(['purchase_order_id', 'product_id']);
        });

        // 5. Goods Receipts Table (GRN)
        Schema::create('goods_receipts', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('grn_number', 50)->unique();
            $table->foreignId('purchase_order_id')->nullable()->constrained('purchase_orders')->nullOnDelete();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->nullOnDelete();
            $table->foreignId('supplier_id')->constrained('suppliers')->cascadeOnDelete();
            $table->foreignId('received_by')->constrained('users')->cascadeOnDelete();
            $table->timestamp('received_at');
            $table->string('invoice_number', 100)->nullable();
            $table->date('invoice_date')->nullable();
            $table->decimal('invoice_amount', 12, 2)->nullable();
            $table->enum('status', ['pending', 'verified', 'rejected'])->default('verified');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['store_id', 'status']);
            $table->index(['purchase_order_id', 'status']);
        });

        // 6. Goods Receipt Items Table
        Schema::create('goods_receipt_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('goods_receipt_id')->constrained('goods_receipts')->cascadeOnDelete();
            $table->foreignId('purchase_order_item_id')->nullable()->constrained('purchase_order_items')->nullOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->foreignId('store_product_id')->nullable()->constrained('store_products')->nullOnDelete();
            $table->decimal('quantity_received', 10, 2);
            $table->decimal('quantity_rejected', 10, 2)->default(0.00);
            $table->string('rejection_reason')->nullable();
            $table->decimal('unit_cost', 10, 2);
            $table->string('batch_number', 50)->nullable();
            $table->date('manufacturing_date')->nullable();
            $table->date('expiry_date')->nullable();
            $table->timestamps();

            $table->index(['goods_receipt_id', 'product_id']);
        });

        // 7. Inventory Batches Table (Batch and Expiry Tracking)
        Schema::create('inventory_batches', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->nullOnDelete();
            $table->foreignId('store_product_id')->constrained('store_products')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->foreignId('goods_receipt_id')->nullable()->constrained('goods_receipts')->nullOnDelete();
            $table->string('batch_number', 50);
            $table->decimal('quantity_received', 10, 2);
            $table->decimal('current_quantity', 10, 2);
            $table->decimal('cost_price', 10, 2);
            $table->decimal('mrp', 10, 2);
            $table->date('manufacturing_date')->nullable();
            $table->date('expiry_date')->nullable();
            $table->boolean('is_expired')->default(false);
            $table->enum('status', ['active', 'depleted', 'quarantined', 'expired'])->default('active');
            $table->timestamps();
            $table->softDeletes();

            $table->index(['store_id', 'branch_id', 'store_product_id', 'status'], 'batch_lookup_idx');
            $table->index(['expiry_date', 'is_expired']);
        });

        // 8. Stock Reservations Table (Prevent overselling during checkout)
        Schema::create('stock_reservations', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->nullOnDelete();
            $table->foreignId('store_product_id')->constrained('store_products')->cascadeOnDelete();
            $table->foreignId('batch_id')->nullable()->constrained('inventory_batches')->nullOnDelete();
            $table->decimal('quantity', 10, 2);
            $table->string('reference_type', 50); // e.g. "order", "pos_cart", "app_checkout", "stock_transfer"
            $table->string('reference_id', 100)->nullable();
            $table->enum('status', ['active', 'committed', 'released', 'expired'])->default('active');
            $table->timestamp('reserved_at');
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('released_at')->nullable();
            $table->timestamp('committed_at')->nullable();
            $table->timestamps();

            $table->index(['store_product_id', 'status']);
            $table->index(['reference_type', 'reference_id']);
            $table->index(['expires_at', 'status']);
        });

        // 9. Stock Adjustments Table (Opening, Damage, Expiry, Theft, Return)
        Schema::create('stock_adjustments', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('adjustment_number', 50)->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->nullOnDelete();
            $table->foreignId('store_product_id')->constrained('store_products')->cascadeOnDelete();
            $table->foreignId('batch_id')->nullable()->constrained('inventory_batches')->nullOnDelete();
            $table->enum('adjustment_type', [
                'opening_stock',
                'damaged',
                'expired',
                'audit_reconciliation',
                'returned_by_customer',
                'returned_to_supplier',
                'theft_or_loss',
                'correction'
            ]);
            $table->decimal('quantity_before', 10, 2);
            $table->decimal('quantity_adjusted', 10, 2); // Signed: + for additions, - for deductions
            $table->decimal('quantity_after', 10, 2);
            $table->decimal('unit_cost', 10, 2)->default(0.00);
            $table->string('reason');
            $table->foreignId('adjusted_by')->constrained('users')->cascadeOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['store_id', 'adjustment_type']);
            $table->index(['store_product_id', 'created_at']);
        });

        // 10. Inventory Movements Table (Immutable single-source-of-truth ledger)
        Schema::create('inventory_movements', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->nullOnDelete();
            $table->foreignId('store_product_id')->constrained('store_products')->cascadeOnDelete();
            $table->foreignId('batch_id')->nullable()->constrained('inventory_batches')->nullOnDelete();
            $table->enum('movement_type', [
                'purchase_in',
                'opening_stock',
                'pos_sale',
                'online_sale',
                'stock_reservation',
                'reservation_release',
                'reservation_commit',
                'adjustment_add',
                'adjustment_subtract',
                'transfer_out',
                'transfer_in',
                'customer_return',
                'supplier_return'
            ]);
            $table->decimal('quantity', 10, 2);
            $table->enum('direction', ['in', 'out']);
            $table->decimal('physical_stock_before', 10, 2);
            $table->decimal('physical_stock_after', 10, 2);
            $table->decimal('reserved_stock_before', 10, 2)->default(0.00);
            $table->decimal('reserved_stock_after', 10, 2)->default(0.00);
            $table->decimal('available_stock_before', 10, 2);
            $table->decimal('available_stock_after', 10, 2);
            $table->decimal('unit_cost', 10, 2)->default(0.00);
            $table->string('reference_type', 50)->nullable(); // e.g. "goods_receipt", "order", "pos_sale", "adjustment", "transfer"
            $table->string('reference_id', 100)->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('notes')->nullable();
            $table->timestamps();

            $table->index(['store_id', 'branch_id', 'store_product_id'], 'inv_mov_lookup_idx');
            $table->index(['movement_type', 'created_at']);
            $table->index('reference_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('inventory_movements');
        Schema::dropIfExists('stock_adjustments');
        Schema::dropIfExists('stock_reservations');
        Schema::dropIfExists('inventory_batches');
        Schema::dropIfExists('goods_receipt_items');
        Schema::dropIfExists('goods_receipts');
        Schema::dropIfExists('purchase_order_items');
        Schema::dropIfExists('purchase_orders');
        Schema::dropIfExists('suppliers');

        Schema::table('store_products', function (Blueprint $table) {
            $table->dropColumn(['physical_stock', 'reserved_stock', 'low_stock_threshold']);
        });
    }
};
