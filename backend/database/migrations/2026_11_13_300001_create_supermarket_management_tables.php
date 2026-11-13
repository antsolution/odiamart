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
        // 1. Stores Table (Central Supermarket Registry)
        Schema::create('stores', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('owner_name');
            $table->string('contact_phone', 20);
            $table->string('contact_email');
            $table->text('address');
            $table->string('town')->default('Bhubaneswar');
            $table->string('district')->default('Khordha');
            $table->string('state')->default('Odisha');
            $table->string('pincode', 6);
            $table->string('pan_number', 10);
            $table->string('gst_number', 15)->nullable();
            $table->string('fssai_license_number', 14);
            $table->date('fssai_expiry_date')->nullable();
            $table->string('bank_account_name')->nullable();
            $table->string('bank_account_number')->nullable();
            $table->string('bank_ifsc', 11)->nullable();
            $table->string('bank_name')->nullable();
            $table->string('bank_branch')->nullable();
            $table->string('logo_url')->nullable();
            $table->string('banner_url')->nullable();
            $table->json('store_images')->nullable();
            $table->enum('verification_status', [
                'pending',
                'under_review',
                'approved',
                'rejected',
                'suspended'
            ])->default('pending');
            $table->decimal('commission_rate', 5, 2)->default(8.00);
            $table->boolean('is_active')->default(true);
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('rejection_reason')->nullable();
            $table->text('suspended_reason')->nullable();
            $table->text('operating_hours_notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index('verification_status');
            $table->index('is_active');
            $table->index('pincode');
            $table->index('district');
            $table->index('town');
        });

        // 2. Store Branches Table (Multiple physical branches per supermarket)
        Schema::create('store_branches', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->string('branch_code')->unique();
            $table->string('contact_phone', 20);
            $table->string('contact_email')->nullable();
            $table->text('address_line1');
            $table->text('address_line2')->nullable();
            $table->string('town')->default('Bhubaneswar');
            $table->string('district')->default('Khordha');
            $table->string('state')->default('Odisha');
            $table->string('pincode', 6);
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->decimal('delivery_radius_km', 4, 1)->default(7.0);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_accepting_orders')->default(true);
            $table->enum('status', ['active', 'inactive', 'temporarily_closed'])->default('active');
            $table->timestamps();
            $table->softDeletes();

            $table->index(['latitude', 'longitude']);
            $table->index('pincode');
            $table->index('is_active');
            $table->index('is_accepting_orders');
            $table->index('status');
        });

        // 3. Store Hours Table (Opening & closing hours per day per branch)
        Schema::create('store_hours', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->nullable()->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained('store_branches')->cascadeOnDelete();
            $table->enum('day_of_week', [
                'monday',
                'tuesday',
                'wednesday',
                'thursday',
                'friday',
                'saturday',
                'sunday'
            ]);
            $table->time('open_time')->default('07:00:00');
            $table->time('close_time')->default('22:00:00');
            $table->boolean('is_closed')->default(false);
            $table->timestamps();

            $table->unique(['branch_id', 'day_of_week']);
        });

        // 4. Delivery Zones Table (Service areas & delivery SLA metrics per branch)
        Schema::create('delivery_zones', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('branch_id')->constrained('store_branches')->cascadeOnDelete();
            $table->string('name');
            $table->decimal('max_delivery_distance_km', 4, 1)->default(5.0);
            $table->decimal('base_delivery_fee', 8, 2)->default(25.00);
            $table->decimal('free_delivery_threshold', 8, 2)->default(499.00);
            $table->unsignedInteger('estimated_delivery_minutes_min')->default(20);
            $table->unsignedInteger('estimated_delivery_minutes_max')->default(45);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['branch_id', 'is_active']);
        });

        // 5. Delivery Zone Pincodes Table (Serviced postal codes in Odisha)
        Schema::create('delivery_zone_pincodes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('delivery_zone_id')->constrained('delivery_zones')->cascadeOnDelete();
            $table->string('pincode', 6);
            $table->string('locality_name')->nullable();
            $table->boolean('is_serviceable')->default(true);
            $table->timestamps();

            $table->unique(['delivery_zone_id', 'pincode']);
            $table->index('pincode');
        });

        // 6. Store Documents Table (Regulatory, tax, and license verification documents)
        Schema::create('store_documents', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->enum('document_type', [
                'pan_card',
                'gst_certificate',
                'fssai_license',
                'trade_license',
                'bank_passbook_or_cheque',
                'store_exterior_image',
                'store_interior_image',
                'other'
            ]);
            $table->string('document_number')->nullable();
            $table->string('file_name');
            $table->string('file_path');
            $table->string('mime_type')->default('application/pdf');
            $table->unsignedBigInteger('file_size_bytes')->default(0);
            $table->enum('status', [
                'pending',
                'under_review',
                'approved',
                'rejected'
            ])->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['store_id', 'document_type']);
            $table->index('status');
        });

        // 7. Store Staff Table (Role-based store personnel and branch assignments)
        Schema::create('store_staff', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('store_branches')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('store_role', [
                'owner',
                'manager',
                'cashier',
                'inventory_manager',
                'order_picker',
                'delivery_manager'
            ])->default('manager');
            $table->boolean('is_primary')->default(false);
            $table->boolean('is_active')->default(true);
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['store_id', 'branch_id', 'user_id', 'store_role'], 'store_staff_unique_idx');
            $table->index(['store_id', 'is_active']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('store_staff');
        Schema::dropIfExists('store_documents');
        Schema::dropIfExists('delivery_zone_pincodes');
        Schema::dropIfExists('delivery_zones');
        Schema::dropIfExists('store_hours');
        Schema::dropIfExists('store_branches');
        Schema::dropIfExists('stores');
    }
};
