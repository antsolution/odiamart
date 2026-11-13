<?php

namespace Database\Seeders;

use App\Models\Coupon;
use Illuminate\Database\Seeder;

class CustomerMarketplaceSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Promotional Coupons
        Coupon::updateOrCreate(
            ['code' => 'ODIAFIRST'],
            [
                'title' => 'First Order Discount (10% Off)',
                'title_or' => 'ପ୍ରଥମ ଅର୍ଡର ୧୦% ରିହାତି',
                'description' => 'Get 10% discount up to ₹100 on your first grocery delivery in Odisha.',
                'discount_type' => 'percentage',
                'discount_value' => 10.00,
                'min_order_amount' => 200.00,
                'max_discount_amount' => 100.00,
                'valid_from' => now()->subDay(),
                'valid_to' => now()->addMonths(6),
                'usage_limit' => 10000,
                'used_count' => 0,
                'is_active' => true,
            ]
        );

        Coupon::updateOrCreate(
            ['code' => 'FESTIVE50'],
            [
                'title' => 'Festive Grocery Saver (₹50 Off)',
                'title_or' => 'ପର୍ବପର୍ବାଣୀ ୫୦ ଟଙ୍କା ରିହାତି',
                'description' => 'Flat ₹50 discount on grocery orders above ₹400.',
                'discount_type' => 'fixed',
                'discount_value' => 50.00,
                'min_order_amount' => 400.00,
                'max_discount_amount' => 50.00,
                'valid_from' => now()->subDay(),
                'valid_to' => now()->addMonths(6),
                'usage_limit' => 5000,
                'used_count' => 0,
                'is_active' => true,
            ]
        );
    }
}
