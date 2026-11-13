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
        // 1. Carts Table (Persistent & Guest/Customer Cart)
        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->string('session_token', 64)->nullable()->index();
            $table->foreignId('store_id')->nullable()->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->nullOnDelete();
            $table->decimal('subtotal', 10, 2)->default(0.00);
            $table->decimal('tax_amount', 10, 2)->default(0.00);
            $table->decimal('discount_amount', 10, 2)->default(0.00);
            $table->decimal('total_amount', 10, 2)->default(0.00);
            $table->string('coupon_code', 30)->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'store_id']);
        });

        // 2. Cart Items Table
        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cart_id')->constrained('carts')->cascadeOnDelete();
            $table->foreignId('store_product_id')->constrained('store_products')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->decimal('unit_price', 10, 2);
            $table->decimal('quantity', 10, 3);
            $table->decimal('tax_rate', 5, 2)->default(0.00);
            $table->decimal('tax_amount', 10, 2)->default(0.00);
            $table->decimal('total_amount', 10, 2);
            $table->timestamps();

            $table->unique(['cart_id', 'store_product_id']);
        });

        // 3. Extend Orders Table for Phase 8 Lifecycle & Rider Tracking
        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('rider_id')->nullable()->after('branch_id')->constrained('users')->nullOnDelete();
            $table->enum('order_lifecycle_status', [
                'pending_payment',
                'confirmed',
                'accepted',
                'picking',
                'packed',
                'rider_assigned',
                'picked_up',
                'out_for_delivery',
                'delivered',
                'rejected',
                'cancelled',
                'payment_failed'
            ])->default('confirmed')->after('status');

            $table->enum('refund_status', [
                'none',
                'pending',
                'partial',
                'full'
            ])->default('none')->after('payment_status');

            $table->decimal('refunded_amount', 10, 2)->default(0.00)->after('total_amount');
            $table->timestamp('accepted_at')->nullable()->after('confirmed_at');
            $table->timestamp('picking_at')->nullable()->after('accepted_at');
            $table->timestamp('packed_at')->nullable()->after('picking_at');
            $table->timestamp('rider_assigned_at')->nullable()->after('packed_at');
            $table->timestamp('picked_up_at')->nullable()->after('rider_assigned_at');
            $table->string('rejection_reason')->nullable()->after('cancellation_reason');

            $table->index('order_lifecycle_status');
            $table->index(['store_id', 'order_lifecycle_status']);
            $table->index(['rider_id', 'order_lifecycle_status']);
        });

        // 4. Order Addresses (Billing & Shipping Snapshots)
        Schema::create('order_addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->enum('address_type', ['shipping', 'billing'])->default('shipping');
            $table->string('recipient_name');
            $table->string('recipient_phone');
            $table->string('address_line1');
            $table->string('address_line2')->nullable();
            $table->string('landmark')->nullable();
            $table->string('city')->default('Bhubaneswar');
            $table->string('district')->default('Khordha');
            $table->string('state')->default('Odisha');
            $table->string('pincode', 6);
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->timestamps();

            $table->index(['order_id', 'address_type']);
        });

        // 5. Order Status History (Formal Audit State Machine)
        Schema::create('order_status_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('from_status', 40)->nullable();
            $table->string('to_status', 40);
            $table->foreignId('changed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('changed_by_role', 40)->default('system');
            $table->string('reason')->nullable();
            $table->text('notes')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['order_id', 'to_status']);
        });

        // 6. Order Cancellations Table
        Schema::create('order_cancellations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('cancelled_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('cancelled_by_role', 40)->default('customer');
            $table->string('reason_code', 50)->default('customer_request');
            $table->text('reason_description')->nullable();
            $table->boolean('refund_required')->default(false);
            $table->decimal('refund_amount', 10, 2)->default(0.00);
            $table->enum('status', ['pending', 'processed', 'declined'])->default('processed');
            $table->timestamps();

            $table->index(['order_id', 'status']);
        });

        // 7. Order Substitutions Table (In-store Out-of-Stock Picking Substitution)
        Schema::create('order_substitutions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('original_order_item_id')->constrained('order_items')->cascadeOnDelete();
            $table->foreignId('substitute_store_product_id')->constrained('store_products')->cascadeOnDelete();
            $table->string('substitute_product_name');
            $table->decimal('original_price', 10, 2);
            $table->decimal('substitute_price', 10, 2);
            $table->decimal('price_difference', 10, 2)->default(0.00);
            $table->enum('status', ['proposed', 'accepted_by_customer', 'rejected_by_customer'])->default('proposed');
            $table->foreignId('proposed_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['order_id', 'status']);
        });

        // 8. Payments Table
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('payment_number', 50)->unique();
            $table->foreignId('customer_id')->constrained('users')->cascadeOnDelete();
            $table->enum('provider', ['cod', 'manual_upi', 'simulator', 'razorpay', 'stripe'])->default('cod');
            $table->enum('method', ['cash', 'upi', 'card', 'netbanking', 'wallet'])->default('cash');
            $table->string('currency', 3)->default('INR');
            $table->decimal('amount', 10, 2);
            $table->enum('status', [
                'initiated',
                'pending',
                'authorized',
                'captured',
                'failed',
                'refunded',
                'partially_refunded'
            ])->default('initiated');
            $table->string('transaction_reference')->nullable()->index();
            $table->string('gateway_order_id')->nullable()->index();
            $table->string('gateway_payment_id')->nullable()->index();
            $table->string('failure_code', 50)->nullable();
            $table->text('failure_reason')->nullable();
            $table->timestamp('captured_at')->nullable();
            $table->timestamps();

            $table->index(['order_id', 'status']);
            $table->index(['provider', 'status']);
        });

        // 9. Payment Transactions Table (Audit trail of every gateway interaction)
        Schema::create('payment_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained('payments')->cascadeOnDelete();
            $table->enum('transaction_type', ['charge', 'authorization', 'capture', 'refund', 'void'])->default('charge');
            $table->decimal('amount', 10, 2);
            $table->enum('status', ['success', 'failed', 'pending'])->default('pending');
            $table->string('gateway_reference')->nullable();
            $table->json('raw_payload')->nullable();
            $table->text('error_details')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['payment_id', 'transaction_type', 'status']);
        });

        // 10. Refunds Table
        Schema::create('refunds', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('payment_id')->constrained('payments')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('refund_number', 50)->unique();
            $table->decimal('amount', 10, 2);
            $table->string('reason');
            $table->enum('status', ['pending', 'processed', 'failed'])->default('pending');
            $table->string('gateway_refund_id')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

            $table->index(['order_id', 'status']);
            $table->index(['payment_id', 'status']);
        });

        // 11. Refund Line Items Table
        Schema::create('refund_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('refund_id')->constrained('refunds')->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained('order_items')->cascadeOnDelete();
            $table->decimal('quantity', 10, 3);
            $table->decimal('amount', 10, 2);
            $table->enum('condition', ['resellable', 'damaged', 'missing', 'rejected_substitution'])->default('resellable');
            $table->string('reason')->nullable();
            $table->timestamps();

            $table->index(['refund_id', 'order_item_id']);
        });

        // 12. Payment Webhooks Table
        Schema::create('payment_webhooks', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 30);
            $table->string('event_type', 80);
            $table->json('payload');
            $table->string('signature')->nullable();
            $table->boolean('is_valid_signature')->default(false);
            $table->boolean('processed')->default(false);
            $table->timestamp('processed_at')->nullable();
            $table->text('error_message')->nullable();
            $table->string('idempotency_key', 64)->nullable()->unique();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['provider', 'event_type', 'processed']);
        });

        // 13. API Idempotency Keys Table (Specific for Order & Checkout double-submit prevention)
        Schema::create('api_idempotency_keys', function (Blueprint $table) {
            $table->id();
            $table->string('idempotency_key', 64)->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('endpoint');
            $table->string('request_hash', 64);
            $table->integer('response_code');
            $table->json('response_body');
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('expires_at');

            $table->index(['idempotency_key', 'request_hash']);
            $table->index('expires_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('api_idempotency_keys');
        Schema::dropIfExists('payment_webhooks');
        Schema::dropIfExists('refund_items');
        Schema::dropIfExists('refunds');
        Schema::dropIfExists('payment_transactions');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('order_substitutions');
        Schema::dropIfExists('order_cancellations');
        Schema::dropIfExists('order_status_history');
        Schema::dropIfExists('order_addresses');

        if (Schema::hasColumn('orders', 'order_lifecycle_status')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->dropForeign(['rider_id']);
                $table->dropColumn([
                    'rider_id',
                    'order_lifecycle_status',
                    'refund_status',
                    'refunded_amount',
                    'accepted_at',
                    'picking_at',
                    'packed_at',
                    'rider_assigned_at',
                    'picked_up_at',
                    'rejection_reason'
                ]);
            });
        }

        Schema::dropIfExists('cart_items');
        Schema::dropIfExists('carts');
    }
};
