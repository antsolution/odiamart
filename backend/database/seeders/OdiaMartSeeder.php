<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\Branch;
use App\Models\StoreUser;
use App\Models\Supermarket;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class OdiaMartSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Super Admin
        $superAdmin = User::updateOrCreate(
            ['email' => 'admin@odiamart.com'],
            [
                'name' => 'OdiaMart Super Admin',
                'phone' => '+919876543210',
                'password' => Hash::make('Password@123'),
                'role' => 'super_admin',
                'is_active' => true,
                'preferred_language' => 'en',
                'email_verified_at' => now(),
            ]
        );

        // 2. Verified Supermarket: Utkal Fresh Mart
        $utkal = Supermarket::updateOrCreate(
            ['slug' => 'utkal-fresh-mart'],
            [
                'name' => 'Utkal Fresh Mart',
                'trade_license_number' => 'TL-BBSR-2024-8841',
                'gst_number' => '21AAACU1234D1Z5',
                'pan_number' => 'AAACU1234D',
                'verification_status' => 'verified',
                'commission_rate' => 7.50,
                'contact_email' => 'contact@utkalfresh.in',
                'contact_phone' => '+916742589012',
                'logo_url' => 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=200&q=80',
                'banner_url' => 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80',
                'is_active' => true,
                'verified_at' => now(),
                'verified_by' => $superAdmin->id,
            ]
        );

        // Utkal Branches
        $utkalSaheedNagar = Branch::updateOrCreate(
            ['branch_code' => 'UFM-BBSR-01'],
            [
                'supermarket_id' => $utkal->id,
                'name' => 'Saheed Nagar Flagship Branch',
                'slug' => 'saheed-nagar',
                'address_line1' => 'Plot No. 142, Saheed Nagar Main Road',
                'address_line2' => 'Near Maharishi College Ground',
                'city' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751007',
                'latitude' => 20.2912000,
                'longitude' => 85.8456000,
                'delivery_radius_km' => 7.5,
                'contact_phone' => '+916742589013',
                'is_active' => true,
                'is_accepting_orders' => true,
                'operating_hours' => [
                    'monday' => ['open' => '07:00', 'close' => '22:30'],
                    'tuesday' => ['open' => '07:00', 'close' => '22:30'],
                    'wednesday' => ['open' => '07:00', 'close' => '22:30'],
                    'thursday' => ['open' => '07:00', 'close' => '22:30'],
                    'friday' => ['open' => '07:00', 'close' => '22:30'],
                    'saturday' => ['open' => '07:00', 'close' => '23:00'],
                    'sunday' => ['open' => '07:00', 'close' => '23:00'],
                ]
            ]
        );

        $utkalPatia = Branch::updateOrCreate(
            ['branch_code' => 'UFM-BBSR-02'],
            [
                'supermarket_id' => $utkal->id,
                'name' => 'Patia Infocity Branch',
                'slug' => 'patia-infocity',
                'address_line1' => 'DLF Cybercity Square, Chandaka Industrial Estate',
                'address_line2' => 'KIIT Road',
                'city' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751024',
                'latitude' => 20.3541000,
                'longitude' => 85.8164000,
                'delivery_radius_km' => 8.0,
                'contact_phone' => '+916742589014',
                'is_active' => true,
                'is_accepting_orders' => true,
                'operating_hours' => [
                    'all_days' => ['open' => '07:00', 'close' => '23:00'],
                ]
            ]
        );

        // Store Owner: Utkal Fresh Mart
        $utkalOwner = User::updateOrCreate(
            ['email' => 'owner.utkal@odiamart.com'],
            [
                'name' => 'Pradeep Pattanaik',
                'phone' => '+919437012345',
                'password' => Hash::make('Password@123'),
                'role' => 'store_owner',
                'is_active' => true,
                'preferred_language' => 'en',
            ]
        );

        StoreUser::updateOrCreate(
            [
                'user_id' => $utkalOwner->id,
                'supermarket_id' => $utkal->id,
                'branch_id' => null,
            ],
            [
                'store_role' => 'owner',
                'is_primary' => true,
            ]
        );

        // POS Cashier for Saheed Nagar Branch
        $utkalCashier = User::updateOrCreate(
            ['email' => 'cashier.utkal@odiamart.com'],
            [
                'name' => 'Rakesh Mohanty',
                'phone' => '+919437098765',
                'password' => Hash::make('Password@123'),
                'role' => 'pos_cashier',
                'is_active' => true,
                'preferred_language' => 'or',
            ]
        );

        StoreUser::updateOrCreate(
            [
                'user_id' => $utkalCashier->id,
                'supermarket_id' => $utkal->id,
                'branch_id' => $utkalSaheedNagar->id,
            ],
            [
                'store_role' => 'pos_cashier',
                'is_primary' => true,
            ]
        );

        // 3. Pending Verification Supermarket: Kalinga Mega Bazaar
        $kalinga = Supermarket::updateOrCreate(
            ['slug' => 'kalinga-mega-bazaar'],
            [
                'name' => 'Kalinga Mega Bazaar',
                'trade_license_number' => 'TL-CTC-2024-5519',
                'gst_number' => '21BBBKP5678E1Z8',
                'pan_number' => 'BBBKP5678E',
                'verification_status' => 'pending_verification',
                'commission_rate' => 8.00,
                'contact_email' => 'support@kalingabazaar.com',
                'contact_phone' => '+916712345678',
                'logo_url' => 'https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=200&q=80',
                'is_active' => true,
            ]
        );

        Branch::updateOrCreate(
            ['branch_code' => 'KMB-CTC-01'],
            [
                'supermarket_id' => $kalinga->id,
                'name' => 'Badambadi Central Branch',
                'slug' => 'badambadi-central',
                'address_line1' => 'Badambadi Bus Stand Road',
                'city' => 'Cuttack',
                'district' => 'Cuttack',
                'state' => 'Odisha',
                'pincode' => '753012',
                'latitude' => 20.4578000,
                'longitude' => 85.8752000,
                'delivery_radius_km' => 6.0,
                'contact_phone' => '+916712345679',
                'is_active' => true,
                'is_accepting_orders' => false,
            ]
        );

        $kalingaOwner = User::updateOrCreate(
            ['email' => 'owner.kalinga@odiamart.com'],
            [
                'name' => 'Suresh Sahoo',
                'phone' => '+919438112233',
                'password' => Hash::make('Password@123'),
                'role' => 'store_owner',
                'is_active' => true,
                'preferred_language' => 'or',
            ]
        );

        StoreUser::updateOrCreate(
            [
                'user_id' => $kalingaOwner->id,
                'supermarket_id' => $kalinga->id,
                'branch_id' => null,
            ],
            [
                'store_role' => 'owner',
                'is_primary' => true,
            ]
        );

        // 4. Delivery Partner
        User::updateOrCreate(
            ['email' => 'delivery@odiamart.com'],
            [
                'name' => 'Bikash Jena',
                'phone' => '+917008123456',
                'password' => Hash::make('Password@123'),
                'role' => 'delivery_partner',
                'is_active' => true,
                'preferred_language' => 'or',
            ]
        );

        // 5. Customer
        User::updateOrCreate(
            ['email' => 'customer@odiamart.com'],
            [
                'name' => 'Subhashree Mohapatra',
                'phone' => '+918249001122',
                'password' => Hash::make('Password@123'),
                'role' => 'customer',
                'is_active' => true,
                'preferred_language' => 'en',
            ]
        );

        AuditLog::record('system.seeded', null, null, ['status' => 'complete']);
    }
}
