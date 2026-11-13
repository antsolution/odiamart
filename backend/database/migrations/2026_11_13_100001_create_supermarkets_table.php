<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supermarkets', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('trade_license_number')->nullable();
            $table->string('gst_number')->nullable();
            $table->string('pan_number')->nullable();
            $table->enum('verification_status', [
                'pending_verification',
                'verified',
                'rejected',
                'suspended'
            ])->default('pending_verification');
            $table->decimal('commission_rate', 5, 2)->default(8.00);
            $table->string('contact_email');
            $table->string('contact_phone');
            $table->string('logo_url')->nullable();
            $table->string('banner_url')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('rejection_reason')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index('verification_status');
            $table->index('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('supermarkets');
    }
};
