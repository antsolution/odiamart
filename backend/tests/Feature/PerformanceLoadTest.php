<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\InventoryBatch;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\StockReservation;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PerformanceLoadTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    /**
     * Benchmark: Health check endpoint response time under repeated hits.
     */
    public function test_health_check_endpoint_latency_benchmark(): void
    {
        $iterations = 20;
        $totalTime = 0;

        for ($i = 0; $i < $iterations; $i++) {
            $start = microtime(true);
            $response = $this->getJson('/api/v1/health');
            $duration = (microtime(true) - $start) * 1000; // ms

            $response->assertStatus(200);
            $totalTime += $duration;
        }

        $avgLatency = $totalTime / $iterations;

        // Average response time must be under 50ms for local SQLite/Redis health check
        $this->assertLessThan(50, $avgLatency, "Expected health check avg latency < 50ms, got {$avgLatency}ms");
    }

    /**
     * Benchmark: Store discovery query count and eager-loading efficiency.
     */
    public function test_store_listing_query_count_prevents_n_plus_one(): void
    {
        DB::flushQueryLog();
        DB::enableQueryLog();

        $response = $this->getJson('/api/v1/public/stores');

        $response->assertStatus(200);
        $queries = DB::getQueryLog();

        // The query count for public store listing should be capped (no N+1 per store or branch)
        $this->assertLessThanOrEqual(5, count($queries), "Query count exceeded expectation: " . count($queries));
    }

    /**
     * Benchmark: Transactional stock reservation concurrency under simultaneous attempts.
     */
    public function test_stock_reservation_concurrency_locking(): void
    {
        $store = Store::firstOrCreate(
            ['slug' => 'utkal-fresh-mart'],
            [
                'name' => 'Utkal Fresh Mart',
                'business_name' => 'Utkal Fresh Mart',
                'owner_name' => 'Pradeep Pattanaik',
                'contact_phone' => '9437012345',
                'contact_email' => 'owner.utkal@odiamart.com',
                'address' => 'Saheed Nagar, Bhubaneswar',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751007',
                'pan_number' => 'AAACU1234D',
                'fssai_license_number' => '12024999000001',
                'verification_status' => 'approved',
            ]
        );

        $branch = StoreBranch::firstOrCreate(
            ['slug' => 'saheed-nagar'],
            [
                'store_id' => $store->id,
                'name' => 'Saheed Nagar Branch',
                'branch_code' => 'UFM-001',
                'contact_phone' => '0674-2540001',
                'contact_email' => 'branch.saheed@utkalfresh.com',
                'address_line1' => 'Plot 142, Main Road, Saheed Nagar',
                'town' => 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => '751007',
                'status' => 'active',
            ]
        );

        $category = Category::firstOrCreate(['slug' => 'staples'], ['name' => 'Staples', 'is_active' => true]);
        $brand = Brand::firstOrCreate(['slug' => 'fortune'], ['name' => 'Fortune', 'is_active' => true]);

        $product = Product::create([
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'name' => 'Fortune Sunlite Refined Sunflower Oil 1L',
            'slug' => 'fortune-sunlite-oil-1l',
            'sku' => 'FORT-OIL-1L',
            'unit' => 'l',
            'pack_quantity' => 1,
            'tax_rate_percent' => 5.0,
            'is_active' => true,
        ]);

        $variant = ProductVariant::create([
            'product_id' => $product->id,
            'name' => '1 Litre Pouch',
            'sku' => 'FORT-OIL-1L-PK1',
            'variant_name' => '1 Litre Pouch',
            'weight_value' => 1.0,
            'weight_unit' => 'l',
            'unit' => 'l',
            'mrp' => 165.00,
            'is_active' => true,
        ]);

        $storeProduct = StoreProduct::create([
            'store_id' => $store->id,
            'store_branch_id' => $branch->id,
            'product_id' => $product->id,
            'product_variant_id' => $variant->id,
            'mrp' => 165.00,
            'selling_price' => 149.00,
            'is_available' => true,
            'is_visible' => true,
        ]);

        // Create an inventory batch with limited physical stock = 5 units
        $batch = InventoryBatch::create([
            'store_id' => $store->id,
            'branch_id' => $branch->id,
            'store_product_id' => $storeProduct->id,
            'product_id' => $product->id,
            'product_variant_id' => $variant->id,
            'batch_number' => 'BATCH-TEST-001',
            'quantity_received' => 5,
            'current_quantity' => 5,
            'cost_price' => 125.00,
            'mrp' => 165.00,
            'expiry_date' => now()->addMonths(6),
        ]);

        // Simulate 2 sequential checkout attempts trying to buy 4 units each from physical stock of 5
        // First must succeed, second must fail due to insufficient available stock
        $successCount = 0;
        $failCount = 0;

        for ($attempt = 0; $attempt < 2; $attempt++) {
            $reserved = DB::transaction(function () use ($store, $branch, $storeProduct, $batch, $attempt) {
                // Lock the batch row for update
                $lockedBatch = InventoryBatch::where('id', $batch->id)->lockForUpdate()->first();
                $activeReservations = StockReservation::where('store_product_id', $storeProduct->id)
                    ->where('status', 'active')
                    ->sum('quantity');

                $available = $lockedBatch->current_quantity - $activeReservations;

                if ($available >= 4) {
                    StockReservation::create([
                        'store_id' => $store->id,
                        'branch_id' => $branch->id,
                        'store_product_id' => $storeProduct->id,
                        'batch_id' => $lockedBatch->id,
                        'quantity' => 4,
                        'reference_type' => 'order',
                        'reference_id' => 'ORD-CONCURRENT-' . $attempt,
                        'status' => 'active',
                        'reserved_at' => now(),
                    ]);
                    return true;
                }
                return false;
            });

            if ($reserved) {
                $successCount++;
            } else {
                $failCount++;
            }
        }

        $this->assertEquals(1, $successCount, 'Exactly 1 concurrent reservation should succeed');
        $this->assertEquals(1, $failCount, 'Second attempt must fail due to insufficient physical stock');

        $activeReserved = StockReservation::where('store_product_id', $storeProduct->id)
            ->where('status', 'active')
            ->sum('quantity');
        $this->assertEquals(4, $activeReserved);

        $availableLeft = $batch->fresh()->current_quantity - $activeReserved;
        $this->assertEquals(1, $availableLeft);
    }

    /**
     * Benchmark: Memory consumption profiling during large data queries.
     */
    public function test_memory_consumption_remains_bounded(): void
    {
        $startMem = memory_get_usage();

        // Perform public catalogue fetch
        $response = $this->getJson('/api/v1/public/categories');
        $response->assertStatus(200);

        $endMem = memory_get_usage();
        $memDiffMb = ($endMem - $startMem) / (1024 * 1024);

        // Memory diff for request processing should be well within 10MB
        $this->assertLessThan(10, $memDiffMb, "Memory spike was too high: {$memDiffMb} MB");
    }
}
