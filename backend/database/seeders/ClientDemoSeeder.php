<?php

namespace Database\Seeders;

use App\Models\Banner;
use App\Models\Brand;
use App\Models\Category;
use App\Models\CommissionRule;
use App\Models\DeliveryAssignment;
use App\Models\DeliveryPartner;
use App\Models\DeliveryProof;
use App\Models\DeliveryZone;
use App\Models\DeliveryZonePincode;
use App\Models\FinancialLedger;
use App\Models\InventoryBatch;
use App\Models\InventoryMovement;
use App\Models\Notification;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\PosPayment;
use App\Models\PosSale;
use App\Models\PosSaleItem;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductTaxRate;
use App\Models\ProductVariant;
use App\Models\Review;
use App\Models\Role;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreHour;
use App\Models\StoreProduct;
use App\Models\StoreSettlement;
use App\Models\StoreStaff;
use App\Models\SupportMessage;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\UserAddress;
use App\Models\UserRole;
use App\Services\Finance\FinancialLedgerService;
use App\Services\Finance\SettlementService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Idempotent demonstration dataset for OdiaMart client walkthroughs across
 * Customer PWA, Store Portal, POS Terminal, Admin Portal, and Delivery Partner App.
 */
class ClientDemoSeeder extends Seeder
{
    public function run(): void
    {
        $passwordHash = Hash::make('Password@123');
        $superAdmin = User::where('email', 'admin@odiamart.com')->first();
        $supportAgent = User::where('email', 'support@odiamart.com')->first() ?? $superAdmin;

        // 1. Additional Demo Customers, Store Owners & Delivery Rider
        $demoUsers = $this->seedDemoUsers($passwordHash);
        $customer1 = User::where('email', 'customer@odiamart.com')->first() ?? $demoUsers['customer2'];
        $customer2 = $demoUsers['customer2'];
        $customer3 = $demoUsers['customer3'];
        $rider1User = User::where('email', 'delivery@odiamart.com')->first();

        // 2. Approved Stores, Branches, Hours, Delivery Zones (covering 751007 Saheed Nagar & nearby Odisha hubs)
        // Leaves existing pending/under_review stores untouched for Admin Store Verification demos.
        $stores = $this->seedApprovedStores($superAdmin, $demoUsers);
        $utkal = $stores['utkal'];
        $konark = $stores['konark'];
        $silverCity = $stores['silverCity'];

        // 3. Expanded Grocery Catalogue (Odisha staples, dairy, fresh vegetables, spices) + Store Inventory
        $catalogue = $this->seedCatalogueAndInventory($utkal, $konark, $silverCity, $demoUsers);

        // 4. Promotional Banners for Customer PWA Hero & Category slots
        $this->seedBanners($utkal, $konark);

        // 5. Realistic Online Orders across Full Lifecycle + Payments + Delivery Assignments + Proofs
        $orders = $this->seedOrdersAndDeliveries(
            $utkal,
            $konark,
            $silverCity,
            $customer1,
            $customer2,
            $customer3,
            $rider1User,
            $demoUsers['rider2'],
            $catalogue
        );

        // 6. POS Counter Shifts & Counter Sales
        $this->seedPosSales($utkal, $catalogue);

        // 7. Financial Commission Rules, Balanced Ledger Entries & Approved Store Settlement
        $this->seedFinanceAndSettlements($utkal, $konark, $silverCity, $orders, $superAdmin);

        // 8. Verified Product Reviews, Support Tickets & In-App Notifications
        $this->seedReviewsSupportAndNotifications(
            $utkal,
            $konark,
            $orders,
            $catalogue,
            $customer1,
            $customer2,
            $supportAgent,
            $rider1User
        );
    }

    private function seedDemoUsers(string $passwordHash): array
    {
        $storeOwnerRole = Role::where('name', 'store_owner')->first();
        $customerRole = Role::where('name', 'customer')->first();
        $riderRole = Role::where('name', 'delivery_partner')->first();

        $konarkOwner = User::firstOrCreate(
            ['email' => 'owner.konark@odiamart.com'],
            [
                'name' => 'Subhashree Mohanty',
                'phone' => '+919437112201',
                'password' => $passwordHash,
                'role' => 'store_owner',
                'is_active' => true,
                'preferred_language' => 'en',
                'email_verified_at' => now(),
                'phone_verified_at' => now(),
            ]
        );
        if ($storeOwnerRole) {
            UserRole::firstOrCreate(['user_id' => $konarkOwner->id, 'role_id' => $storeOwnerRole->id]);
        }

        $silverOwner = User::firstOrCreate(
            ['email' => 'owner.silvercity@odiamart.com'],
            [
                'name' => 'Biswajit Mishra',
                'phone' => '+919437112202',
                'password' => $passwordHash,
                'role' => 'store_owner',
                'is_active' => true,
                'preferred_language' => 'or',
                'email_verified_at' => now(),
                'phone_verified_at' => now(),
            ]
        );
        if ($storeOwnerRole) {
            UserRole::firstOrCreate(['user_id' => $silverOwner->id, 'role_id' => $storeOwnerRole->id]);
        }

        $customer2 = User::firstOrCreate(
            ['email' => 'ananya.das@odiamart.com'],
            [
                'name' => 'Ananya Das',
                'phone' => '+919437112203',
                'password' => $passwordHash,
                'role' => 'customer',
                'is_active' => true,
                'preferred_language' => 'en',
                'email_verified_at' => now(),
                'phone_verified_at' => now(),
            ]
        );
        if ($customerRole) {
            UserRole::firstOrCreate(['user_id' => $customer2->id, 'role_id' => $customerRole->id]);
        }
        UserAddress::firstOrCreate(
            ['user_id' => $customer2->id, 'address_line1' => 'Flat 302, Kalinga Enclave, Patia'],
            [
                'recipient_name' => 'Ananya Das',
                'recipient_phone' => '+919437112203',
                'address_line2' => 'Opposite KIIT Campus 6',
                'landmark' => 'Near KIIT Square',
                'city' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751024',
                'latitude' => 20.3533000,
                'longitude' => 85.8266000,
                'type' => 'home',
                'is_default' => true,
            ]
        );

        $customer3 = User::firstOrCreate(
            ['email' => 'soumya.patra@odiamart.com'],
            [
                'name' => 'Soumya Ranjan Patra',
                'phone' => '+919437112204',
                'password' => $passwordHash,
                'role' => 'customer',
                'is_active' => true,
                'preferred_language' => 'or',
                'email_verified_at' => now(),
                'phone_verified_at' => now(),
            ]
        );
        if ($customerRole) {
            UserRole::firstOrCreate(['user_id' => $customer3->id, 'role_id' => $customerRole->id]);
        }
        UserAddress::firstOrCreate(
            ['user_id' => $customer3->id, 'address_line1' => 'Plot 19, Saheed Nagar Block B'],
            [
                'recipient_name' => 'Soumya Ranjan Patra',
                'recipient_phone' => '+919437112204',
                'address_line2' => '1st Floor',
                'landmark' => 'Opposite Utkal Sangeet Mahavidyalaya',
                'city' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751007',
                'latitude' => 20.2899000,
                'longitude' => 85.8442000,
                'type' => 'home',
                'is_default' => true,
            ]
        );

        $rider2 = User::firstOrCreate(
            ['email' => 'rider2@odiamart.com'],
            [
                'name' => 'Tapan Kumar Behera',
                'phone' => '+919437112205',
                'password' => $passwordHash,
                'role' => 'delivery_partner',
                'is_active' => true,
                'preferred_language' => 'en',
                'email_verified_at' => now(),
                'phone_verified_at' => now(),
            ]
        );
        if ($riderRole) {
            UserRole::firstOrCreate(['user_id' => $rider2->id, 'role_id' => $riderRole->id]);
        }

        DeliveryPartner::firstOrCreate(
            ['user_id' => $rider2->id],
            [
                'rider_code' => 'RDR-BBSR-002',
                'phone' => '+919437112205',
                'vehicle_type' => 'ev',
                'vehicle_number' => 'OD02EV4821',
                'driving_licence_number' => 'OD0220210045123',
                'pan_number' => 'ABCTB5678K',
                'bank_account_name' => 'Tapan Kumar Behera',
                'bank_account_number' => '501003948120',
                'bank_ifsc' => 'HDFC0001420',
                'verification_status' => 'verified',
                'is_online' => true,
                'active_status' => 'active',
                'current_latitude' => 20.3012000,
                'current_longitude' => 85.8295000,
                'last_location_updated_at' => now(),
                'max_concurrent_orders' => 2,
                'active_assignments_count' => 0,
                'total_deliveries_completed' => 14,
                'rating' => 4.90,
                'total_earnings' => 980.00,
            ]
        );

        return compact('konarkOwner', 'silverOwner', 'customer2', 'customer3', 'rider2');
    }

    private function seedApprovedStores(?User $superAdmin, array $demoUsers): array
    {
        $utkal = Store::where('slug', 'utkal-fresh-mart')->firstOrFail();

        // Ensure Utkal's Saheed Nagar zone also serves 751024 (Patia) for Customer #2 orders
        $utkalSaheedBranch = StoreBranch::where('store_id', $utkal->id)->first();
        if ($utkalSaheedBranch) {
            $utkalZone = DeliveryZone::where('branch_id', $utkalSaheedBranch->id)->first();
            if ($utkalZone) {
                DeliveryZonePincode::firstOrCreate(
                    ['delivery_zone_id' => $utkalZone->id, 'pincode' => '751024'],
                    ['locality_name' => 'Patia & KIIT Square', 'is_serviceable' => true]
                );
            }
        }

        // Approved Store #2: Konark Organic & Fresh
        $konark = Store::updateOrCreate(
            ['slug' => 'konark-organic-fresh'],
            [
                'name' => 'Konark Organic & Fresh',
                'owner_name' => 'Subhashree Mohanty',
                'contact_phone' => '+916742740110',
                'contact_email' => 'hello@konarkorganic.in',
                'address' => 'Shop 12, Jagannath Commercial Arcade, Patia Main Road',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751024',
                'pan_number' => 'AABCK5678L',
                'gst_number' => '21AABCK5678L1Z9',
                'fssai_license_number' => '12025001000456',
                'fssai_expiry_date' => '2029-06-30',
                'bank_account_name' => 'Konark Organic & Fresh Retail LLP',
                'bank_account_number' => '41209381726',
                'bank_ifsc' => 'ICIC0001084',
                'bank_name' => 'ICICI Bank',
                'bank_branch' => 'Patia Chandrasekharpur',
                'logo_url' => 'https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=200&q=80',
                'banner_url' => 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&q=80',
                'store_images' => [
                    'https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=600&q=80',
                    'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=600&q=80',
                ],
                'verification_status' => 'approved',
                'commission_rate' => 8.00,
                'is_active' => true,
                'verified_at' => now()->subDays(12),
                'verified_by' => $superAdmin?->id,
                'operating_hours_notes' => 'Fresh organic vegetables, cold-pressed oils & Odisha handpound rice delivered in 25 mins.',
            ]
        );

        StoreStaff::updateOrCreate(
            ['store_id' => $konark->id, 'user_id' => $demoUsers['konarkOwner']->id, 'store_role' => 'owner'],
            ['is_primary' => true, 'is_active' => true]
        );

        $konarkBranch = StoreBranch::updateOrCreate(
            ['branch_code' => 'KOF-BBSR-01'],
            [
                'store_id' => $konark->id,
                'name' => 'Patia & Saheed Nagar Hub',
                'slug' => 'konark-patia-hub',
                'contact_phone' => '+916742740111',
                'contact_email' => 'patia@konarkorganic.in',
                'address_line1' => 'Shop 12, Jagannath Commercial Arcade',
                'address_line2' => 'Near Infocity Square',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751024',
                'latitude' => 20.3510000,
                'longitude' => 85.8250000,
                'delivery_radius_km' => 9.0,
                'is_active' => true,
                'is_accepting_orders' => true,
                'status' => 'active',
            ]
        );

        // Approved Store #3: Cuttack Silver City Supermart
        $silverCity = Store::updateOrCreate(
            ['slug' => 'cuttack-silver-city-supermart'],
            [
                'name' => 'Cuttack Silver City Supermart',
                'owner_name' => 'Biswajit Mishra',
                'contact_phone' => '+916712324455',
                'contact_email' => 'care@silvercitymart.in',
                'address' => 'Plot 78, Link Road Crossing, Near Nishamani Mandap',
                'town' => 'Cuttack',
                'district' => 'Cuttack',
                'state' => 'Odisha',
                'pincode' => '753012',
                'pan_number' => 'AABCS9012M',
                'gst_number' => '21AABCS9012M1Z3',
                'fssai_license_number' => '12025002000789',
                'fssai_expiry_date' => '2029-03-31',
                'bank_account_name' => 'Silver City Retail Enterprises',
                'bank_account_number' => '20918473625',
                'bank_ifsc' => 'SBIN0004412',
                'bank_name' => 'State Bank of India',
                'bank_branch' => 'Link Road Cuttack',
                'logo_url' => 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=200&q=80',
                'banner_url' => 'https://images.unsplash.com/photo-1583258292688-d0213dc5a3a8?w=900&q=80',
                'store_images' => [
                    'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=600&q=80',
                ],
                'verification_status' => 'approved',
                'commission_rate' => 7.00,
                'is_active' => true,
                'verified_at' => now()->subDays(9),
                'verified_by' => $superAdmin?->id,
                'operating_hours_notes' => 'Twin-city express supermarket serving Cuttack & North Bhubaneswar daily 7 AM - 10 PM.',
            ]
        );

        StoreStaff::updateOrCreate(
            ['store_id' => $silverCity->id, 'user_id' => $demoUsers['silverOwner']->id, 'store_role' => 'owner'],
            ['is_primary' => true, 'is_active' => true]
        );

        $silverBranch = StoreBranch::updateOrCreate(
            ['branch_code' => 'SCS-CTC-01'],
            [
                'store_id' => $silverCity->id,
                'name' => 'Link Road Twin-City Express',
                'slug' => 'silver-city-link-road',
                'contact_phone' => '+916712324456',
                'contact_email' => 'linkroad@silvercitymart.in',
                'address_line1' => 'Plot 78, Link Road Crossing',
                'address_line2' => 'Near Nishamani Mandap',
                'town' => 'Cuttack',
                'district' => 'Cuttack',
                'state' => 'Odisha',
                'pincode' => '753012',
                'latitude' => 20.4535000,
                'longitude' => 85.8870000,
                'delivery_radius_km' => 10.0,
                'is_active' => true,
                'is_accepting_orders' => true,
                'status' => 'active',
            ]
        );

        // Operating Hours & Serviceable Delivery Zones
        $days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        foreach ([[$konark, $konarkBranch], [$silverCity, $silverBranch]] as [$store, $branch]) {
            foreach ($days as $day) {
                StoreHour::updateOrCreate(
                    ['branch_id' => $branch->id, 'day_of_week' => $day],
                    [
                        'store_id' => $store->id,
                        'open_time' => '07:00:00',
                        'close_time' => '22:00:00',
                        'is_closed' => false,
                    ]
                );
            }
        }

        $konarkZone = DeliveryZone::updateOrCreate(
            ['name' => 'Bhubaneswar Central & Patia Express', 'branch_id' => $konarkBranch->id],
            [
                'max_delivery_distance_km' => 9.0,
                'base_delivery_fee' => 20.00,
                'free_delivery_threshold' => 399.00,
                'estimated_delivery_minutes_min' => 20,
                'estimated_delivery_minutes_max' => 35,
                'is_active' => true,
            ]
        );
        foreach (['751007' => 'Saheed Nagar', '751013' => 'Jayadev Vihar', '751015' => 'Nayapalli', '751024' => 'Patia'] as $pin => $loc) {
            DeliveryZonePincode::firstOrCreate(
                ['delivery_zone_id' => $konarkZone->id, 'pincode' => $pin],
                ['locality_name' => $loc, 'is_serviceable' => true]
            );
        }

        $silverZone = DeliveryZone::updateOrCreate(
            ['name' => 'Cuttack & Twin-City Corridor', 'branch_id' => $silverBranch->id],
            [
                'max_delivery_distance_km' => 10.0,
                'base_delivery_fee' => 25.00,
                'free_delivery_threshold' => 499.00,
                'estimated_delivery_minutes_min' => 25,
                'estimated_delivery_minutes_max' => 45,
                'is_active' => true,
            ]
        );
        foreach (['753012' => 'Badambadi & Link Road', '753001' => 'Buxi Bazar', '751007' => 'Saheed Nagar', '751010' => 'Rasulgarh'] as $pin => $loc) {
            DeliveryZonePincode::firstOrCreate(
                ['delivery_zone_id' => $silverZone->id, 'pincode' => $pin],
                ['locality_name' => $loc, 'is_serviceable' => true]
            );
        }

        return compact('utkal', 'konark', 'silverCity');
    }

    private function seedCatalogueAndInventory(Store $utkal, Store $konark, Store $silverCity, array $demoUsers): array
    {
        $ownerUtkal = User::where('email', 'owner.utkal@odiamart.com')->first();

        $catMap = Category::pluck('id', 'slug');
        $brandMap = Brand::pluck('id', 'slug');
        $tax0 = ProductTaxRate::where('rate', 0)->first() ?? ProductTaxRate::first();
        $tax5 = ProductTaxRate::where('rate', 5)->first() ?? $tax0;
        $tax12 = ProductTaxRate::where('rate', 12)->first() ?? $tax5;

        // Extra categories if needed
        $masalaCat = Category::firstOrCreate(
            ['slug' => 'spices-masalas'],
            [
                'name' => 'Spices & Masalas',
                'name_or' => 'ମସଲା ଓ ଗୁଣ୍ଡ',
                'description' => 'Authentic Odisha spices, haldi, curry blends, and seasoning.',
                'is_active' => true,
                'sort_order' => 5,
            ]
        );

        $itemSpecs = [
            [
                'slug' => 'omfed-mishti-doi-cup',
                'name' => 'OMFED Mishti Doi Sweet Curd',
                'name_or' => 'ଓମଫେଡ୍ ମିଠା ଦହି',
                'description' => 'Rich creamy Bengali & Odisha style sweetened probiotic curd.',
                'category_id' => $catMap['fresh-milk-curd'] ?? $catMap['dairy-breakfast'] ?? 1,
                'brand_id' => $brandMap['omfed'] ?? null,
                'tax_rate_id' => $tax5?->id,
                'sku' => 'OMF-DOI-001',
                'variant_sku' => 'OMF-DOI-400G',
                'barcode' => '8904001122001',
                'unit' => 'g',
                'unit_value' => 400.00,
                'variant_name' => '400 g Tub',
                'mrp' => 55.00,
                'price' => 48.00,
                'cost' => 38.00,
                'stock' => 42.00,
                'low_alert' => false,
                'featured' => true,
                'image' => 'https://images.unsplash.com/photo-1571212515416-fef01fc43637?w=400&q=80',
            ],
            [
                'slug' => 'ruchi-sabji-masala-blend',
                'name' => 'Ruchi Shahi Sabji Masala',
                'name_or' => 'ରୁଚି ସବଜି ମସଲା',
                'description' => 'Cuttack-crafted aromatic spice mix for daily Odia curries and dalma.',
                'category_id' => $masalaCat->id,
                'brand_id' => $brandMap['ruchi'] ?? null,
                'tax_rate_id' => $tax5?->id,
                'sku' => 'RUC-MAS-001',
                'variant_sku' => 'RUC-MAS-100G',
                'barcode' => '8904001122002',
                'unit' => 'g',
                'unit_value' => 100.00,
                'variant_name' => '100 g Box',
                'mrp' => 62.00,
                'price' => 54.00,
                'cost' => 41.00,
                'stock' => 65.00,
                'low_alert' => false,
                'featured' => true,
                'image' => 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80',
            ],
            [
                'slug' => 'ruchi-roasted-vermicelli-sevai',
                'name' => 'Ruchi Roasted Vermicelli (Simia)',
                'name_or' => 'ରୁଚି ଭଜା ସିମିଆ',
                'description' => 'Non-sticky golden roasted vermicelli ideal for kheer and upma.',
                'category_id' => $catMap['snacks-instant-foods'] ?? 1,
                'brand_id' => $brandMap['ruchi'] ?? null,
                'tax_rate_id' => $tax5?->id,
                'sku' => 'RUC-SEV-001',
                'variant_sku' => 'RUC-SEV-400G',
                'barcode' => '8904001122003',
                'unit' => 'g',
                'unit_value' => 400.00,
                'variant_name' => '400 g Pack',
                'mrp' => 45.00,
                'price' => 39.00,
                'cost' => 31.00,
                'stock' => 55.00,
                'low_alert' => false,
                'featured' => false,
                'image' => 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=400&q=80',
            ],
            [
                'slug' => 'amul-pasteurised-salted-butter',
                'name' => 'Amul Pasteurised Salted Butter',
                'name_or' => 'ଅମୁଲ୍ ଲୁଣିଆ ବଟର',
                'description' => 'Classic creamy Amul butter made from fresh dairy cream.',
                'category_id' => $catMap['dairy-breakfast'] ?? 1,
                'brand_id' => $brandMap['amul'] ?? null,
                'tax_rate_id' => $tax12?->id,
                'sku' => 'AML-BUT-001',
                'variant_sku' => 'AML-BUT-500G',
                'barcode' => '8904001122004',
                'unit' => 'g',
                'unit_value' => 500.00,
                'variant_name' => '500 g Brick',
                'mrp' => 285.00,
                'price' => 270.00,
                'cost' => 248.00,
                'stock' => 6.00,
                'low_alert' => true, // Triggers Low Stock Alert widget cleanly
                'featured' => true,
                'image' => 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&q=80',
            ],
            [
                'slug' => 'amul-fresh-malai-paneer',
                'name' => 'Amul Fresh Malai Paneer',
                'name_or' => 'ଅମୁଲ୍ ତାଜା ପନିର',
                'description' => 'Soft, rich-protein cottage cheese block ready for paneer masala.',
                'category_id' => $catMap['fresh-milk-curd'] ?? $catMap['dairy-breakfast'] ?? 1,
                'brand_id' => $brandMap['amul'] ?? null,
                'tax_rate_id' => $tax5?->id,
                'sku' => 'AML-PAN-001',
                'variant_sku' => 'AML-PAN-200G',
                'barcode' => '8904001122005',
                'unit' => 'g',
                'unit_value' => 200.00,
                'variant_name' => '200 g Pack',
                'mrp' => 95.00,
                'price' => 88.00,
                'cost' => 74.00,
                'stock' => 5.00,
                'low_alert' => true, // Triggers Low Stock Alert widget cleanly
                'featured' => true,
                'image' => 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400&q=80',
            ],
            [
                'slug' => 'fresh-nasik-red-onions',
                'name' => 'Fresh Nasik Red Onions',
                'name_or' => 'ତାଜା ଲାଲ ପିଆଜ',
                'description' => 'Hand-picked firm red onions sourced directly from mandi farms.',
                'category_id' => $catMap['daily-vegetables'] ?? $catMap['fresh-produce'] ?? 1,
                'brand_id' => null,
                'tax_rate_id' => $tax0?->id,
                'sku' => 'FRV-ONI-001',
                'variant_sku' => 'FRV-ONI-1KG',
                'barcode' => '8904001122006',
                'unit' => 'kg',
                'unit_value' => 1.00,
                'variant_name' => '1 kg Net Pack',
                'mrp' => 55.00,
                'price' => 44.00,
                'cost' => 34.00,
                'stock' => 110.00,
                'low_alert' => false,
                'featured' => true,
                'image' => 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=400&q=80',
            ],
            [
                'slug' => 'fresh-farm-hybrid-tomatoes',
                'name' => 'Fresh Farm Tomatoes',
                'name_or' => 'ତାଜା ଦେଶୀ ଟମାଟୋ',
                'description' => 'Juicy vine-ripened farm tomatoes harvested every morning.',
                'category_id' => $catMap['daily-vegetables'] ?? $catMap['fresh-produce'] ?? 1,
                'brand_id' => null,
                'tax_rate_id' => $tax0?->id,
                'sku' => 'FRV-TOM-001',
                'variant_sku' => 'FRV-TOM-500G',
                'barcode' => '8904001122007',
                'unit' => 'g',
                'unit_value' => 500.00,
                'variant_name' => '500 g Pack',
                'mrp' => 36.00,
                'price' => 28.00,
                'cost' => 21.00,
                'stock' => 75.00,
                'low_alert' => false,
                'featured' => false,
                'image' => 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&q=80',
            ],
            [
                'slug' => 'tata-sampann-kala-chana',
                'name' => 'Tata Sampann Unpolished Kala Chana',
                'name_or' => 'ଟାଟା କଳା ଚଣା',
                'description' => 'High-fibre unpolished Bengal gram ideal for ghugni and curries.',
                'category_id' => $catMap['dals-pulses'] ?? $catMap['staples-grains'] ?? 1,
                'brand_id' => $brandMap['tata-sampann'] ?? null,
                'tax_rate_id' => $tax0?->id,
                'sku' => 'TAT-CHN-001',
                'variant_sku' => 'TAT-CHN-1KG',
                'barcode' => '8904001122008',
                'unit' => 'kg',
                'unit_value' => 1.00,
                'variant_name' => '1 kg Pouch',
                'mrp' => 125.00,
                'price' => 109.00,
                'cost' => 92.00,
                'stock' => 48.00,
                'low_alert' => false,
                'featured' => false,
                'image' => 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80',
            ],
            [
                'slug' => 'odisha-parboiled-usuna-rice',
                'name' => 'Odisha Classic Parboiled Usuna Rice',
                'name_or' => 'ଓଡ଼ିଶା ଉଷୁନା ଚାଉଳ',
                'description' => 'Traditional Bargarh boiled rice loved across Odisha households.',
                'category_id' => $catMap['rice-rice-products'] ?? $catMap['staples-grains'] ?? 1,
                'brand_id' => null,
                'tax_rate_id' => $tax0?->id,
                'sku' => 'ODI-USN-001',
                'variant_sku' => 'ODI-USN-5KG',
                'barcode' => '8904001122009',
                'unit' => 'kg',
                'unit_value' => 5.00,
                'variant_name' => '5 kg Bag',
                'mrp' => 310.00,
                'price' => 275.00,
                'cost' => 240.00,
                'stock' => 38.00,
                'low_alert' => false,
                'featured' => true,
                'image' => 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80',
            ],
            [
                'slug' => 'fortune-kachi-ghani-mustard-oil',
                'name' => 'Fortune Kachi Ghani Pure Mustard Oil',
                'name_or' => 'ଫର୍ଚୁନ୍ ସୋରିଷ ତେଲ',
                'description' => 'Strong pungent cold-pressed mustard oil for authentic Odia cooking.',
                'category_id' => $catMap['edible-oils-ghee'] ?? $catMap['staples-grains'] ?? 1,
                'brand_id' => $brandMap['fortune'] ?? null,
                'tax_rate_id' => $tax5?->id,
                'sku' => 'FOR-MST-001',
                'variant_sku' => 'FOR-MST-1L',
                'barcode' => '8904001122010',
                'unit' => 'l',
                'unit_value' => 1.00,
                'variant_name' => '1 Litre Bottle',
                'mrp' => 185.00,
                'price' => 162.00,
                'cost' => 142.00,
                'stock' => 50.00,
                'low_alert' => false,
                'featured' => true,
                'image' => 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80',
            ],
        ];

        $utkalBranch = StoreBranch::where('store_id', $utkal->id)->first();
        $konarkBranch = StoreBranch::where('store_id', $konark->id)->first();
        $silverBranch = StoreBranch::where('store_id', $silverCity->id)->first();

        $createdProducts = [];

        foreach ($itemSpecs as $spec) {
            $product = Product::updateOrCreate(
                ['slug' => $spec['slug']],
                [
                    'category_id' => $spec['category_id'],
                    'brand_id' => $spec['brand_id'],
                    'tax_rate_id' => $spec['tax_rate_id'],
                    'name' => $spec['name'],
                    'name_or' => $spec['name_or'],
                    'description' => $spec['description'],
                    'description_or' => $spec['name_or'],
                    'sku' => $spec['sku'],
                    'barcode' => $spec['barcode'],
                    'unit' => $spec['unit'],
                    'unit_value' => $spec['unit_value'],
                    'status' => 'published',
                    'is_active' => true,
                ]
            );

            $variant = ProductVariant::updateOrCreate(
                ['sku' => $spec['variant_sku']],
                [
                    'product_id' => $product->id,
                    'name' => $spec['variant_name'],
                    'name_or' => $spec['variant_name'],
                    'barcode' => $spec['barcode'],
                    'unit' => $spec['unit'],
                    'unit_value' => $spec['unit_value'],
                    'weight_grams' => $spec['unit'] === 'kg' ? $spec['unit_value'] * 1000 : $spec['unit_value'],
                    'mrp' => $spec['mrp'],
                    'is_default' => true,
                    'is_active' => true,
                ]
            );

            ProductImage::firstOrCreate(
                ['product_id' => $product->id, 'is_primary' => true],
                [
                    'image_url' => $spec['image'],
                    'alt_text' => $spec['name'],
                    'sort_order' => 1,
                ]
            );

            // Stock onto all 3 approved stores with realistic per-store pricing & inventory
            $storeConfigs = [
                [$utkal, $utkalBranch, 'UFM', 0.00, $ownerUtkal?->id],
                [$konark, $konarkBranch, 'KOF', 3.00, $demoUsers['konarkOwner']?->id],
                [$silverCity, $silverBranch, 'SCS', -2.00, $demoUsers['silverOwner']?->id],
            ];

            foreach ($storeConfigs as [$store, $branch, $prefix, $delta, $staffId]) {
                $sellPrice = max(10.00, round($spec['price'] + $delta, 2));
                $sp = StoreProduct::updateOrCreate(
                    ['store_id' => $store->id, 'product_id' => $product->id, 'product_variant_id' => $variant->id],
                    [
                        'branch_id' => $branch?->id,
                        'selling_price' => $sellPrice,
                        'mrp' => $spec['mrp'],
                        'physical_stock' => $spec['stock'],
                        'reserved_stock' => 0.00,
                        'low_stock_threshold' => $spec['low_alert'] ? 12.00 : 10.00,
                        'stock_status' => $spec['low_alert'] ? 'low_stock' : 'in_stock',
                        'is_available' => true,
                        'is_visible' => true,
                        'is_featured' => $spec['featured'],
                        'store_sku' => $prefix . '-' . $spec['variant_sku'],
                    ]
                );

                $batch = InventoryBatch::firstOrCreate(
                    [
                        'store_id' => $store->id,
                        'store_product_id' => $sp->id,
                        'batch_number' => 'DEMO-' . $prefix . '-' . $sp->id,
                    ],
                    [
                        'branch_id' => $branch?->id,
                        'product_id' => $product->id,
                        'product_variant_id' => $variant->id,
                        'quantity_received' => $spec['stock'],
                        'current_quantity' => $spec['stock'],
                        'cost_price' => $spec['cost'],
                        'mrp' => $spec['mrp'],
                        'manufacturing_date' => now()->subDays(10),
                        'expiry_date' => str_contains(strtolower($spec['name']), 'curd') || str_contains(strtolower($spec['name']), 'paneer')
                            ? now()->addDays(6)
                            : now()->addMonths(7),
                        'is_expired' => false,
                        'status' => 'active',
                    ]
                );

                InventoryMovement::firstOrCreate(
                    [
                        'store_id' => $store->id,
                        'store_product_id' => $sp->id,
                        'reference_id' => 'DEMO-INIT-' . $prefix . '-' . $sp->id,
                    ],
                    [
                        'branch_id' => $branch?->id,
                        'batch_id' => $batch->id,
                        'movement_type' => 'opening_stock',
                        'quantity' => $spec['stock'],
                        'direction' => 'in',
                        'physical_stock_before' => 0.00,
                        'physical_stock_after' => $spec['stock'],
                        'reserved_stock_before' => 0.00,
                        'reserved_stock_after' => 0.00,
                        'available_stock_before' => 0.00,
                        'available_stock_after' => $spec['stock'],
                        'unit_cost' => $spec['cost'],
                        'reference_type' => 'initial_setup',
                        'user_id' => $staffId,
                        'notes' => 'Client demonstration opening inventory',
                    ]
                );
            }

            $createdProducts[$spec['slug']] = $product;
        }

        // Also map existing 5 base products onto Konark Organic & Silver City so every store is well stocked
        $existingUfmListings = StoreProduct::where('store_id', $utkal->id)->with('variant')->get();
        foreach ($existingUfmListings as $ufmSp) {
            foreach ([[$konark, $konarkBranch, 'KOF', 2.00], [$silverCity, $silverBranch, 'SCS', -1.00]] as [$store, $branch, $prefix, $delta]) {
                StoreProduct::firstOrCreate(
                    [
                        'store_id' => $store->id,
                        'product_id' => $ufmSp->product_id,
                        'product_variant_id' => $ufmSp->product_variant_id,
                    ],
                    [
                        'branch_id' => $branch?->id,
                        'selling_price' => max(15.00, round((float) $ufmSp->selling_price + $delta, 2)),
                        'mrp' => $ufmSp->mrp,
                        'physical_stock' => 60.00,
                        'reserved_stock' => 0.00,
                        'low_stock_threshold' => 10.00,
                        'stock_status' => 'in_stock',
                        'is_available' => true,
                        'is_visible' => true,
                        'is_featured' => true,
                        'store_sku' => $prefix . '-BASE-' . $ufmSp->product_variant_id,
                    ]
                );
            }
        }

        return [
            'products' => $createdProducts,
            'utkal_listings' => StoreProduct::where('store_id', $utkal->id)->with('product')->get()->keyBy(fn ($sp) => $sp->product->slug),
            'konark_listings' => StoreProduct::where('store_id', $konark->id)->with('product')->get()->keyBy(fn ($sp) => $sp->product->slug),
        ];
    }

    private function seedBanners(Store $utkal, Store $konark): void
    {
        $banners = [
            [
                'title' => 'Fresh Odisha Staples & OMFED Dairy in 20 Mins',
                'title_or' => '୨୦ ମିନିଟ୍‌ରେ ତାଜା ଓଡ଼ିଆ ସାମଗ୍ରୀ ଓ ଓମଫେଡ୍ ଦୁଗ୍ଧ',
                'image_url' => 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&q=80',
                'link_type' => 'store',
                'link_id' => $utkal->id,
                'link_url' => '/stores/utkal-fresh-mart',
                'placement' => 'home_hero',
                'sort_order' => 1,
                'is_active' => true,
                'starts_at' => now()->subDays(5),
                'expires_at' => now()->addMonths(6),
                'click_count' => 148,
            ],
            [
                'title' => 'Up to 15% Off on Konark Organic Harvest',
                'title_or' => 'କୋଣାର୍କ ଅର୍ଗାନିକ୍ ସାମଗ୍ରୀ ଉପରେ ୧୫% ପର୍ଯ୍ୟନ୍ତ ରିହାତି',
                'image_url' => 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=1200&q=80',
                'link_type' => 'store',
                'link_id' => $konark->id,
                'link_url' => '/stores/konark-organic-fresh',
                'placement' => 'home_hero',
                'sort_order' => 2,
                'is_active' => true,
                'starts_at' => now()->subDays(3),
                'expires_at' => now()->addMonths(6),
                'click_count' => 89,
            ],
            [
                'title' => 'Daily Farm Vegetables & Masala Combo Savings',
                'title_or' => 'ଦୈନନ୍ଦିନ ସଜ ପନିପରିବା ଓ ମସଲା କମ୍ବୋ ସଞ୍ଚୟ',
                'image_url' => 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1200&q=80',
                'link_type' => 'none',
                'link_id' => null,
                'link_url' => null,
                'placement' => 'category_banner',
                'sort_order' => 1,
                'is_active' => true,
                'starts_at' => now()->subDays(2),
                'expires_at' => now()->addMonths(6),
                'click_count' => 64,
            ],
        ];

        foreach ($banners as $b) {
            Banner::updateOrCreate(['title' => $b['title']], $b);
        }
    }

    private function seedOrdersAndDeliveries(
        Store $utkal,
        Store $konark,
        Store $silverCity,
        User $customer1,
        User $customer2,
        User $customer3,
        ?User $rider1User,
        User $rider2User,
        array $catalogue
    ): array {
        $utkalBranch = StoreBranch::where('store_id', $utkal->id)->firstOrFail();
        $konarkBranch = StoreBranch::where('store_id', $konark->id)->firstOrFail();
        $rider1Partner = $rider1User ? DeliveryPartner::where('user_id', $rider1User->id)->first() : null;
        $rider2Partner = DeliveryPartner::where('user_id', $rider2User->id)->first();

        $addr1 = UserAddress::where('user_id', $customer1->id)->first();
        $addr2 = UserAddress::where('user_id', $customer2->id)->first();
        $addr3 = UserAddress::where('user_id', $customer3->id)->first();

        $uListings = $catalogue['utkal_listings'];
        $kListings = $catalogue['konark_listings'];

        $pickItems = function ($listings, array $picks): array {
            $lines = [];
            $subtotal = 0.00;
            foreach ($picks as [$slug, $qty]) {
                $sp = $listings[$slug] ?? $listings->first();
                $unitPrice = (float) $sp->selling_price;
                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal += $lineTotal;
                $lines[] = [
                    'store_product_id' => $sp->id,
                    'product_id' => $sp->product_id,
                    'product_name' => $sp->product->name,
                    'product_name_or' => $sp->product->name_or,
                    'unit' => $sp->product->unit ?? 'piece',
                    'unit_price' => $unitPrice,
                    'quantity' => $qty,
                    'tax_rate' => 5.00,
                    'tax_amount' => round($lineTotal * 0.05, 2),
                    'total_amount' => $lineTotal,
                ];
            }
            return [$lines, round($subtotal, 2)];
        };

        $orderSpecs = [
            // 1. Delivered UPI order (Utkal)
            [
                'order_number' => 'OM-DEMO-2026-0001',
                'store' => $utkal,
                'branch' => $utkalBranch,
                'customer' => $customer1,
                'address' => $addr1,
                'rider_user' => $rider1User,
                'rider_partner' => $rider1Partner,
                'status' => 'delivered',
                'lifecycle' => 'delivered',
                'payment_method' => 'upi',
                'payment_status' => 'paid',
                'provider' => 'simulator',
                'pay_method' => 'upi',
                'delivery_fee' => 25.00,
                'packaging_fee' => 15.00,
                'discount_amount' => 50.00,
                'coupon_code' => 'ODIAFIRST',
                'otp' => '2184',
                'placed_at' => now()->subDays(2)->setTime(10, 15),
                'delivered_at' => now()->subDays(2)->setTime(10, 44),
                'items' => $pickItems($uListings, [
                    ['omfed-mishti-doi-cup', 2],
                    ['ruchi-sabji-masala-blend', 2],
                    ['odisha-parboiled-usuna-rice', 1],
                ]),
                'assignment_status' => 'completed',
                'rider_payout' => 45.00,
            ],
            // 2. Delivered COD order (Utkal)
            [
                'order_number' => 'OM-DEMO-2026-0002',
                'store' => $utkal,
                'branch' => $utkalBranch,
                'customer' => $customer3,
                'address' => $addr3,
                'rider_user' => $rider1User,
                'rider_partner' => $rider1Partner,
                'status' => 'delivered',
                'lifecycle' => 'delivered',
                'payment_method' => 'cash_on_delivery',
                'payment_status' => 'paid',
                'provider' => 'cod',
                'pay_method' => 'cash',
                'delivery_fee' => 0.00,
                'packaging_fee' => 15.00,
                'discount_amount' => 0.00,
                'coupon_code' => null,
                'otp' => '7391',
                'placed_at' => now()->subDay()->setTime(17, 10),
                'delivered_at' => now()->subDay()->setTime(17, 38),
                'items' => $pickItems($uListings, [
                    ['fortune-kachi-ghani-mustard-oil', 2],
                    ['fresh-nasik-red-onions', 2],
                    ['amul-fresh-malai-paneer', 1],
                ]),
                'assignment_status' => 'completed',
                'rider_payout' => 40.00,
            ],
            // 3. Delivered UPI order (Konark Organic)
            [
                'order_number' => 'OM-DEMO-2026-0003',
                'store' => $konark,
                'branch' => $konarkBranch,
                'customer' => $customer2,
                'address' => $addr2,
                'rider_user' => $rider2User,
                'rider_partner' => $rider2Partner,
                'status' => 'delivered',
                'lifecycle' => 'delivered',
                'payment_method' => 'upi',
                'payment_status' => 'paid',
                'provider' => 'simulator',
                'pay_method' => 'upi',
                'delivery_fee' => 20.00,
                'packaging_fee' => 15.00,
                'discount_amount' => 30.00,
                'coupon_code' => null,
                'otp' => '5502',
                'placed_at' => now()->subDay()->setTime(11, 20),
                'delivered_at' => now()->subDay()->setTime(11, 49),
                'items' => $pickItems($kListings, [
                    ['tata-sampann-kala-chana', 2],
                    ['fresh-farm-hybrid-tomatoes', 3],
                    ['amul-pasteurised-salted-butter', 1],
                ]),
                'assignment_status' => 'completed',
                'rider_payout' => 50.00,
            ],
            // 4. Out for Delivery (Active Rider Demo - OTP 4829 ready for rider completion)
            [
                'order_number' => 'OM-DEMO-2026-0004',
                'store' => $utkal,
                'branch' => $utkalBranch,
                'customer' => $customer1,
                'address' => $addr1,
                'rider_user' => $rider1User,
                'rider_partner' => $rider1Partner,
                'status' => 'out_for_delivery',
                'lifecycle' => 'out_for_delivery',
                'payment_method' => 'cash_on_delivery',
                'payment_status' => 'pending',
                'provider' => 'cod',
                'pay_method' => 'cash',
                'delivery_fee' => 25.00,
                'packaging_fee' => 15.00,
                'discount_amount' => 0.00,
                'coupon_code' => null,
                'otp' => '4829',
                'placed_at' => now()->subMinutes(35),
                'delivered_at' => null,
                'items' => $pickItems($uListings, [
                    ['omfed-mishti-doi-cup', 2],
                    ['fresh-nasik-red-onions', 2],
                    ['ruchi-roasted-vermicelli-sevai', 2],
                ]),
                'assignment_status' => 'accepted',
                'rider_payout' => 45.00,
            ],
            // 5. Packed & Offered to Rider (Ready for Store/Admin Dispatch & Rider Accept demo)
            [
                'order_number' => 'OM-DEMO-2026-0005',
                'store' => $utkal,
                'branch' => $utkalBranch,
                'customer' => $customer3,
                'address' => $addr3,
                'rider_user' => null,
                'rider_partner' => $rider1Partner,
                'status' => 'ready_for_pickup',
                'lifecycle' => 'packed',
                'payment_method' => 'upi',
                'payment_status' => 'paid',
                'provider' => 'simulator',
                'pay_method' => 'upi',
                'delivery_fee' => 25.00,
                'packaging_fee' => 15.00,
                'discount_amount' => 0.00,
                'coupon_code' => null,
                'otp' => '6173',
                'placed_at' => now()->subMinutes(18),
                'delivered_at' => null,
                'items' => $pickItems($uListings, [
                    ['fortune-kachi-ghani-mustard-oil', 1],
                    ['ruchi-sabji-masala-blend', 3],
                ]),
                'assignment_status' => 'offered',
                'rider_payout' => 42.00,
            ],
            // 6. Newly Confirmed Order (Waiting on Store Portal Accept/Pick/Pack demo)
            [
                'order_number' => 'OM-DEMO-2026-0006',
                'store' => $utkal,
                'branch' => $utkalBranch,
                'customer' => $customer2,
                'address' => $addr2,
                'rider_user' => null,
                'rider_partner' => null,
                'status' => 'confirmed',
                'lifecycle' => 'confirmed',
                'payment_method' => 'upi',
                'payment_status' => 'paid',
                'provider' => 'simulator',
                'pay_method' => 'upi',
                'delivery_fee' => 25.00,
                'packaging_fee' => 15.00,
                'discount_amount' => 0.00,
                'coupon_code' => null,
                'otp' => '9034',
                'placed_at' => now()->subMinutes(8),
                'delivered_at' => null,
                'items' => $pickItems($uListings, [
                    ['odisha-parboiled-usuna-rice', 1],
                    ['tata-sampann-kala-chana', 1],
                    ['fresh-farm-hybrid-tomatoes', 2],
                ]),
                'assignment_status' => null,
                'rider_payout' => 0.00,
            ],
        ];

        $savedOrders = [];

        foreach ($orderSpecs as $spec) {
            [$lineItems, $subtotal] = $spec['items'];
            $totalAmount = round($subtotal + $spec['delivery_fee'] + $spec['packaging_fee'] - $spec['discount_amount'], 2);

            $snapshot = [
                'recipient_name' => $spec['customer']->name,
                'recipient_phone' => $spec['customer']->phone,
                'address_line1' => $spec['address']?->address_line1 ?? 'Saheed Nagar',
                'address_line_1' => $spec['address']?->address_line1 ?? 'Saheed Nagar',
                'landmark' => $spec['address']?->landmark ?? 'Near Main Market',
                'city' => $spec['address']?->city ?? 'Bhubaneswar',
                'town_or_city' => $spec['address']?->city ?? 'Bhubaneswar',
                'pincode' => $spec['address']?->pincode ?? '751007',
                'latitude' => $spec['address']?->latitude ?? 20.2912,
                'longitude' => $spec['address']?->longitude ?? 85.8456,
            ];

            $existing = Order::where('order_number', $spec['order_number'])->first();
            if ($existing) {
                $savedOrders[$spec['order_number']] = $existing;
                continue;
            }

            $order = new Order([
                'uuid' => (string) Str::uuid(),
                'order_number' => $spec['order_number'],
                'customer_id' => $spec['customer']->id,
                'store_id' => $spec['store']->id,
                'branch_id' => $spec['branch']->id,
                'rider_id' => $spec['rider_user']?->id,
                'delivery_address_id' => $spec['address']?->id,
                'customer_name' => $spec['customer']->name,
                'customer_phone' => $spec['customer']->phone ?? '+919437100001',
                'delivery_address_snapshot' => $snapshot,
                'delivery_pincode' => $snapshot['pincode'],
                'status' => $spec['status'],
                'order_lifecycle_status' => $spec['lifecycle'],
                'payment_method' => $spec['payment_method'],
                'payment_status' => $spec['payment_status'],
                'refund_status' => 'none',
                'payment_reference' => $spec['payment_status'] === 'paid' ? 'PAY-' . strtoupper(Str::random(8)) : null,
                'subtotal' => $subtotal,
                'delivery_fee' => $spec['delivery_fee'],
                'packaging_fee' => $spec['packaging_fee'],
                'tax_amount' => 0.00,
                'discount_amount' => $spec['discount_amount'],
                'coupon_code' => $spec['coupon_code'],
                'tip_amount' => 0.00,
                'total_amount' => $totalAmount,
                'refunded_amount' => 0.00,
                'delivery_otp' => $spec['otp'],
                'estimated_delivery_minutes' => 30,
                'special_instructions' => 'Please call on arrival at gate.',
                'placed_at' => $spec['placed_at'],
                'confirmed_at' => $spec['placed_at']->copy()->addMinute(),
                'accepted_at' => in_array($spec['lifecycle'], ['packed', 'out_for_delivery', 'delivered']) ? $spec['placed_at']->copy()->addMinutes(3) : null,
                'packed_at' => in_array($spec['lifecycle'], ['packed', 'out_for_delivery', 'delivered']) ? $spec['placed_at']->copy()->addMinutes(9) : null,
                'rider_assigned_at' => in_array($spec['lifecycle'], ['out_for_delivery', 'delivered']) ? $spec['placed_at']->copy()->addMinutes(11) : null,
                'picked_up_at' => in_array($spec['lifecycle'], ['out_for_delivery', 'delivered']) ? $spec['placed_at']->copy()->addMinutes(15) : null,
                'delivered_at' => $spec['delivered_at'],
            ]);
            $order->created_at = $spec['placed_at'];
            $order->updated_at = $spec['delivered_at'] ?? $spec['placed_at'];
            $order->save();

            foreach ($lineItems as $line) {
                OrderItem::create(array_merge($line, ['order_id' => $order->id]));
            }

            Payment::create([
                'order_id' => $order->id,
                'customer_id' => $spec['customer']->id,
                'provider' => $spec['provider'],
                'method' => $spec['pay_method'],
                'currency' => 'INR',
                'amount' => $totalAmount,
                'status' => $spec['payment_status'] === 'paid' ? 'captured' : 'pending',
                'transaction_reference' => 'TXN-' . $spec['order_number'],
                'captured_at' => $spec['payment_status'] === 'paid' ? $spec['placed_at']->copy()->addMinute() : null,
            ]);

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'from_status' => 'confirmed',
                'to_status' => $spec['lifecycle'],
                'changed_by_user_id' => $spec['customer']->id,
                'changed_by_role' => 'system',
                'notes' => 'Seeded demonstration order milestone',
            ]);

            if ($spec['assignment_status'] && $spec['rider_partner']) {
                $assignment = DeliveryAssignment::create([
                    'order_id' => $order->id,
                    'delivery_partner_id' => $spec['rider_partner']->id,
                    'status' => $spec['assignment_status'],
                    'offered_at' => $spec['placed_at']->copy()->addMinutes(10),
                    'accepted_at' => $spec['assignment_status'] !== 'offered' ? $spec['placed_at']->copy()->addMinutes(11) : null,
                    'expires_at' => now()->addHours(12),
                    'distance_km' => 3.40,
                    'estimated_payout' => $spec['rider_payout'],
                ]);

                if ($spec['assignment_status'] === 'completed') {
                    DeliveryProof::firstOrCreate(
                        ['order_id' => $order->id],
                        [
                            'delivery_partner_id' => $spec['rider_partner']->id,
                            'proof_type' => 'otp',
                            'otp_code' => $spec['otp'],
                            'notes' => 'OTP verified at doorstep for ' . $spec['customer']->name,
                            'verified_at' => $spec['delivered_at'] ?? now(),
                        ]
                    );
                }
            }

            $savedOrders[$spec['order_number']] = $order;
        }

        // Sync realistic rider KPI counters idempotently
        if ($rider1Partner) {
            $completedCount = DeliveryAssignment::where('delivery_partner_id', $rider1Partner->id)->where('status', 'completed')->count();
            $activeCount = DeliveryAssignment::where('delivery_partner_id', $rider1Partner->id)->where('status', 'accepted')->count();
            $earnings = (float) DeliveryAssignment::where('delivery_partner_id', $rider1Partner->id)->where('status', 'completed')->sum('estimated_payout');

            $rider1Partner->update([
                'verification_status' => 'verified',
                'is_online' => true,
                'active_status' => 'active',
                'total_deliveries_completed' => max((int) $rider1Partner->total_deliveries_completed, $completedCount),
                'active_assignments_count' => $activeCount,
                'total_earnings' => max((float) $rider1Partner->total_earnings, $earnings),
            ]);
        }

        return $savedOrders;
    }

    private function seedPosSales(Store $utkal, array $catalogue): void
    {
        $cashier = User::where('email', 'cashier.utkal@odiamart.com')->first();
        $branch = StoreBranch::where('store_id', $utkal->id)->first();
        if (!$cashier || !$branch) {
            return;
        }

        $closedShift = PosShift::firstOrCreate(
            ['shift_code' => 'SHIFT-UFM-DEMO-01'],
            [
                'store_id' => $utkal->id,
                'branch_id' => $branch->id,
                'cashier_user_id' => $cashier->id,
                'opening_cash' => 2000.00,
                'expected_cash' => 2560.00,
                'closing_cash' => 2560.00,
                'cash_difference' => 0.00,
                'sales_count' => 2,
                'total_sales_amount' => 560.00,
                'total_cash_amount' => 310.00,
                'total_upi_amount' => 250.00,
                'total_card_amount' => 0.00,
                'status' => 'closed',
                'started_at' => now()->subDay()->setTime(9, 0),
                'ended_at' => now()->subDay()->setTime(21, 0),
                'closing_notes' => 'Evening cash drawer tallied cleanly.',
            ]
        );

        $openShift = PosShift::firstOrCreate(
            ['shift_code' => 'SHIFT-UFM-DEMO-LIVE'],
            [
                'store_id' => $utkal->id,
                'branch_id' => $branch->id,
                'cashier_user_id' => $cashier->id,
                'opening_cash' => 2500.00,
                'sales_count' => 1,
                'total_sales_amount' => 418.00,
                'total_cash_amount' => 0.00,
                'total_upi_amount' => 418.00,
                'total_card_amount' => 0.00,
                'status' => 'open',
                'started_at' => now()->startOfDay()->addHours(8),
                'opening_notes' => 'Active live demonstration counter shift',
            ]
        );

        $uListings = $catalogue['utkal_listings'];
        $posSpecs = [
            [
                'invoice' => 'OM-POS-DEMO-001',
                'shift' => $closedShift,
                'method' => 'cash',
                'channel' => 'pos_online',
                'customer_name' => 'Walk-in Customer (Bijayini)',
                'customer_phone' => '+919437001122',
                'sold_at' => now()->subDay()->setTime(11, 30),
                'items' => [['fortune-kachi-ghani-mustard-oil', 1], ['fresh-nasik-red-onions', 2], ['omfed-mishti-doi-cup', 1]],
            ],
            [
                'invoice' => 'OM-POS-DEMO-002',
                'shift' => $closedShift,
                'method' => 'upi',
                'channel' => 'pos_offline_synced',
                'customer_name' => 'Debashis Rath',
                'customer_phone' => '+919437001123',
                'sold_at' => now()->subDay()->setTime(18, 45),
                'items' => [['odisha-parboiled-usuna-rice', 1], ['ruchi-sabji-masala-blend', 1]],
            ],
            [
                'invoice' => 'OM-POS-DEMO-003',
                'shift' => $openShift,
                'method' => 'upi',
                'channel' => 'pos_online',
                'customer_name' => 'Prashant Panda',
                'customer_phone' => '+919437001124',
                'sold_at' => now()->subHours(2),
                'items' => [['amul-pasteurised-salted-butter', 1], ['amul-fresh-malai-paneer', 1], ['ruchi-roasted-vermicelli-sevai', 2]],
            ],
        ];

        foreach ($posSpecs as $ps) {
            if (PosSale::where('invoice_number', $ps['invoice'])->exists()) {
                continue;
            }

            $subtotal = 0.00;
            $lines = [];
            foreach ($ps['items'] as [$slug, $qty]) {
                $sp = $uListings[$slug] ?? $uListings->first();
                $unitPrice = (float) $sp->selling_price;
                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal += $lineTotal;
                $lines[] = [
                    'store_product_id' => $sp->id,
                    'product_id' => $sp->product_id,
                    'product_name' => $sp->product->name,
                    'unit' => $sp->product->unit ?? 'piece',
                    'quantity' => $qty,
                    'unit_price' => $unitPrice,
                    'mrp' => $sp->mrp,
                    'discount_amount' => 0.00,
                    'tax_rate' => 0.00,
                    'tax_amount' => 0.00,
                    'total_amount' => $lineTotal,
                ];
            }

            $sale = new PosSale([
                'uuid' => (string) Str::uuid(),
                'invoice_number' => $ps['invoice'],
                'client_sale_uuid' => 'client-' . strtolower($ps['invoice']),
                'store_id' => $utkal->id,
                'branch_id' => $branch->id,
                'pos_shift_id' => $ps['shift']->id,
                'cashier_user_id' => $cashier->id,
                'customer_name' => $ps['customer_name'],
                'customer_phone' => $ps['customer_phone'],
                'subtotal' => $subtotal,
                'discount_type' => 'none',
                'discount_value' => 0.00,
                'discount_amount' => 0.00,
                'tax_amount' => 0.00,
                'rounding_adjustment' => 0.00,
                'total_amount' => $subtotal,
                'payment_status' => 'paid',
                'sale_channel' => $ps['channel'],
                'synced_at' => $ps['sold_at'],
            ]);
            $sale->created_at = $ps['sold_at'];
            $sale->updated_at = $ps['sold_at'];
            $sale->save();

            foreach ($lines as $line) {
                PosSaleItem::create(array_merge($line, [
                    'uuid' => (string) Str::uuid(),
                    'pos_sale_id' => $sale->id,
                ]));
            }

            PosPayment::create([
                'uuid' => (string) Str::uuid(),
                'pos_sale_id' => $sale->id,
                'payment_method' => $ps['method'],
                'amount' => $subtotal,
                'transaction_reference' => strtoupper($ps['method']) . '-' . $ps['invoice'],
                'tendered_amount' => $subtotal,
                'change_returned' => 0.00,
                'status' => 'completed',
            ]);
        }
    }

    private function seedFinanceAndSettlements(Store $utkal, Store $konark, Store $silverCity, array $orders, ?User $superAdmin): void
    {
        // Commission rules for platform default and store tiers
        CommissionRule::firstOrCreate(
            ['name' => 'OdiaMart Standard Marketplace Commission'],
            [
                'store_id' => null,
                'rate_type' => 'percentage',
                'commission_percentage' => 8.00,
                'fixed_commission_amount' => 0.00,
                'priority' => 1,
                'effective_from' => now()->subMonth(),
                'is_active' => true,
            ]
        );

        CommissionRule::firstOrCreate(
            ['name' => 'Utkal Fresh Mart Flagship Partner Rate'],
            [
                'store_id' => $utkal->id,
                'rate_type' => 'percentage',
                'commission_percentage' => 7.50,
                'fixed_commission_amount' => 0.00,
                'priority' => 10,
                'effective_from' => now()->subMonth(),
                'is_active' => true,
            ]
        );

        CommissionRule::firstOrCreate(
            ['name' => 'Konark Organic Partner Commission'],
            [
                'store_id' => $konark->id,
                'rate_type' => 'percentage',
                'commission_percentage' => 8.00,
                'fixed_commission_amount' => 0.00,
                'priority' => 10,
                'effective_from' => now()->subMonth(),
                'is_active' => true,
            ]
        );

        CommissionRule::firstOrCreate(
            ['name' => 'Silver City Partner Commission'],
            [
                'store_id' => $silverCity->id,
                'rate_type' => 'percentage',
                'commission_percentage' => 7.00,
                'fixed_commission_amount' => 0.00,
                'priority' => 10,
                'effective_from' => now()->subMonth(),
                'is_active' => true,
            ]
        );

        /** @var FinancialLedgerService $ledger */
        $ledger = app(FinancialLedgerService::class);
        $ledger->ensureAccountsExist();

        // Guard every journal entry by unique reference so double-entry ledger remains balanced and idempotent
        foreach (['OM-DEMO-2026-0001', 'OM-DEMO-2026-0002', 'OM-DEMO-2026-0003'] as $orderNumber) {
            $order = $orders[$orderNumber] ?? null;
            if (!$order) {
                continue;
            }
            $refCollection = 'DEMO-COL-' . $orderNumber;
            if (FinancialLedger::where('transaction_reference', $refCollection)->doesntExist()) {
                $debitAccount = $order->payment_method === 'cash_on_delivery' ? '1001-CASH' : '1002-GATEWAY-ESCROW';
                $ledger->recordDoubleEntry(
                    'order_payment',
                    $refCollection,
                    $debitAccount,
                    '2001-STORE-PAYABLE',
                    (float) $order->total_amount,
                    "Customer payment collected for {$orderNumber}",
                    $superAdmin?->id
                );

                $commission = round((float) $order->subtotal * 0.075, 2);
                if ($commission > 0) {
                    $ledger->recordDoubleEntry(
                        'commission_charged',
                        'DEMO-COM-' . $orderNumber,
                        '2001-STORE-PAYABLE',
                        '4001-COMMISSION-REVENUE',
                        $commission,
                        "Marketplace commission earned on {$orderNumber}",
                        $superAdmin?->id
                    );
                }

                if ((float) $order->delivery_fee > 0) {
                    $ledger->recordDoubleEntry(
                        'delivery_fee_collected',
                        'DEMO-DLV-' . $orderNumber,
                        '2001-STORE-PAYABLE',
                        '4002-DELIVERY-REVENUE',
                        (float) $order->delivery_fee,
                        "Delivery fee recognized on {$orderNumber}",
                        $superAdmin?->id
                    );
                }
            }
        }

        // Generate an approved settlement statement for Utkal Fresh Mart covering the last 7 days
        if (StoreSettlement::where('store_id', $utkal->id)->doesntExist()) {
            /** @var SettlementService $settlementService */
            $settlementService = app(SettlementService::class);
            $settlement = $settlementService->generateStoreSettlement(
                $utkal,
                now()->subDays(6)->toDateString(),
                now()->toDateString(),
                $superAdmin?->id
            );
            if ($superAdmin) {
                $settlementService->approveSettlement($settlement, $superAdmin);
            }
        }
    }

    private function seedReviewsSupportAndNotifications(
        Store $utkal,
        Store $konark,
        array $orders,
        array $catalogue,
        User $customer1,
        User $customer2,
        ?User $supportAgent,
        ?User $rider1User
    ): void {
        $products = $catalogue['products'];
        $delivered1 = $orders['OM-DEMO-2026-0001'] ?? null;
        $delivered3 = $orders['OM-DEMO-2026-0003'] ?? null;

        $reviewSpecs = [
            [
                'user_id' => $customer1->id,
                'product_id' => $products['omfed-mishti-doi-cup']->id,
                'store_id' => $utkal->id,
                'order_id' => $delivered1?->id,
                'rating' => 5,
                'title' => 'Super fresh and authentic Odisha taste',
                'comment' => 'Delivered chilled in 22 minutes right to Saheed Nagar. Family loved the thick creamy curd.',
                'verified_purchase' => true,
                'status' => 'approved',
                'store_reply' => 'Thank you for shopping with Utkal Fresh Mart!',
                'replied_at' => now()->subDay(),
                'helpful_count' => 11,
            ],
            [
                'user_id' => $customer2->id,
                'product_id' => $products['odisha-parboiled-usuna-rice']->id,
                'store_id' => $utkal->id,
                'order_id' => null,
                'rating' => 5,
                'title' => 'Clean grain, great value 5kg pack',
                'comment' => 'Zero dust and cooks evenly. Glad to get local Usuna rice online without carrying 5kg bags.',
                'verified_purchase' => true,
                'status' => 'approved',
                'helpful_count' => 7,
            ],
            [
                'user_id' => $customer2->id,
                'product_id' => $products['tata-sampann-kala-chana']->id,
                'store_id' => $konark->id,
                'order_id' => $delivered3?->id,
                'rating' => 4,
                'title' => 'Quick delivery to Patia',
                'comment' => 'Good quality pulses and neat eco packaging from Konark Organic.',
                'verified_purchase' => true,
                'status' => 'approved',
                'helpful_count' => 4,
            ],
        ];

        foreach ($reviewSpecs as $rev) {
            Review::firstOrCreate(
                ['user_id' => $rev['user_id'], 'product_id' => $rev['product_id']],
                $rev
            );
        }

        $ticket1 = SupportTicket::firstOrCreate(
            ['ticket_number' => 'TKT-DEMO-2026-001'],
            [
                'uuid' => (string) Str::uuid(),
                'user_id' => $customer1->id,
                'assigned_to' => $supportAgent?->id,
                'order_id' => $delivered1?->id,
                'store_id' => $utkal->id,
                'subject' => 'GST Invoice download for my monthly grocery order',
                'category' => 'order_issue',
                'priority' => 'medium',
                'status' => 'resolved',
                'resolution_notes' => 'Invoice copy shared on registered email and marked resolved.',
                'satisfaction_rating' => 5,
                'resolved_at' => now()->subHours(18),
            ]
        );

        if ($ticket1->messages()->count() === 0) {
            SupportMessage::create([
                'support_ticket_id' => $ticket1->id,
                'sender_id' => $customer1->id,
                'sender_type' => 'customer',
                'message' => 'Namaskar! Could you please send the GST invoice PDF for order OM-DEMO-2026-0001?',
                'is_internal_note' => false,
            ]);
            if ($supportAgent) {
                SupportMessage::create([
                    'support_ticket_id' => $ticket1->id,
                    'sender_id' => $supportAgent->id,
                    'sender_type' => 'agent',
                    'message' => 'Sure! Your tax invoice has been emailed and is ready under Orders > View Receipt.',
                    'is_internal_note' => false,
                ]);
            }
        }

        $ticket2 = SupportTicket::firstOrCreate(
            ['ticket_number' => 'TKT-DEMO-2026-002'],
            [
                'uuid' => (string) Str::uuid(),
                'user_id' => $customer2->id,
                'assigned_to' => $supportAgent?->id,
                'order_id' => $delivered3?->id,
                'store_id' => $konark->id,
                'subject' => 'Add weekend morning delivery slot for Patia',
                'category' => 'general',
                'priority' => 'low',
                'status' => 'in_progress',
            ]
        );

        if ($ticket2->messages()->count() === 0) {
            SupportMessage::create([
                'support_ticket_id' => $ticket2->id,
                'sender_id' => $customer2->id,
                'sender_type' => 'customer',
                'message' => 'Would love a 6:30 AM milk & vegetable delivery slot on Sundays in Patia!',
                'is_internal_note' => false,
            ]);
        }

        // In-App Notifications across customer, store owner & rider
        $utkalOwner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $notificationSpecs = array_filter([
            [
                'user_id' => $customer1->id,
                'event_type' => 'out_for_delivery',
                'title' => 'Rider is on the way with Order OM-DEMO-2026-0004',
                'title_or' => 'ଆପଣଙ୍କ ଅର୍ଡର OM-DEMO-2026-0004 ରାସ୍ତାରେ ଅଛି',
                'body' => 'Share delivery OTP 4829 with Bikash when your groceries arrive.',
                'body_or' => 'ଅର୍ଡର ପାଇବା ପରେ ଡେଲିଭରି OTP 4829 ଦିଅନ୍ତୁ ।',
                'status' => 'delivered',
            ],
            $utkalOwner ? [
                'user_id' => $utkalOwner->id,
                'event_type' => 'low_stock_alert',
                'title' => 'Low stock alert: Amul Fresh Malai Paneer & Amul Butter',
                'title_or' => 'ଷ୍ଟକ୍ କମିଯାଇଛି: ଅମୁଲ୍ ପନିର ଓ ବଟର',
                'body' => 'Only 5 units remaining at Saheed Nagar Flagship Branch. Reorder recommended.',
                'body_or' => 'କେବଳ ୫ ଟି ବାକି ଅଛି । ଦୟାକରି ଶୀଘ୍ର ଷ୍ଟକ୍ ଭର୍ତ୍ତି କରନ୍ତୁ ।',
                'status' => 'delivered',
            ] : null,
            $rider1User ? [
                'user_id' => $rider1User->id,
                'event_type' => 'rider_assigned',
                'title' => 'New pickup ready: OM-DEMO-2026-0005 from Utkal Fresh Mart',
                'title_or' => 'ନୂତନ ଡେଲିଭରି ପ୍ରସ୍ତୁତ: OM-DEMO-2026-0005',
                'body' => 'Saheed Nagar pickup -> 3.4 km route. Estimated payout Rs. 42.',
                'body_or' => 'ସହିଦ ନଗରରୁ ପିକଅପ୍ କରନ୍ତୁ ।',
                'status' => 'delivered',
            ] : null,
        ]);

        foreach ($notificationSpecs as $n) {
            Notification::firstOrCreate(
                ['user_id' => $n['user_id'], 'title' => $n['title']],
                array_merge($n, ['channel' => 'in_app'])
            );
        }
    }
}
