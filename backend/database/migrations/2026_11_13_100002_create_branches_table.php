<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('branches', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('supermarket_id')->constrained('supermarkets')->cascadeOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->string('branch_code')->unique();
            $table->string('address_line1');
            $table->string('address_line2')->nullable();
            $table->string('city')->default('Bhubaneswar');
            $table->string('district')->default('Khordha');
            $table->string('state')->default('Odisha');
            $table->string('pincode', 6);
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->decimal('delivery_radius_km', 4, 1)->default(7.0);
            $table->string('contact_phone');
            $table->boolean('is_active')->default(true);
            $table->boolean('is_accepting_orders')->default(true);
            $table->json('operating_hours')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['latitude', 'longitude']);
            $table->index('pincode');
            $table->index('is_active');
            $table->index('is_accepting_orders');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('branches');
    }
};
