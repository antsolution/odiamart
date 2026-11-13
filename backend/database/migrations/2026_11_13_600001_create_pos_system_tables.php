<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for OdiaMart POS (Point-of-Sale).
     */
    public function up(): void
    {
        // 1. pos_shifts: Cashier shift tracking, cash reconciliation and daily Z-reports
        Schema::create('pos_shifts', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('store_id')->constrained('stores')->onDelete('cascade');
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->onDelete('cascade');
            $table->foreignId('cashier_user_id')->constrained('users')->onDelete('cascade');
            $table->string('shift_code')->unique(); // e.g. SHIFT-UFM-20261113-001
            
            // Cash Reconciliation
            $table->decimal('opening_cash', 12, 2)->default(0.00);
            $table->decimal('closing_cash', 12, 2)->nullable();
            $table->decimal('expected_cash', 12, 2)->nullable(); // opening_cash + total_cash_amount - total_refund_cash
            $table->decimal('cash_difference', 12, 2)->nullable(); // closing_cash - expected_cash (shortage or surplus)
            
            // Financial Summaries
            $table->decimal('total_sales_amount', 12, 2)->default(0.00);
            $table->decimal('total_tax_amount', 12, 2)->default(0.00);
            $table->decimal('total_discount_amount', 12, 2)->default(0.00);
            $table->decimal('total_cash_amount', 12, 2)->default(0.00);
            $table->decimal('total_upi_amount', 12, 2)->default(0.00);
            $table->decimal('total_card_amount', 12, 2)->default(0.00);
            $table->decimal('total_refunds_amount', 12, 2)->default(0.00);
            $table->integer('sales_count')->default(0);
            $table->integer('refunds_count')->default(0);
            
            $table->enum('status', ['open', 'closed'])->default('open');
            $table->text('opening_notes')->nullable();
            $table->text('closing_notes')->nullable();
            $table->timestamp('started_at');
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['store_id', 'status']);
            $table->index(['branch_id', 'status']);
            $table->index(['cashier_user_id', 'status']);
        });

        // 2. pos_sales: Supermarket point-of-sale transactions (Online & Offline synced)
        Schema::create('pos_sales', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('invoice_number')->unique(); // e.g. INV-UFM-20261113-0001
            $table->string('client_sale_uuid')->unique(); // Idempotency key from client Dexie DB
            $table->foreignId('store_id')->constrained('stores')->onDelete('cascade');
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->onDelete('cascade');
            $table->foreignId('pos_shift_id')->nullable()->constrained('pos_shifts')->onDelete('set null');
            $table->foreignId('cashier_user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('customer_user_id')->nullable()->constrained('users')->onDelete('set null');
            
            // Customer Details (Walk-in or registered)
            $table->string('customer_name')->nullable()->default('Walk-in Customer');
            $table->string('customer_phone')->nullable();
            
            // Financial Breakdown
            $table->decimal('subtotal', 12, 2);
            $table->enum('discount_type', ['none', 'flat', 'percentage'])->default('none');
            $table->decimal('discount_value', 12, 2)->default(0.00);
            $table->decimal('discount_amount', 12, 2)->default(0.00);
            $table->foreignId('discount_authorized_by')->nullable()->constrained('users')->onDelete('set null');
            
            // Tax Breakdown (CGST + SGST in Odisha)
            $table->decimal('tax_amount', 12, 2)->default(0.00);
            $table->decimal('cgst_amount', 12, 2)->default(0.00);
            $table->decimal('sgst_amount', 12, 2)->default(0.00);
            $table->decimal('igst_amount', 12, 2)->default(0.00);
            
            $table->decimal('rounding_adjustment', 8, 2)->default(0.00);
            $table->decimal('total_amount', 12, 2);
            
            $table->enum('payment_status', ['paid', 'partially_refunded', 'refunded'])->default('paid');
            $table->enum('sale_channel', ['pos_online', 'pos_offline_synced'])->default('pos_online');
            
            // Offline Sync & Conflict Monitoring
            $table->timestamp('synced_at')->nullable();
            $table->boolean('has_conflict')->default(false);
            $table->text('conflict_notes')->nullable();
            
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['store_id', 'created_at']);
            $table->index(['branch_id', 'created_at']);
            $table->index(['pos_shift_id']);
            $table->index(['cashier_user_id']);
            $table->index(['customer_phone']);
        });

        // 3. pos_sale_items: Line items in a sale
        Schema::create('pos_sale_items', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('pos_sale_id')->constrained('pos_sales')->onDelete('cascade');
            $table->foreignId('store_product_id')->constrained('store_products')->onDelete('cascade');
            $table->foreignId('product_id')->constrained('products')->onDelete('cascade');
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->onDelete('set null');
            $table->foreignId('batch_id')->nullable()->constrained('inventory_batches')->onDelete('set null');
            
            $table->string('product_name');
            $table->string('product_name_or')->nullable(); // Odia name
            $table->string('sku')->nullable();
            $table->string('barcode')->nullable();
            
            // Quantity (decimal to support weight-based items e.g. 1.250 kg)
            $table->decimal('quantity', 12, 3);
            $table->boolean('is_weight_based')->default(false);
            $table->string('unit')->default('piece'); // kg, g, l, ml, piece, packet
            
            $table->decimal('unit_price', 12, 2);
            $table->decimal('mrp', 12, 2);
            $table->decimal('discount_amount', 12, 2)->default(0.00);
            $table->decimal('tax_rate', 5, 2)->default(0.00); // 0, 5, 12, 18 %
            $table->decimal('tax_amount', 12, 2)->default(0.00);
            $table->decimal('total_amount', 12, 2);
            
            $table->decimal('returned_quantity', 12, 3)->default(0.000);
            $table->timestamps();

            $table->index(['pos_sale_id', 'store_product_id']);
            $table->index(['barcode']);
        });

        // 4. pos_payments: Split payments, cash tendered & transaction references
        Schema::create('pos_payments', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('pos_sale_id')->constrained('pos_sales')->onDelete('cascade');
            $table->enum('payment_method', ['cash', 'upi', 'card', 'split']);
            $table->decimal('amount', 12, 2);
            
            // Cash tendered and change returned
            $table->decimal('tendered_amount', 12, 2)->nullable();
            $table->decimal('change_returned', 12, 2)->nullable();
            
            // UPI / Card details
            $table->string('transaction_reference')->nullable(); // UPI UTR or Card Auth code
            $table->string('card_last_four', 4)->nullable();
            $table->string('card_type')->nullable(); // Visa, Mastercard, RuPay
            
            $table->enum('status', ['completed', 'refunded', 'failed'])->default('completed');
            $table->timestamps();

            $table->index(['pos_sale_id', 'payment_method']);
            $table->index(['transaction_reference']);
        });

        // 5. pos_returns: Returns & refunds against previous sales
        Schema::create('pos_returns', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('return_number')->unique(); // e.g. RET-UFM-20261113-0001
            $table->foreignId('pos_sale_id')->constrained('pos_sales')->onDelete('cascade');
            $table->foreignId('store_id')->constrained('stores')->onDelete('cascade');
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->onDelete('cascade');
            $table->foreignId('pos_shift_id')->nullable()->constrained('pos_shifts')->onDelete('set null');
            $table->foreignId('cashier_user_id')->constrained('users')->onDelete('cascade');
            
            $table->decimal('total_refund_amount', 12, 2);
            $table->enum('refund_payment_method', ['cash', 'upi', 'store_credit'])->default('cash');
            $table->text('reason');
            $table->boolean('restock_inventory')->default(true);
            $table->timestamps();

            $table->index(['store_id', 'created_at']);
            $table->index(['pos_sale_id']);
            $table->index(['return_number']);
        });

        // 6. pos_return_items: Item-level return details
        Schema::create('pos_return_items', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('pos_return_id')->constrained('pos_returns')->onDelete('cascade');
            $table->foreignId('pos_sale_item_id')->constrained('pos_sale_items')->onDelete('cascade');
            $table->foreignId('store_product_id')->constrained('store_products')->onDelete('cascade');
            $table->foreignId('batch_id')->nullable()->constrained('inventory_batches')->onDelete('set null');
            
            $table->decimal('quantity', 12, 3);
            $table->decimal('unit_price', 12, 2);
            $table->decimal('refund_amount', 12, 2);
            $table->enum('condition', ['resellable', 'damaged', 'expired'])->default('resellable');
            $table->timestamps();

            $table->index(['pos_return_id', 'store_product_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pos_return_items');
        Schema::dropIfExists('pos_returns');
        Schema::dropIfExists('pos_payments');
        Schema::dropIfExists('pos_sale_items');
        Schema::dropIfExists('pos_sales');
        Schema::dropIfExists('pos_shifts');
    }
};
