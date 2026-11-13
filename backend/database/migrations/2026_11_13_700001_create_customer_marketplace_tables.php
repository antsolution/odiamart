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
        // 1. Promotional Coupons Table
        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('title');
            $table->string('title_or')->nullable();
            $table->text('description')->nullable();
            $table->enum('discount_type', ['fixed', 'percentage'])->default('percentage');
            $table->decimal('discount_value', 10, 2);
            $table->decimal('min_order_amount', 10, 2)->default(0.00);
            $table->decimal('max_discount_amount', 10, 2)->nullable();
            $table->timestamp('valid_from')->nullable();
            $table->timestamp('valid_to')->nullable();
            $table->integer('usage_limit')->nullable();
            $table->integer('used_count')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['code', 'is_active']);
        });

        // 2. Customer Marketplace Orders Table
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('order_number', 40)->unique();
            $table->foreignId('customer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained('store_branches')->cascadeOnDelete();
            $table->foreignId('delivery_address_id')->nullable()->constrained('user_addresses')->nullOnDelete();

            // Customer Contact & Delivery Snapshot
            $table->string('customer_name');
            $table->string('customer_phone');
            $table->json('delivery_address_snapshot');
            $table->string('delivery_pincode', 6)->index();

            // Order Lifecycle Status
            $table->enum('status', [
                'placed',
                'confirmed',
                'preparing',
                'ready_for_pickup',
                'out_for_delivery',
                'delivered',
                'cancelled'
            ])->default('placed');

            // Payment Metadata
            $table->enum('payment_method', ['cash_on_delivery', 'upi', 'card'])->default('cash_on_delivery');
            $table->enum('payment_status', ['pending', 'paid', 'failed', 'refunded'])->default('pending');
            $table->string('payment_reference')->nullable();

            // Financial Breakdown
            $table->decimal('subtotal', 10, 2);
            $table->decimal('delivery_fee', 10, 2)->default(0.00);
            $table->decimal('packaging_fee', 10, 2)->default(15.00);
            $table->decimal('tax_amount', 10, 2)->default(0.00);
            $table->decimal('discount_amount', 10, 2)->default(0.00);
            $table->string('coupon_code', 30)->nullable();
            $table->decimal('tip_amount', 10, 2)->default(0.00);
            $table->decimal('total_amount', 10, 2);

            // Quick Delivery & Security Handover
            $table->string('delivery_otp', 4);
            $table->integer('estimated_delivery_minutes')->default(30);
            $table->text('special_instructions')->nullable();
            $table->text('cancellation_reason')->nullable();

            $table->timestamp('placed_at')->useCurrent();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->index(['customer_id', 'status']);
            $table->index(['store_id', 'branch_id', 'status']);
            $table->index('order_number');
        });

        // 3. Customer Order Line Items Table
        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('store_product_id')->constrained('store_products')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('product_name');
            $table->string('product_name_or')->nullable();
            $table->string('unit', 20)->default('piece');
            $table->decimal('unit_price', 10, 2);
            $table->decimal('quantity', 10, 3);
            $table->decimal('tax_rate', 5, 2)->default(0.00);
            $table->decimal('tax_amount', 10, 2)->default(0.00);
            $table->decimal('total_amount', 10, 2);
            $table->timestamps();

            $table->index(['order_id', 'store_product_id']);
        });

        // 4. Order Status Timeline Logs Table
        Schema::create('order_status_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('status', 30);
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['order_id', 'status']);
        });

        // 5. Customer Favourites (Wishlist) Table
        Schema::create('customer_favourites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('favourable_type', ['store', 'product']);
            $table->unsignedBigInteger('favourable_id');
            $table->timestamps();

            $table->unique(['user_id', 'favourable_type', 'favourable_id']);
        });

        // 6. Customer Support Tickets Table
        Schema::create('customer_support_tickets', function (Blueprint $table) {
            $table->id();
            $table->uuid('ticket_number')->unique();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('subject');
            $table->string('category', 50)->default('order_inquiry');
            $table->text('message');
            $table->enum('status', ['open', 'in_progress', 'resolved'])->default('open');
            $table->text('resolution_notes')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('customer_support_tickets');
        Schema::dropIfExists('customer_favourites');
        Schema::dropIfExists('order_status_logs');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('coupons');
    }
};
