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
        // 1. financial_accounts (Chart of Accounts)
        Schema::create('financial_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('account_code', 50)->unique();
            $table->string('account_name', 150);
            $table->enum('account_type', ['asset', 'liability', 'equity', 'revenue', 'expense']);
            $table->enum('entity_type', ['platform', 'store', 'rider', 'customer'])->default('platform');
            $table->unsignedBigInteger('entity_id')->nullable();
            $table->string('currency', 10)->default('INR');
            $table->decimal('current_balance', 14, 2)->default(0.00);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['account_type', 'is_active']);
            $table->index(['entity_type', 'entity_id']);
        });

        // 2. commission_rules
        Schema::create('commission_rules', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->enum('rate_type', ['percentage', 'fixed', 'hybrid'])->default('percentage');
            $table->decimal('commission_percentage', 5, 2)->default(0.00);
            $table->decimal('fixed_commission_amount', 10, 2)->default(0.00);
            $table->decimal('min_commission_amount', 10, 2)->nullable();
            $table->decimal('max_commission_amount', 10, 2)->nullable();
            $table->integer('priority')->default(0);
            $table->timestamp('effective_from')->useCurrent();
            $table->timestamp('effective_to')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['store_id', 'is_active']);
            $table->index(['category_id', 'is_active']);
            $table->index(['product_id', 'is_active']);
            $table->index('priority');
        });

        // 3. store_settlements
        Schema::create('store_settlements', function (Blueprint $table) {
            $table->id();
            $table->string('settlement_number', 50)->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->date('period_start');
            $table->date('period_end');
            $table->enum('status', [
                'draft',
                'pending_approval',
                'approved',
                'processing',
                'settled',
                'partially_settled',
                'cancelled',
                'disputed',
            ])->default('draft');
            $table->string('currency', 10)->default('INR');
            $table->unsignedInteger('orders_count')->default(0);
            $table->decimal('gross_order_value', 14, 2)->default(0.00);
            $table->decimal('eligible_product_sales', 14, 2)->default(0.00);
            $table->decimal('store_discount_share', 14, 2)->default(0.00);
            $table->decimal('platform_discount_share', 14, 2)->default(0.00);
            $table->decimal('commission_total', 14, 2)->default(0.00);
            $table->decimal('commission_gst', 14, 2)->default(0.00); // 18% GST on marketplace commission
            $table->decimal('delivery_fee_allocation', 14, 2)->default(0.00);
            $table->decimal('packaging_fee_total', 14, 2)->default(0.00);
            $table->decimal('refunds_total', 14, 2)->default(0.00);
            $table->decimal('adjustments_total', 14, 2)->default(0.00);
            $table->decimal('subscription_deduction', 14, 2)->default(0.00);
            $table->decimal('sponsored_deduction', 14, 2)->default(0.00);
            $table->decimal('promotional_deduction', 14, 2)->default(0.00);
            $table->decimal('net_payable_amount', 14, 2)->default(0.00);
            $table->decimal('paid_amount', 14, 2)->default(0.00);
            $table->decimal('remaining_balance', 14, 2)->default(0.00);
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('settled_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['store_id', 'status']);
            $table->index(['period_start', 'period_end']);
        });

        // 4. settlement_items
        Schema::create('settlement_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_settlement_id')->constrained('store_settlements')->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->foreignId('refund_id')->nullable()->constrained('refunds')->nullOnDelete();
            $table->foreignId('commission_rule_id')->nullable()->constrained('commission_rules')->nullOnDelete();
            $table->enum('item_type', [
                'order_sales',
                'refund_reversal',
                'commission_deduction',
                'commission_gst',
                'packaging_retention',
                'delivery_share',
                'subscription_fee',
                'sponsored_placement',
                'promotional_charge',
                'manual_adjustment',
            ]);
            $table->decimal('gross_amount', 14, 2);
            $table->decimal('commission_amount', 14, 2)->default(0.00);
            $table->decimal('commission_gst', 14, 2)->default(0.00);
            $table->decimal('net_amount', 14, 2);
            $table->string('description', 255);
            $table->json('applied_rule_snapshot')->nullable();
            $table->timestamps();

            $table->index(['store_settlement_id', 'item_type']);
        });

        // 5. payout_transactions
        Schema::create('payout_transactions', function (Blueprint $table) {
            $table->id();
            $table->string('payout_number', 50)->unique();
            $table->foreignId('store_settlement_id')->nullable()->constrained('store_settlements')->nullOnDelete();
            $table->enum('beneficiary_type', ['store', 'rider']);
            $table->unsignedBigInteger('beneficiary_id');
            $table->string('beneficiary_name', 150);
            $table->string('bank_account_name', 150);
            $table->string('bank_account_number', 50);
            $table->string('bank_ifsc', 20);
            $table->string('bank_name', 100)->nullable();
            $table->enum('payout_method', ['neft', 'rtgs', 'imps', 'upi', 'internal_test_transfer'])->default('internal_test_transfer');
            $table->decimal('amount', 14, 2);
            $table->string('currency', 10)->default('INR');
            $table->enum('status', ['pending', 'initiated', 'in_transit', 'completed', 'failed', 'reversed'])->default('pending');
            $table->string('gateway_payout_id', 100)->nullable();
            $table->string('gateway_reference', 100)->nullable();
            $table->text('failure_reason')->nullable();
            $table->foreignId('initiated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('initiated_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->json('raw_response')->nullable();
            $table->timestamps();

            $table->index(['beneficiary_type', 'beneficiary_id']);
            $table->index('status');
        });

        // 6. financial_ledger (Strict Double-Entry Immutable Ledger)
        Schema::create('financial_ledger', function (Blueprint $table) {
            $table->id();
            $table->string('entry_number', 50)->unique();
            $table->string('transaction_reference', 100)->index();
            $table->enum('source_event', [
                'order_payment',
                'order_delivered',
                'order_refunded',
                'commission_charged',
                'delivery_fee_collected',
                'rider_payout',
                'store_settlement_generated',
                'payout_completed',
                'subscription_billed',
                'sponsored_placement_billed',
                'promotional_charge_billed',
                'reversal_adjustment',
            ]);
            $table->foreignId('debit_account_id')->constrained('financial_accounts');
            $table->foreignId('credit_account_id')->constrained('financial_accounts');
            $table->decimal('amount', 14, 2);
            $table->string('currency', 10)->default('INR');
            $table->text('description');
            $table->boolean('is_reversal')->default(false);
            $table->foreignId('reversed_entry_id')->nullable()->constrained('financial_ledger')->nullOnDelete();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['debit_account_id', 'created_at']);
            $table->index(['credit_account_id', 'created_at']);
            $table->index('is_reversal');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('financial_ledger');
        Schema::dropIfExists('payout_transactions');
        Schema::dropIfExists('settlement_items');
        Schema::dropIfExists('store_settlements');
        Schema::dropIfExists('commission_rules');
        Schema::dropIfExists('financial_accounts');
    }
};
