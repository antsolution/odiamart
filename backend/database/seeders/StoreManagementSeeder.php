<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\DeliveryZone;
use App\Models\DeliveryZonePincode;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreDocument;
use App\Models\StoreHour;
use App\Models\StoreStaff;
use App\Models\User;
use Illuminate\Database\Seeder;

class StoreManagementSeeder extends Seeder
{
    public function run(): void
    {
        $superAdmin = User::where('email', 'admin@odiamart.com')->first();
        $utkalOwner = User::where('email', 'owner.utkal@odiamart.com')->first();
        $utkalManager = User::where('email', 'manager.utkal@odiamart.com')->first();
        $utkalCashier = User::where('email', 'cashier.utkal@odiamart.com')->first();
        $utkalInventory = User::where('email', 'inventory.utkal@odiamart.com')->first();
        $utkalPicker = User::where('email', 'picker.utkal@odiamart.com')->first();
        $utkalDispatch = User::where('email', 'dispatch.utkal@odiamart.com')->first();

        // 1. Store: Utkal Fresh Mart (Approved & Active)
        $utkalStore = Store::updateOrCreate(
            ['slug' => 'utkal-fresh-mart'],
            [
                'name' => 'Utkal Fresh Mart',
                'owner_name' => 'Pradeep Pattanaik',
                'contact_phone' => '+916742589012',
                'contact_email' => 'contact@utkalfresh.in',
                'address' => 'Plot No. 142, Saheed Nagar Main Road, Near Maharishi College Ground',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751007',
                'pan_number' => 'AAACU1234D',
                'gst_number' => '21AAACU1234D1Z5',
                'fssai_license_number' => '12024001000123',
                'fssai_expiry_date' => '2028-12-31',
                'bank_account_name' => 'Utkal Fresh Mart Private Limited',
                'bank_account_number' => '38920192841',
                'bank_ifsc' => 'SBIN0001234',
                'bank_name' => 'State Bank of India',
                'bank_branch' => 'Saheed Nagar Branch',
                'logo_url' => 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=200&q=80',
                'banner_url' => 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80',
                'store_images' => [
                    'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=600&q=80',
                    'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&q=80'
                ],
                'verification_status' => 'approved',
                'commission_rate' => 7.50,
                'is_active' => true,
                'verified_at' => now(),
                'verified_by' => $superAdmin?->id,
                'operating_hours_notes' => 'Open 7 days a week, 7:00 AM to 10:00 PM with express 20-30 min delivery.',
            ]
        );

        // Branch 1: Saheed Nagar Flagship
        $saheedNagar = StoreBranch::updateOrCreate(
            ['branch_code' => 'UFM-BBSR-01'],
            [
                'store_id' => $utkalStore->id,
                'name' => 'Saheed Nagar Flagship Branch',
                'slug' => 'saheed-nagar',
                'contact_phone' => '+916742589013',
                'contact_email' => 'saheednagar@utkalfresh.in',
                'address_line1' => 'Plot No. 142, Saheed Nagar Main Road',
                'address_line2' => 'Near Maharishi College Ground',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751007',
                'latitude' => 20.2912000,
                'longitude' => 85.8456000,
                'delivery_radius_km' => 7.5,
                'is_active' => true,
                'is_accepting_orders' => true,
                'status' => 'active',
            ]
        );

        // Branch 2: Nayapalli Express Branch
        $nayapalli = StoreBranch::updateOrCreate(
            ['branch_code' => 'UFM-BBSR-02'],
            [
                'store_id' => $utkalStore->id,
                'name' => 'Nayapalli Express Branch',
                'slug' => 'nayapalli-express',
                'contact_phone' => '+916742589014',
                'contact_email' => 'nayapalli@utkalfresh.in',
                'address_line1' => 'Plot No. 88, IRC Village Main Road',
                'address_line2' => 'Opposite CRP Square Metro Mart',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751015',
                'latitude' => 20.3015000,
                'longitude' => 85.8234000,
                'delivery_radius_km' => 6.0,
                'is_active' => true,
                'is_accepting_orders' => true,
                'status' => 'active',
            ]
        );

        // Operating hours for branches
        $days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        foreach ([$saheedNagar, $nayapalli] as $branch) {
            foreach ($days as $day) {
                StoreHour::updateOrCreate(
                    ['branch_id' => $branch->id, 'day_of_week' => $day],
                    [
                        'store_id' => $utkalStore->id,
                        'open_time' => '07:00:00',
                        'close_time' => '22:00:00',
                        'is_closed' => false,
                    ]
                );
            }
        }

        // Delivery Zones for Saheed Nagar Branch
        $saheedZone = DeliveryZone::updateOrCreate(
            ['name' => 'Saheed Nagar & VSS Nagar Core Hub', 'branch_id' => $saheedNagar->id],
            [
                'max_delivery_distance_km' => 5.0,
                'base_delivery_fee' => 25.00,
                'free_delivery_threshold' => 499.00,
                'estimated_delivery_minutes_min' => 20,
                'estimated_delivery_minutes_max' => 35,
                'is_active' => true,
            ]
        );

        foreach (['751007', '751010', '751012'] as $pincode) {
            DeliveryZonePincode::firstOrCreate([
                'delivery_zone_id' => $saheedZone->id,
                'pincode' => $pincode,
            ], [
                'locality_name' => $pincode === '751007' ? 'Saheed Nagar' : ($pincode === '751010' ? 'VSS Nagar' : 'Rasulgarh'),
                'is_serviceable' => true,
            ]);
        }

        // Delivery Zones for Nayapalli Branch
        $nayapalliZone = DeliveryZone::updateOrCreate(
            ['name' => 'Nayapalli & Jayadev Vihar Express', 'branch_id' => $nayapalli->id],
            [
                'max_delivery_distance_km' => 6.0,
                'base_delivery_fee' => 29.00,
                'free_delivery_threshold' => 499.00,
                'estimated_delivery_minutes_min' => 25,
                'estimated_delivery_minutes_max' => 40,
                'is_active' => true,
            ]
        );

        foreach (['751015', '751013'] as $pincode) {
            DeliveryZonePincode::firstOrCreate([
                'delivery_zone_id' => $nayapalliZone->id,
                'pincode' => $pincode,
            ], [
                'locality_name' => $pincode === '751015' ? 'IRC Village & Nayapalli' : 'Jayadev Vihar',
                'is_serviceable' => true,
            ]);
        }

        // Store Documents for Utkal Fresh Mart
        $documents = [
            [
                'document_type' => 'fssai_license',
                'document_number' => '12024001000123',
                'file_name' => 'utkal_fssai_license_2028.pdf',
                'file_path' => 'documents/stores/utkal_fssai_license.pdf',
                'status' => 'approved',
                'verified_at' => now(),
                'verified_by' => $superAdmin?->id,
            ],
            [
                'document_type' => 'gst_certificate',
                'document_number' => '21AAACU1234D1Z5',
                'file_name' => 'utkal_gst_certificate_odisha.pdf',
                'file_path' => 'documents/stores/utkal_gst_certificate.pdf',
                'status' => 'approved',
                'verified_at' => now(),
                'verified_by' => $superAdmin?->id,
            ],
            [
                'document_type' => 'pan_card',
                'document_number' => 'AAACU1234D',
                'file_name' => 'utkal_pan_card.pdf',
                'file_path' => 'documents/stores/utkal_pan_card.pdf',
                'status' => 'approved',
                'verified_at' => now(),
                'verified_by' => $superAdmin?->id,
            ],
            [
                'document_type' => 'bank_passbook_or_cheque',
                'document_number' => 'SBIN0001234-CHEQUE',
                'file_name' => 'sbi_cancelled_cheque.pdf',
                'file_path' => 'documents/stores/sbi_cancelled_cheque.pdf',
                'status' => 'approved',
                'verified_at' => now(),
                'verified_by' => $superAdmin?->id,
            ],
            [
                'document_type' => 'store_exterior_image',
                'document_number' => null,
                'file_name' => 'utkal_storefront_flagship.jpg',
                'file_path' => 'documents/stores/utkal_storefront.jpg',
                'status' => 'approved',
                'verified_at' => now(),
                'verified_by' => $superAdmin?->id,
            ],
        ];

        foreach ($documents as $doc) {
            StoreDocument::updateOrCreate(
                ['store_id' => $utkalStore->id, 'document_type' => $doc['document_type']],
                array_merge($doc, ['mime_type' => 'application/pdf', 'file_size_bytes' => 245000])
            );
        }

        // Store Staff for Utkal Fresh Mart
        if ($utkalOwner) {
            StoreStaff::updateOrCreate(
                ['store_id' => $utkalStore->id, 'user_id' => $utkalOwner->id, 'store_role' => 'owner'],
                ['is_primary' => true, 'is_active' => true]
            );
        }
        if ($utkalManager) {
            StoreStaff::updateOrCreate(
                ['store_id' => $utkalStore->id, 'branch_id' => $saheedNagar->id, 'user_id' => $utkalManager->id, 'store_role' => 'manager'],
                ['is_primary' => true, 'is_active' => true]
            );
        }
        if ($utkalCashier) {
            StoreStaff::updateOrCreate(
                ['store_id' => $utkalStore->id, 'branch_id' => $saheedNagar->id, 'user_id' => $utkalCashier->id, 'store_role' => 'cashier'],
                ['is_primary' => true, 'is_active' => true]
            );
        }
        if ($utkalInventory) {
            StoreStaff::updateOrCreate(
                ['store_id' => $utkalStore->id, 'branch_id' => $saheedNagar->id, 'user_id' => $utkalInventory->id, 'store_role' => 'inventory_manager'],
                ['is_primary' => false, 'is_active' => true]
            );
        }
        if ($utkalPicker) {
            StoreStaff::updateOrCreate(
                ['store_id' => $utkalStore->id, 'branch_id' => $saheedNagar->id, 'user_id' => $utkalPicker->id, 'store_role' => 'order_picker'],
                ['is_primary' => false, 'is_active' => true]
            );
        }
        if ($utkalDispatch) {
            StoreStaff::updateOrCreate(
                ['store_id' => $utkalStore->id, 'branch_id' => $saheedNagar->id, 'user_id' => $utkalDispatch->id, 'store_role' => 'delivery_manager'],
                ['is_primary' => false, 'is_active' => true]
            );
        }

        // 2. Store: Kalinga Mega Bazaar (Pending Verification)
        $kalingaStore = Store::updateOrCreate(
            ['slug' => 'kalinga-mega-bazaar'],
            [
                'name' => 'Kalinga Mega Bazaar',
                'owner_name' => 'Debabrata Mohanty',
                'contact_phone' => '+916712345678',
                'contact_email' => 'support@kalingabazaar.com',
                'address' => 'Plot 55, Badambadi Bus Stand Road',
                'town' => 'Cuttack',
                'district' => 'Cuttack',
                'state' => 'Odisha',
                'pincode' => '753012',
                'pan_number' => 'BBBKP5678E',
                'gst_number' => '21BBBKP5678E1Z8',
                'fssai_license_number' => '12024002000456',
                'fssai_expiry_date' => '2027-08-15',
                'bank_account_name' => 'Kalinga Mega Bazaar LLP',
                'bank_account_number' => '5010029384728',
                'bank_ifsc' => 'HDFC0000345',
                'bank_name' => 'HDFC Bank',
                'bank_branch' => 'Badambadi Branch, Cuttack',
                'logo_url' => 'https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=200&q=80',
                'verification_status' => 'pending',
                'commission_rate' => 8.00,
                'is_active' => true,
                'operating_hours_notes' => 'Daily 08:00 AM to 09:30 PM',
            ]
        );

        $badambadiBranch = StoreBranch::updateOrCreate(
            ['branch_code' => 'KMB-CTC-01'],
            [
                'store_id' => $kalingaStore->id,
                'name' => 'Badambadi Central Branch',
                'slug' => 'badambadi-central',
                'contact_phone' => '+916712345679',
                'contact_email' => 'badambadi@kalingabazaar.com',
                'address_line1' => 'Badambadi Bus Stand Road',
                'town' => 'Cuttack',
                'district' => 'Cuttack',
                'state' => 'Odisha',
                'pincode' => '753012',
                'latitude' => 20.4578000,
                'longitude' => 85.8752000,
                'delivery_radius_km' => 6.0,
                'is_active' => true,
                'is_accepting_orders' => false,
                'status' => 'active',
            ]
        );

        foreach ($days as $day) {
            StoreHour::updateOrCreate(
                ['branch_id' => $badambadiBranch->id, 'day_of_week' => $day],
                [
                    'store_id' => $kalingaStore->id,
                    'open_time' => '08:00:00',
                    'close_time' => '21:30:00',
                    'is_closed' => false,
                ]
            );
        }

        StoreDocument::updateOrCreate(
            ['store_id' => $kalingaStore->id, 'document_type' => 'fssai_license'],
            [
                'document_number' => '12024002000456',
                'file_name' => 'kalinga_fssai_pending.pdf',
                'file_path' => 'documents/stores/kalinga_fssai.pdf',
                'status' => 'pending',
                'mime_type' => 'application/pdf',
                'file_size_bytes' => 195000,
            ]
        );

        StoreDocument::updateOrCreate(
            ['store_id' => $kalingaStore->id, 'document_type' => 'gst_certificate'],
            [
                'document_number' => '21BBBKP5678E1Z8',
                'file_name' => 'kalinga_gst_pending.pdf',
                'file_path' => 'documents/stores/kalinga_gst.pdf',
                'status' => 'pending',
                'mime_type' => 'application/pdf',
                'file_size_bytes' => 210000,
            ]
        );

        // 3. Store: Maa Tarini Supermarket (Under Review)
        $maaTarini = Store::updateOrCreate(
            ['slug' => 'maa-tarini-supermarket'],
            [
                'name' => 'Maa Tarini Supermarket',
                'owner_name' => 'Ramesh Chandra Sahu',
                'contact_phone' => '+916802223344',
                'contact_email' => 'contact@maatarinigrocery.in',
                'address' => 'Gandhi Nagar Main Road',
                'town' => 'Berhampur',
                'district' => 'Ganjam',
                'state' => 'Odisha',
                'pincode' => '760001',
                'pan_number' => 'CCCMT7788A',
                'gst_number' => '21CCCMT7788A1Z2',
                'fssai_license_number' => '12024003000789',
                'fssai_expiry_date' => '2026-10-31',
                'bank_account_name' => 'Maa Tarini Supermarket',
                'bank_account_number' => '200192837465',
                'bank_ifsc' => 'PUNB0023400',
                'bank_name' => 'Punjab National Bank',
                'bank_branch' => 'Gandhi Nagar, Berhampur',
                'logo_url' => 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=200&q=80',
                'verification_status' => 'under_review',
                'commission_rate' => 8.00,
                'is_active' => true,
                'operating_hours_notes' => 'Daily 07:30 AM to 10:00 PM',
            ]
        );

        $berhampurBranch = StoreBranch::updateOrCreate(
            ['branch_code' => 'MTS-BAM-01'],
            [
                'store_id' => $maaTarini->id,
                'name' => 'Gandhi Nagar Central Branch',
                'slug' => 'gandhi-nagar-central',
                'contact_phone' => '+916802223345',
                'contact_email' => 'berhampur@maatarinigrocery.in',
                'address_line1' => 'Plot 10, Gandhi Nagar Main Road',
                'town' => 'Berhampur',
                'district' => 'Ganjam',
                'state' => 'Odisha',
                'pincode' => '760001',
                'latitude' => 19.3149000,
                'longitude' => 84.7941000,
                'delivery_radius_km' => 5.5,
                'is_active' => true,
                'is_accepting_orders' => false,
                'status' => 'active',
            ]
        );

        foreach ($days as $day) {
            StoreHour::updateOrCreate(
                ['branch_id' => $berhampurBranch->id, 'day_of_week' => $day],
                [
                    'store_id' => $maaTarini->id,
                    'open_time' => '07:30:00',
                    'close_time' => '22:00:00',
                    'is_closed' => false,
                ]
            );
        }

        AuditLog::record('system.seeded_stores', null, null, ['status' => 'complete', 'stores_seeded' => 3]);
    }
}
