<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductImage;
use App\Models\ProductTaxRate;
use App\Models\ProductVariant;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Database\Seeder;

class ProductCatalogueSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Tax Rates
        $tax0 = ProductTaxRate::firstOrCreate(['name' => 'GST 0% (Exempt Produce & Fresh Milk)'], ['rate' => 0.00, 'hsn_code' => '0401']);
        $tax5 = ProductTaxRate::firstOrCreate(['name' => 'GST 5% (Packaged Staples & Edible Oils)'], ['rate' => 5.00, 'hsn_code' => '1101']);
        $tax12 = ProductTaxRate::firstOrCreate(['name' => 'GST 12% (Processed Foods & Vermicelli)'], ['rate' => 12.00, 'hsn_code' => '1902']);
        $tax18 = ProductTaxRate::firstOrCreate(['name' => 'GST 18% (Personal & Household Care)'], ['rate' => 18.00, 'hsn_code' => '3402']);

        // 2. Root Categories
        $staples = Category::firstOrCreate(['slug' => 'staples-grains'], [
            'name' => 'Staples & Grains',
            'name_or' => 'ଡାଲି ଏବଂ ଶସ୍ୟ',
            'description' => 'Daily whole grains, flours, pulses, rice, and edible oils.',
            'image_url' => 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300&q=80',
            'icon_url' => '🌾',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $dairy = Category::firstOrCreate(['slug' => 'dairy-breakfast'], [
            'name' => 'Dairy & Breakfast',
            'name_or' => 'ଦୁଗ୍ଧ ଏବଂ ଜଳଖିଆ',
            'description' => 'Fresh milk, curd, paneer, butter, and cow ghee.',
            'image_url' => 'https://images.unsplash.com/photo-1528750997573-59b89d56f4f7?w=300&q=80',
            'icon_url' => '🥛',
            'sort_order' => 2,
            'is_active' => true,
        ]);

        $produce = Category::firstOrCreate(['slug' => 'fresh-produce'], [
            'name' => 'Fresh Fruits & Vegetables',
            'name_or' => 'ତାଜା ପନିପରିବା ଏବଂ ଫଳ',
            'description' => 'Farm-fresh daily vegetables and seasonal fruits.',
            'image_url' => 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?w=300&q=80',
            'icon_url' => '🥦',
            'sort_order' => 3,
            'is_active' => true,
        ]);

        $snacks = Category::firstOrCreate(['slug' => 'snacks-instant-foods'], [
            'name' => 'Snacks & Instant Foods',
            'name_or' => 'ସ୍ନାକ୍ସ ଏବଂ ସେଭେଇଁ',
            'description' => 'Biscuits, noodles, vermicelli, and traditional Odisha sweets.',
            'image_url' => 'https://images.unsplash.com/photo-1621996346565-e3d5d6281691?w=300&q=80',
            'icon_url' => '🍪',
            'sort_order' => 4,
            'is_active' => true,
        ]);

        // Subcategories
        $attaCat = Category::firstOrCreate(['slug' => 'atta-flours'], [
            'parent_id' => $staples->id,
            'name' => 'Atta & Flours',
            'name_or' => 'ଅଟା ଏବଂ ମଇଦା',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $riceCat = Category::firstOrCreate(['slug' => 'rice-rice-products'], [
            'parent_id' => $staples->id,
            'name' => 'Rice & Rice Products',
            'name_or' => 'ଚାଉଳ ଏବଂ ଚୁଡ଼ା',
            'sort_order' => 2,
            'is_active' => true,
        ]);

        $dalCat = Category::firstOrCreate(['slug' => 'dals-pulses'], [
            'parent_id' => $staples->id,
            'name' => 'Dals & Pulses',
            'name_or' => 'ଡାଲି',
            'sort_order' => 3,
            'is_active' => true,
        ]);

        $oilCat = Category::firstOrCreate(['slug' => 'edible-oils-ghee'], [
            'parent_id' => $staples->id,
            'name' => 'Edible Oils & Ghee',
            'name_or' => 'ଖାଇବା ତେଲ ଏବଂ ଘିଅ',
            'sort_order' => 4,
            'is_active' => true,
        ]);

        $milkCat = Category::firstOrCreate(['slug' => 'fresh-milk-curd'], [
            'parent_id' => $dairy->id,
            'name' => 'Fresh Milk & Curd',
            'name_or' => 'ଦୁଧ ଏବଂ ଦହି',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $vegCat = Category::firstOrCreate(['slug' => 'daily-vegetables'], [
            'parent_id' => $produce->id,
            'name' => 'Daily Vegetables',
            'name_or' => 'ଦୈନିକ ପନିପରିବା',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        // 3. Brands
        $omfed = Brand::firstOrCreate(['slug' => 'omfed'], [
            'name' => 'OMFED',
            'name_or' => 'ଓମଫେଡ୍',
            'description' => 'Odisha State Cooperative Milk Producers Federation Ltd.',
            'logo_url' => 'https://images.unsplash.com/photo-1527153857715-3908f2ae5e81?w=100&q=80',
            'is_active' => true,
        ]);

        $aashirvaad = Brand::firstOrCreate(['slug' => 'aashirvaad'], [
            'name' => 'Aashirvaad',
            'name_or' => 'ଆଶୀର୍ବାଦ',
            'description' => 'Pure chakki whole wheat flours & staples from ITC.',
            'is_active' => true,
        ]);

        $tata = Brand::firstOrCreate(['slug' => 'tata-sampann'], [
            'name' => 'Tata Sampann',
            'name_or' => 'ଟାଟା ସମ୍ପନ୍ନ',
            'description' => 'Unpolished natural protein-rich pulses.',
            'is_active' => true,
        ]);

        $fortune = Brand::firstOrCreate(['slug' => 'fortune'], [
            'name' => 'Fortune',
            'name_or' => 'ଫର୍ଚୁନ୍',
            'description' => 'High quality healthy edible cooking oils.',
            'is_active' => true,
        ]);

        $amul = Brand::firstOrCreate(['slug' => 'amul'], [
            'name' => 'Amul',
            'name_or' => 'ଅମୁଲ୍',
            'description' => 'The Taste of India dairy products.',
            'is_active' => true,
        ]);

        $ruchi = Brand::firstOrCreate(['slug' => 'ruchi'], [
            'name' => 'Ruchi',
            'name_or' => 'ରୁଚି',
            'description' => 'Odisha premier spices, vermicelli and food products from Cuttack.',
            'is_active' => true,
        ]);

        // 4. Products & Variants

        // PRODUCT 1: Aashirvaad Atta
        $atta = Product::updateOrCreate(
            ['slug' => 'aashirvaad-shudh-chakki-atta'],
            [
                'category_id' => $attaCat->id,
                'brand_id' => $aashirvaad->id,
                'tax_rate_id' => $tax5->id,
                'name' => 'Aashirvaad Shudh Chakki Whole Wheat Atta',
                'name_or' => 'ଆଶୀର୍ବାଦ ଶୁଦ୍ଧ ଚକି ଗହମ ଅଟା',
                'description' => 'Made from 100% pure whole wheat grains ground in traditional chakki process for softest rotis.',
                'description_or' => '୧୦୦% ଶୁଦ୍ଧ ଚକି ପିସା ଗହମ ଅଟା, ନରମ ରୁଟି ପାଇଁ ଉତ୍ତମ ।',
                'sku' => 'ASH-WHT-001',
                'barcode' => '8901030383741',
                'unit' => 'kg',
                'unit_value' => 1.00,
                'is_weight_based' => false,
                'status' => 'published',
                'is_active' => true,
            ]
        );

        $vAtta1kg = ProductVariant::updateOrCreate(
            ['sku' => 'ASH-WHT-1KG'],
            [
                'product_id' => $atta->id,
                'name' => '1 kg',
                'name_or' => '୧ କିଲୋ',
                'barcode' => '8901030383741',
                'unit' => 'kg',
                'unit_value' => 1.00,
                'weight_grams' => 1000.00,
                'mrp' => 65.00,
                'is_default' => true,
                'is_active' => true,
            ]
        );

        $vAtta5kg = ProductVariant::updateOrCreate(
            ['sku' => 'ASH-WHT-5KG'],
            [
                'product_id' => $atta->id,
                'name' => '5 kg',
                'name_or' => '୫ କିଲୋ',
                'barcode' => '8901030383742',
                'unit' => 'kg',
                'unit_value' => 5.00,
                'weight_grams' => 5000.00,
                'mrp' => 310.00,
                'is_default' => false,
                'is_active' => true,
            ]
        );

        $vAtta10kg = ProductVariant::updateOrCreate(
            ['sku' => 'ASH-WHT-10KG'],
            [
                'product_id' => $atta->id,
                'name' => '10 kg',
                'name_or' => '୧୦ କିଲୋ',
                'barcode' => '8901030383743',
                'unit' => 'kg',
                'unit_value' => 10.00,
                'weight_grams' => 10000.00,
                'mrp' => 595.00,
                'is_default' => false,
                'is_active' => true,
            ]
        );

        ProductImage::firstOrCreate(
            ['product_id' => $atta->id, 'is_primary' => true],
            [
                'image_url' => 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
                'alt_text' => 'Aashirvaad Chakki Atta Pack',
                'sort_order' => 1,
            ]
        );

        ProductAttribute::firstOrCreate(
            ['product_id' => $atta->id, 'attribute_name' => 'Dietary Preference'],
            [
                'attribute_value' => '100% Vegetarian',
                'attribute_name_or' => 'ଖାଦ୍ୟ ପ୍ରକାର',
                'attribute_value_or' => 'ଶାକାହାରୀ',
            ]
        );

        // PRODUCT 2: OMFED Toned Milk
        $milk = Product::updateOrCreate(
            ['slug' => 'omfed-premium-toned-fresh-milk'],
            [
                'category_id' => $milkCat->id,
                'brand_id' => $omfed->id,
                'tax_rate_id' => $tax0->id,
                'name' => 'OMFED Premium Toned Fresh Milk',
                'name_or' => 'ଓମଫେଡ୍ ଟୋଣ୍ଡ ତାଜା ଦୁଧ',
                'description' => 'Fresh pasteurized homogenized toned milk rich in calcium and natural vitamin A.',
                'description_or' => 'ଓଡ଼ିଶାର ନିର୍ଭରଯୋଗ୍ୟ ତାଜା ଦୁଧ ।',
                'sku' => 'OMF-MLK-001',
                'barcode' => '8906012340011',
                'unit' => 'packet',
                'unit_value' => 1.00,
                'status' => 'published',
                'is_active' => true,
            ]
        );

        $vMilk500ml = ProductVariant::updateOrCreate(
            ['sku' => 'OMF-MLK-500ML'],
            [
                'product_id' => $milk->id,
                'name' => '500 ml Pouch',
                'name_or' => '୫୦୦ ମିଲି ପାଉଚ୍',
                'barcode' => '8906012340011',
                'unit' => 'ml',
                'unit_value' => 500.00,
                'weight_grams' => 500.00,
                'mrp' => 26.00,
                'is_default' => true,
                'is_active' => true,
            ]
        );

        $vMilk1L = ProductVariant::updateOrCreate(
            ['sku' => 'OMF-MLK-1L'],
            [
                'product_id' => $milk->id,
                'name' => '1 Litre Pouch',
                'name_or' => '୧ ଲିଟର ପାଉଚ୍',
                'barcode' => '8906012340012',
                'unit' => 'l',
                'unit_value' => 1.00,
                'weight_grams' => 1000.00,
                'mrp' => 50.00,
                'is_default' => false,
                'is_active' => true,
            ]
        );

        ProductImage::firstOrCreate(
            ['product_id' => $milk->id, 'is_primary' => true],
            [
                'image_url' => 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80',
                'alt_text' => 'OMFED Fresh Milk',
                'sort_order' => 1,
            ]
        );

        // PRODUCT 3: Tata Sampann Toor Dal
        $toor = Product::updateOrCreate(
            ['slug' => 'tata-sampann-unpolished-toor-dal'],
            [
                'category_id' => $dalCat->id,
                'brand_id' => $tata->id,
                'tax_rate_id' => $tax5->id,
                'name' => 'Tata Sampann Unpolished Toor Dal',
                'name_or' => 'ଟାଟା ସମ୍ପନ୍ନ ହରଡ଼ ଡାଲି',
                'description' => 'Unpolished pigeon pea pulses retaining natural dietary fiber and rich protein.',
                'description_or' => 'ପ୍ରାକୃତିକ ପୋଷକତତ୍ତ୍ୱ ଯୁକ୍ତ ହରଡ଼ ଡାଲି ।',
                'sku' => 'TAT-DAL-001',
                'barcode' => '8901020304011',
                'unit' => 'kg',
                'unit_value' => 1.00,
                'status' => 'published',
                'is_active' => true,
            ]
        );

        $vToor500g = ProductVariant::updateOrCreate(
            ['sku' => 'TAT-DAL-500G'],
            [
                'product_id' => $toor->id,
                'name' => '500 g',
                'name_or' => '୫୦୦ ଗ୍ରାମ',
                'barcode' => '8901020304011',
                'unit' => 'g',
                'unit_value' => 500.00,
                'weight_grams' => 500.00,
                'mrp' => 110.00,
                'is_default' => false,
                'is_active' => true,
            ]
        );

        $vToor1kg = ProductVariant::updateOrCreate(
            ['sku' => 'TAT-DAL-1KG'],
            [
                'product_id' => $toor->id,
                'name' => '1 kg',
                'name_or' => '୧ କିଲୋ',
                'barcode' => '8901020304012',
                'unit' => 'kg',
                'unit_value' => 1.00,
                'weight_grams' => 1000.00,
                'mrp' => 215.00,
                'is_default' => true,
                'is_active' => true,
            ]
        );

        ProductImage::firstOrCreate(
            ['product_id' => $toor->id, 'is_primary' => true],
            [
                'image_url' => 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80',
                'alt_text' => 'Tata Sampann Toor Dal',
                'sort_order' => 1,
            ]
        );

        // PRODUCT 4: Fortune Sunflower Oil
        $oil = Product::updateOrCreate(
            ['slug' => 'fortune-sunlite-refined-sunflower-oil'],
            [
                'category_id' => $oilCat->id,
                'brand_id' => $fortune->id,
                'tax_rate_id' => $tax5->id,
                'name' => 'Fortune Sunlite Refined Sunflower Oil',
                'name_or' => 'ଫର୍ଚୁନ୍ ସୂର୍ଯ୍ୟମୁଖୀ ଖାଇବା ତେଲ',
                'description' => 'Light, healthy and easy to digest refined sunflower oil enriched with vitamins.',
                'description_or' => 'ସ୍ୱାସ୍ଥ୍ୟକର ସୂର୍ଯ୍ୟମୁଖୀ ତେଲ ।',
                'sku' => 'FOR-OIL-001',
                'barcode' => '8906007281011',
                'unit' => 'l',
                'unit_value' => 1.00,
                'status' => 'published',
                'is_active' => true,
            ]
        );

        $vOil1L = ProductVariant::updateOrCreate(
            ['sku' => 'FOR-OIL-1L'],
            [
                'product_id' => $oil->id,
                'name' => '1 Litre Pouch',
                'name_or' => '୧ ଲିଟର ପାଉଚ୍',
                'barcode' => '8906007281011',
                'unit' => 'l',
                'unit_value' => 1.00,
                'weight_grams' => 910.00,
                'mrp' => 160.00,
                'is_default' => true,
                'is_active' => true,
            ]
        );

        ProductImage::firstOrCreate(
            ['product_id' => $oil->id, 'is_primary' => true],
            [
                'image_url' => 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80',
                'alt_text' => 'Fortune Sunflower Oil Pouch',
                'sort_order' => 1,
            ]
        );

        // PRODUCT 5: Fresh Local Potato (Weight-based produce)
        $potato = Product::updateOrCreate(
            ['slug' => 'fresh-local-potato-aloo'],
            [
                'category_id' => $vegCat->id,
                'tax_rate_id' => $tax0->id,
                'name' => 'Fresh Local Potato (Aloo)',
                'name_or' => 'ତାଜା ଦେଶୀ ଆଳୁ',
                'description' => 'Locally sourced medium sized firm potatoes, perfect for curries and everyday Odia meals.',
                'description_or' => 'ତରକାରୀ ଏବଂ ସନ୍ତୁଳା ପାଇଁ ତାଜା ଆଳୁ ।',
                'sku' => 'VEG-ALOO-001',
                'unit' => 'kg',
                'unit_value' => 1.00,
                'is_weight_based' => true,
                'min_order_quantity' => 0.50,
                'max_order_quantity' => 10.00,
                'status' => 'published',
                'is_active' => true,
            ]
        );

        $vPotato1kg = ProductVariant::updateOrCreate(
            ['sku' => 'VEG-ALOO-1KG'],
            [
                'product_id' => $potato->id,
                'name' => '1 kg Loose',
                'name_or' => '୧ କିଲୋ',
                'unit' => 'kg',
                'unit_value' => 1.00,
                'weight_grams' => 1000.00,
                'mrp' => 35.00,
                'is_default' => true,
                'is_active' => true,
            ]
        );

        ProductImage::firstOrCreate(
            ['product_id' => $potato->id, 'is_primary' => true],
            [
                'image_url' => 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&q=80',
                'alt_text' => 'Fresh Potatoes',
                'sort_order' => 1,
            ]
        );

        // 5. STORE-SPECIFIC LISTING & PRICING
        $utkal = Store::where('slug', 'utkal-fresh-mart')->first();
        $kalinga = Store::where('slug', 'kalinga-mega-bazaar')->first();

        if ($utkal) {
            // Utkal Fresh Mart Pricing (Competitive discounts)
            StoreProduct::updateOrCreate(
                ['store_id' => $utkal->id, 'product_id' => $atta->id, 'product_variant_id' => $vAtta1kg->id],
                [
                    'selling_price' => 58.00, // MRP: 65, 10.77% OFF
                    'mrp' => 65.00,
                    'stock_status' => 'in_stock',
                    'is_available' => true,
                    'is_visible' => true,
                    'is_featured' => true,
                    'store_sku' => 'UFM-ASH-1K',
                ]
            );

            StoreProduct::updateOrCreate(
                ['store_id' => $utkal->id, 'product_id' => $atta->id, 'product_variant_id' => $vAtta5kg->id],
                [
                    'selling_price' => 275.00, // MRP: 310, 11.29% OFF
                    'mrp' => 310.00,
                    'stock_status' => 'in_stock',
                    'is_available' => true,
                    'is_visible' => true,
                    'is_featured' => true,
                    'store_sku' => 'UFM-ASH-5K',
                ]
            );

            StoreProduct::updateOrCreate(
                ['store_id' => $utkal->id, 'product_id' => $milk->id, 'product_variant_id' => $vMilk500ml->id],
                [
                    'selling_price' => 26.00, // MRP: 26 (Zero discount)
                    'mrp' => 26.00,
                    'stock_status' => 'in_stock',
                    'is_available' => true,
                    'is_visible' => true,
                    'is_featured' => false,
                    'store_sku' => 'UFM-OMF-500',
                ]
            );

            StoreProduct::updateOrCreate(
                ['store_id' => $utkal->id, 'product_id' => $toor->id, 'product_variant_id' => $vToor1kg->id],
                [
                    'selling_price' => 195.00, // MRP: 215, 9.30% OFF
                    'mrp' => 215.00,
                    'stock_status' => 'in_stock',
                    'is_available' => true,
                    'is_visible' => true,
                    'is_featured' => false,
                    'store_sku' => 'UFM-TAT-1K',
                ]
            );

            StoreProduct::updateOrCreate(
                ['store_id' => $utkal->id, 'product_id' => $oil->id, 'product_variant_id' => $vOil1L->id],
                [
                    'selling_price' => 142.00, // MRP: 160, 11.25% OFF
                    'mrp' => 160.00,
                    'stock_status' => 'in_stock',
                    'is_available' => true,
                    'is_visible' => true,
                    'is_featured' => true,
                    'store_sku' => 'UFM-FOR-1L',
                ]
            );

            StoreProduct::updateOrCreate(
                ['store_id' => $utkal->id, 'product_id' => $potato->id, 'product_variant_id' => $vPotato1kg->id],
                [
                    'selling_price' => 28.00, // MRP: 35, 20% OFF
                    'mrp' => 35.00,
                    'stock_status' => 'in_stock',
                    'is_available' => true,
                    'is_visible' => true,
                    'is_featured' => false,
                    'store_sku' => 'UFM-VEG-ALOO',
                ]
            );
        }

        if ($kalinga) {
            // Kalinga Mega Bazaar Pricing (Distinct independent prices demonstrating multi-supermarket isolation)
            StoreProduct::updateOrCreate(
                ['store_id' => $kalinga->id, 'product_id' => $atta->id, 'product_variant_id' => $vAtta1kg->id],
                [
                    'selling_price' => 60.00, // Different from Utkal's 58.00!
                    'mrp' => 65.00,
                    'stock_status' => 'in_stock',
                    'is_available' => true,
                    'is_visible' => true,
                    'store_sku' => 'KMB-ASH-1K',
                ]
            );

            StoreProduct::updateOrCreate(
                ['store_id' => $kalinga->id, 'product_id' => $atta->id, 'product_variant_id' => $vAtta5kg->id],
                [
                    'selling_price' => 285.00, // Different from Utkal's 275.00!
                    'mrp' => 310.00,
                    'stock_status' => 'in_stock',
                    'is_available' => true,
                    'is_visible' => true,
                    'store_sku' => 'KMB-ASH-5K',
                ]
            );

            StoreProduct::updateOrCreate(
                ['store_id' => $kalinga->id, 'product_id' => $oil->id, 'product_variant_id' => $vOil1L->id],
                [
                    'selling_price' => 148.00, // Different from Utkal's 142.00!
                    'mrp' => 160.00,
                    'stock_status' => 'in_stock',
                    'is_available' => true,
                    'is_visible' => true,
                    'store_sku' => 'KMB-FOR-1L',
                ]
            );
        }

        AuditLog::record('system.seeded_catalogue', null, null, ['status' => 'complete', 'products_count' => 5]);
    }
}
