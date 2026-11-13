<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_users', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('supermarket_id')->constrained('supermarkets')->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained('branches')->cascadeOnDelete();
            $table->enum('store_role', ['owner', 'manager', 'inventory_clerk', 'pos_cashier'])->default('owner');
            $table->boolean('is_primary')->default(false);
            $table->timestamps();

            $table->unique(['user_id', 'supermarket_id', 'branch_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_users');
    }
};
