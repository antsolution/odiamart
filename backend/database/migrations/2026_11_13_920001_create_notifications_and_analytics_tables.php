<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for Phase 11: Notifications, Analytics, Support, and Marketing.
     */
    public function up(): void
    {
        // 1. Notification Templates Table
        Schema::create('notification_templates', function (Blueprint $table) {
            $table->id();
            $table->string('event_type', 50); // e.g. order_confirmed, order_delivered, low_stock_alert
            $table->enum('channel', ['in_app', 'fcm', 'sms', 'whatsapp', 'email'])->default('in_app');
            $table->string('title_en');
            $table->string('title_or')->nullable(); // Odia script
            $table->text('body_en');
            $table->text('body_or')->nullable(); // Odia script
            $table->json('variables')->nullable(); // ['order_number', 'amount', 'store_name']
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['event_type', 'channel']);
            $table->index(['event_type', 'is_active']);
        });

        // 2. Notifications Table
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('notifiable_type')->default('App\\Models\\User');
            $table->unsignedBigInteger('notifiable_id')->nullable();
            $table->string('event_type', 50);
            $table->enum('channel', ['in_app', 'fcm', 'sms', 'whatsapp', 'email'])->default('in_app');
            $table->string('title');
            $table->string('title_or')->nullable();
            $table->text('body');
            $table->text('body_or')->nullable();
            $table->json('data')->nullable(); // metadata payload (e.g. order_id, store_id)
            $table->enum('status', ['queued', 'sent', 'delivered', 'read', 'failed'])->default('sent');
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'read_at']);
            $table->index(['event_type', 'created_at']);
        });

        // 3. Support Tickets Table
        Schema::create('support_tickets', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_number', 40)->unique();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->string('subject');
            $table->enum('category', [
                'order_issue',
                'payment_issue',
                'delivery_delay',
                'damaged_item',
                'missing_item',
                'refund_request',
                'store_issue',
                'general'
            ])->default('general');
            $table->enum('priority', ['low', 'medium', 'high', 'urgent'])->default('medium');
            $table->enum('status', ['open', 'in_progress', 'waiting_on_customer', 'resolved', 'closed'])->default('open');
            $table->text('resolution_notes')->nullable();
            $table->tinyInteger('satisfaction_rating')->nullable(); // 1 to 5
            $table->timestamp('resolved_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index(['assigned_to', 'status']);
            $table->index('status');
        });

        // 4. Support Messages Table
        Schema::create('support_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('support_ticket_id')->constrained('support_tickets')->cascadeOnDelete();
            $table->foreignId('sender_id')->constrained('users')->cascadeOnDelete();
            $table->enum('sender_type', ['customer', 'agent', 'system'])->default('customer');
            $table->text('message');
            $table->json('attachments')->nullable(); // list of image/document URLs
            $table->boolean('is_internal_note')->default(false); // only visible to staff
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['support_ticket_id', 'created_at']);
        });

        // 5. Product Reviews & Ratings Table
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->tinyInteger('rating'); // 1 to 5
            $table->string('title')->nullable();
            $table->text('comment');
            $table->json('images')->nullable();
            $table->boolean('verified_purchase')->default(false);
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('approved');
            $table->text('store_reply')->nullable();
            $table->timestamp('replied_at')->nullable();
            $table->integer('helpful_count')->default(0);
            $table->timestamps();

            $table->index(['product_id', 'status', 'rating']);
            $table->index(['store_id', 'status']);
            $table->index(['user_id', 'product_id']);
        });

        // 6. Banners Table (Hero, category, store promotions)
        Schema::create('banners', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('title_or')->nullable();
            $table->string('image_url');
            $table->string('link_url')->nullable();
            $table->enum('link_type', ['store', 'category', 'product', 'external', 'none'])->default('none');
            $table->unsignedBigInteger('link_id')->nullable();
            $table->enum('placement', ['home_hero', 'category_banner', 'store_hero', 'checkout_banner'])->default('home_hero');
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->integer('click_count')->default(0);
            $table->timestamps();

            $table->index(['placement', 'is_active', 'sort_order']);
        });

        // 7. Enhance existing coupons table with store scoping and per-user limits
        if (Schema::hasTable('coupons')) {
            Schema::table('coupons', function (Blueprint $table) {
                if (!Schema::hasColumn('coupons', 'store_id')) {
                    $table->foreignId('store_id')->nullable()->after('is_active')->constrained('stores')->nullOnDelete();
                }
                if (!Schema::hasColumn('coupons', 'category_id')) {
                    $table->foreignId('category_id')->nullable()->after('store_id')->constrained('categories')->nullOnDelete();
                }
                if (!Schema::hasColumn('coupons', 'per_user_limit')) {
                    $table->integer('per_user_limit')->default(1)->after('category_id');
                }
                if (!Schema::hasColumn('coupons', 'is_free_delivery')) {
                    $table->boolean('is_free_delivery')->default(false)->after('per_user_limit');
                }
            });
        }

        // 8. Coupon Redemptions Table
        Schema::create('coupon_redemptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coupon_id')->constrained('coupons')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->decimal('discount_amount', 10, 2);
            $table->timestamp('redeemed_at')->useCurrent();
            $table->timestamps();

            $table->index(['coupon_id', 'user_id']);
            $table->index(['user_id', 'order_id']);
        });

        // 9. Loyalty Accounts Table
        Schema::create('loyalty_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->integer('points_balance')->default(0);
            $table->integer('lifetime_points_earned')->default(0);
            $table->enum('tier', ['bronze', 'silver', 'gold', 'platinum'])->default('bronze');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['user_id', 'tier']);
        });

        // 10. Loyalty Transactions Table
        Schema::create('loyalty_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('loyalty_account_id')->constrained('loyalty_accounts')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->enum('type', ['earned', 'redeemed', 'expired', 'adjusted', 'bonus'])->default('earned');
            $table->integer('points'); // positive for earnings/bonus, negative for redemptions/expiries
            $table->integer('points_before');
            $table->integer('points_after');
            $table->string('description');
            $table->date('expiry_date')->nullable();
            $table->timestamps();

            $table->index(['loyalty_account_id', 'type']);
            $table->index(['user_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('loyalty_transactions');
        Schema::dropIfExists('loyalty_accounts');
        Schema::dropIfExists('coupon_redemptions');

        if (Schema::hasTable('coupons')) {
            Schema::table('coupons', function (Blueprint $table) {
                if (Schema::hasColumn('coupons', 'is_free_delivery')) $table->dropColumn('is_free_delivery');
                if (Schema::hasColumn('coupons', 'per_user_limit')) $table->dropColumn('per_user_limit');
                if (Schema::hasColumn('coupons', 'category_id')) $table->dropConstrainedForeignId('category_id');
                if (Schema::hasColumn('coupons', 'store_id')) $table->dropConstrainedForeignId('store_id');
            });
        }

        Schema::dropIfExists('banners');
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('support_messages');
        Schema::dropIfExists('support_tickets');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('notification_templates');
    }
};
