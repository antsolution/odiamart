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
        // 1. delivery_partners
        Schema::create('delivery_partners', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('rider_code', 50)->unique();
            $table->string('phone', 20)->nullable();
            $table->enum('vehicle_type', ['bike', 'scooter', 'ev', 'bicycle'])->default('bike');
            $table->string('vehicle_number', 50)->nullable();
            $table->string('driving_licence_number', 100)->nullable();
            $table->string('pan_number', 20)->nullable();
            $table->string('bank_account_name', 150)->nullable();
            $table->string('bank_account_number', 50)->nullable();
            $table->string('bank_ifsc', 20)->nullable();
            $table->enum('verification_status', ['pending', 'verified', 'rejected', 'suspended'])->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->boolean('is_online')->default(false);
            $table->enum('active_status', ['active', 'inactive'])->default('active');
            $table->decimal('current_latitude', 10, 7)->nullable();
            $table->decimal('current_longitude', 10, 7)->nullable();
            $table->timestamp('last_location_updated_at')->nullable();
            $table->unsignedInteger('max_concurrent_orders')->default(1);
            $table->unsignedInteger('active_assignments_count')->default(0);
            $table->unsignedInteger('total_deliveries_completed')->default(0);
            $table->decimal('rating', 3, 2)->default(5.00);
            $table->decimal('total_earnings', 10, 2)->default(0.00);
            $table->timestamps();

            $table->index(['is_online', 'verification_status', 'active_status'], 'dp_online_verify_active_idx');
            $table->index(['current_latitude', 'current_longitude']);
        });

        // 2. rider_documents
        Schema::create('rider_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('delivery_partner_id')->constrained('delivery_partners')->onDelete('cascade');
            $table->enum('document_type', ['driving_licence', 'rc_book', 'aadhaar_card', 'pan_card', 'vehicle_insurance']);
            $table->string('document_number', 100)->nullable();
            $table->string('document_url', 255);
            $table->enum('verification_status', ['pending', 'verified', 'rejected'])->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamps();

            $table->index(['delivery_partner_id', 'document_type']);
        });

        // 3. rider_availability
        Schema::create('rider_availability', function (Blueprint $table) {
            $table->id();
            $table->foreignId('delivery_partner_id')->constrained('delivery_partners')->onDelete('cascade');
            $table->boolean('is_online');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->timestamp('started_at');
            $table->timestamp('ended_at')->nullable();
            $table->unsignedSmallInteger('battery_percentage')->nullable();
            $table->string('app_version', 20)->nullable();
            $table->timestamps();

            $table->index(['delivery_partner_id', 'is_online']);
        });

        // 4. delivery_assignments
        Schema::create('delivery_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->onDelete('cascade');
            $table->foreignId('delivery_partner_id')->constrained('delivery_partners')->onDelete('cascade');
            $table->enum('status', ['offered', 'accepted', 'rejected', 'expired', 'cancelled', 'completed'])->default('offered');
            $table->timestamp('offered_at');
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('rejected_at')->nullable();
            $table->timestamp('expires_at');
            $table->string('rejection_reason', 255)->nullable();
            $table->unsignedInteger('reassignment_count')->default(0);
            $table->decimal('distance_km', 8, 2)->default(0.00);
            $table->decimal('estimated_payout', 10, 2)->default(0.00);
            $table->timestamps();

            $table->index(['order_id', 'status']);
            $table->index(['delivery_partner_id', 'status']);
        });

        // 5. delivery_tracking
        Schema::create('delivery_tracking', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->onDelete('cascade');
            $table->foreignId('delivery_partner_id')->constrained('delivery_partners')->onDelete('cascade');
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->decimal('speed_mps', 6, 2)->nullable();
            $table->decimal('heading_deg', 6, 2)->nullable();
            $table->decimal('accuracy_meters', 6, 2)->nullable();
            $table->unsignedSmallInteger('battery_level')->nullable();
            $table->timestamp('recorded_at');
            $table->timestamps();

            $table->index(['order_id', 'recorded_at']);
        });

        // 6. delivery_events
        Schema::create('delivery_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->onDelete('cascade');
            $table->foreignId('delivery_assignment_id')->nullable()->constrained('delivery_assignments')->onDelete('cascade');
            $table->enum('event_type', [
                'assignment_offered',
                'assignment_accepted',
                'assignment_rejected',
                'assignment_expired',
                'arrived_at_store',
                'order_picked_up',
                'in_transit',
                'arrived_at_customer',
                'otp_verified',
                'delivered',
                'assignment_cancelled',
            ]);
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['order_id', 'event_type']);
        });

        // 7. delivery_proofs
        Schema::create('delivery_proofs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->onDelete('cascade');
            $table->foreignId('delivery_partner_id')->constrained('delivery_partners')->onDelete('cascade');
            $table->enum('proof_type', ['otp', 'signature', 'photo', 'customer_confirmation'])->default('otp');
            $table->string('otp_code', 10)->nullable();
            $table->string('signature_url', 255)->nullable();
            $table->string('photo_url', 255)->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('verified_at');
            $table->timestamps();

            $table->index(['order_id', 'proof_type']);
        });

        // 8. delivery_pricing
        Schema::create('delivery_pricing', function (Blueprint $table) {
            $table->id();
            $table->string('city', 100)->default('Bhubaneswar');
            $table->decimal('base_fare', 10, 2)->default(30.00);
            $table->decimal('base_distance_km', 6, 2)->default(2.00);
            $table->decimal('per_km_rate', 10, 2)->default(10.00);
            $table->decimal('surge_multiplier', 4, 2)->default(1.00);
            $table->decimal('night_allowance', 10, 2)->default(0.00);
            $table->decimal('rain_allowance', 10, 2)->default(0.00);
            $table->decimal('min_payout_guarantee', 10, 2)->default(30.00);
            $table->string('currency', 10)->default('INR');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('delivery_pricing');
        Schema::dropIfExists('delivery_proofs');
        Schema::dropIfExists('delivery_events');
        Schema::dropIfExists('delivery_tracking');
        Schema::dropIfExists('delivery_assignments');
        Schema::dropIfExists('rider_availability');
        Schema::dropIfExists('rider_documents');
        Schema::dropIfExists('delivery_partners');
    }
};
