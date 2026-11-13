<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\Branch;
use App\Models\Role;
use App\Models\StoreUser;
use App\Models\Supermarket;
use App\Models\User;
use App\Models\UserAddress;
use App\Models\UserRole;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class OdiaMartSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Seed RBAC Roles & Permissions first
        $this->call(RbacSeeder::class);

        // Helper to find or create role
        $getRoleId = fn (string $name) => Role::where('name', $name)->firstOrFail()->id;

        // 2. Platform Users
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
                'phone_verified_at' => now(),
            ]
        );
        UserRole::firstOrCreate(['user_id' => $superAdmin->id, 'role_id' => $getRoleId('super_admin')]);

        $opsAdmin = User::updateOrCreate(
            ['email' => 'ops@odiamart.com'],
            [
                'name' => 'Amitabh Mohanty (Operations)',
                'phone' => '+919876543211',
                'password' => Hash::make('Password@123'),
                'role' => 'operations_admin',
                'is_active' => true,
                'preferred_language' => 'en',
                'email_verified_at' => now(),
                'phone_verified_at' => now(),
            ]
        );
        UserRole::firstOrCreate(['user_id' => $opsAdmin->id, 'role_id' => $getRoleId('operations_admin')]);

        $financeAdmin = User::updateOrCreate(
            ['email' => 'finance@odiamart.com'],
            [
                'name' => 'Pooja Priyadarshini (Finance)',
                'phone' => '+919876543212',
                'password' => Hash::make('Password@123'),
                'role' => 'finance_admin',
                'is_active' => true,
                'preferred_language' => 'en',
                'email_verified_at' => now(),
                'phone_verified_at' => now(),
            ]
        );
        UserRole::firstOrCreate(['user_id' => $financeAdmin->id, 'role_id' => $getRoleId('finance_admin')]);

        $supportAgent = User::updateOrCreate(
            ['email' => 'support@odiamart.com'],
            [
                'name' => 'Soumya Ranjan (Support)',
                'phone' => '+919876543213',
                'password' => Hash::make('Password@123'),
                'role' => 'support_agent',
                'is_active' => true,
                'preferred_language' => 'or',
                'email_verified_at' => now(),
                'phone_verified_at' => now(),
            ]
        );
        UserRole::firstOrCreate(['user_id' => $supportAgent->id, 'role_id' => $getRoleId('support_agent')]);

        // 3. Supermarkets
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

        $saheedNagar = Branch::updateOrCreate(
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
            ]
        );

        // Pending Verification Supermarket: Kalinga Mega Bazaar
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

        // Store Roles for Utkal Fresh Mart
        $utkalOwner = User::updateOrCreate(
            ['email' => 'owner.utkal@odiamart.com'],
            [
                'name' => 'Pradeep Pattanaik (Owner)',
                'phone' => '+919437012345',
                'password' => Hash::make('Password@123'),
                'role' => 'store_owner',
                'is_active' => true,
                'preferred_language' => 'en',
            ]
        );
        UserRole::firstOrCreate(['user_id' => $utkalOwner->id, 'role_id' => $getRoleId('store_owner'), 'supermarket_id' => $utkal->id]);
        StoreUser::updateOrCreate(['user_id' => $utkalOwner->id, 'supermarket_id' => $utkal->id], ['store_role' => 'owner', 'is_primary' => true]);

        $utkalManager = User::updateOrCreate(
            ['email' => 'manager.utkal@odiamart.com'],
            [
                'name' => 'Deepak Das (Branch Manager)',
                'phone' => '+919437012346',
                'password' => Hash::make('Password@123'),
                'role' => 'store_manager',
                'is_active' => true,
                'preferred_language' => 'en',
            ]
        );
        UserRole::firstOrCreate(['user_id' => $utkalManager->id, 'role_id' => $getRoleId('store_manager'), 'supermarket_id' => $utkal->id, 'branch_id' => $saheedNagar->id]);

        $utkalCashier = User::updateOrCreate(
            ['email' => 'cashier.utkal@odiamart.com'],
            [
                'name' => 'Rakesh Mohanty (POS Cashier)',
                'phone' => '+919437098765',
                'password' => Hash::make('Password@123'),
                'role' => 'cashier',
                'is_active' => true,
                'preferred_language' => 'or',
            ]
        );
        UserRole::firstOrCreate(['user_id' => $utkalCashier->id, 'role_id' => $getRoleId('cashier'), 'supermarket_id' => $utkal->id, 'branch_id' => $saheedNagar->id]);
        StoreUser::updateOrCreate(['user_id' => $utkalCashier->id, 'supermarket_id' => $utkal->id, 'branch_id' => $saheedNagar->id], ['store_role' => 'pos_cashier', 'is_primary' => true]);

        $utkalInventory = User::updateOrCreate(
            ['email' => 'inventory.utkal@odiamart.com'],
            [
                'name' => 'Santosh Behera (Inventory)',
                'phone' => '+919437012347',
                'password' => Hash::make('Password@123'),
                'role' => 'inventory_manager',
                'is_active' => true,
                'preferred_language' => 'or',
            ]
        );
        UserRole::firstOrCreate(['user_id' => $utkalInventory->id, 'role_id' => $getRoleId('inventory_manager'), 'supermarket_id' => $utkal->id, 'branch_id' => $saheedNagar->id]);

        $utkalPicker = User::updateOrCreate(
            ['email' => 'picker.utkal@odiamart.com'],
            [
                'name' => 'Manoranjan Rout (Order Picker)',
                'phone' => '+919437012348',
                'password' => Hash::make('Password@123'),
                'role' => 'order_picker',
                'is_active' => true,
                'preferred_language' => 'or',
            ]
        );
        UserRole::firstOrCreate(['user_id' => $utkalPicker->id, 'role_id' => $getRoleId('order_picker'), 'supermarket_id' => $utkal->id, 'branch_id' => $saheedNagar->id]);

        $utkalDispatch = User::updateOrCreate(
            ['email' => 'dispatch.utkal@odiamart.com'],
            [
                'name' => 'Ashok Tripathy (Dispatch Manager)',
                'phone' => '+919437012349',
                'password' => Hash::make('Password@123'),
                'role' => 'delivery_manager',
                'is_active' => true,
                'preferred_language' => 'en',
            ]
        );
        UserRole::firstOrCreate(['user_id' => $utkalDispatch->id, 'role_id' => $getRoleId('delivery_manager'), 'supermarket_id' => $utkal->id, 'branch_id' => $saheedNagar->id]);

        // 4. External: Delivery Partner
        $delivery = User::updateOrCreate(
            ['email' => 'delivery@odiamart.com'],
            [
                'name' => 'Bikash Jena (Rider)',
                'phone' => '+917008123456',
                'password' => Hash::make('Password@123'),
                'role' => 'delivery_partner',
                'is_active' => true,
                'preferred_language' => 'or',
                'phone_verified_at' => now(),
            ]
        );
        UserRole::firstOrCreate(['user_id' => $delivery->id, 'role_id' => $getRoleId('delivery_partner')]);

        // 5. External: Customer
        $customer = User::updateOrCreate(
            ['email' => 'customer@odiamart.com'],
            [
                'name' => 'Subhashree Mohapatra',
                'phone' => '+918249001122',
                'password' => Hash::make('Password@123'),
                'role' => 'customer',
                'is_active' => true,
                'preferred_language' => 'en',
                'phone_verified_at' => now(),
            ]
        );
        UserRole::firstOrCreate(['user_id' => $customer->id, 'role_id' => $getRoleId('customer')]);

        // Customer Saved Addresses in Bhubaneswar
        UserAddress::updateOrCreate(
            ['user_id' => $customer->id, 'address_line1' => 'Plot 52/B, Saheed Nagar'],
            [
                'recipient_name' => 'Subhashree Mohapatra',
                'recipient_phone' => '+918249001122',
                'address_line2' => 'Near Maharishi College Ground',
                'landmark' => 'Behind SBI Saheed Nagar Branch',
                'city' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751007',
                'latitude' => 20.2915,
                'longitude' => 85.8450,
                'type' => 'home',
                'is_default' => true,
            ]
        );

        UserAddress::updateOrCreate(
            ['user_id' => $customer->id, 'address_line1' => 'Infocity Tower-A, DLF Cybercity'],
            [
                'recipient_name' => 'Subhashree Mohapatra',
                'recipient_phone' => '+918249001122',
                'address_line2' => '3rd Floor, Software Tech Park',
                'city' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751024',
                'latitude' => 20.3540,
                'longitude' => 85.8160,
                'type' => 'work',
                'is_default' => false,
            ]
        );

        // 6. Seed Supermarket Management Tables (Stores, Branches, Hours, Zones, Documents, Staff)
        $this->call(StoreManagementSeeder::class);

        // 7. Seed Product Catalogue (Categories, Brands, Global Products, Variants, Store Pricing)
        $this->call(ProductCatalogueSeeder::class);

        // 8. Seed Inventory & Purchasing (Suppliers, Batches, Movements, POs, GRNs)
        $this->call(InventoryAndPurchasingSeeder::class);

        // 9. Seed Customer Marketplace (Coupons & Offers)
        $this->call(CustomerMarketplaceSeeder::class);

        AuditLog::record('system.seeded_rbac', null, null, ['status' => 'complete', 'roles_count' => 12]);
    }
}
