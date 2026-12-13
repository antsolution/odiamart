<?php

use App\Http\Controllers\Api\V1\Admin\AdminInventoryController;
use App\Http\Controllers\Api\V1\Admin\BrandController as AdminBrandController;
use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\V1\Admin\StoreAdminController;
use App\Http\Controllers\Api\V1\Admin\SupermarketController as AdminSupermarketController;
use App\Http\Controllers\Api\V1\Analytics\AnalyticsController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\Customer\CustomerMarketplaceController;
use App\Http\Controllers\Api\V1\Delivery\DeliveryManagementController;
use App\Http\Controllers\Api\V1\Finance\FinanceManagementController;
use App\Http\Controllers\Api\V1\Marketing\MarketingController;
use App\Http\Controllers\Api\V1\Notification\NotificationController;
use App\Http\Controllers\Api\V1\Order\OrderManagementController;
use App\Http\Controllers\Api\V1\Pos\PosController;
use App\Http\Controllers\Api\V1\Public\CatalogueController as PublicCatalogueController;
use App\Http\Controllers\Api\V1\Public\StoreController as PublicStoreController;
use App\Http\Controllers\Api\V1\Store\DashboardController as StoreDashboardController;
use App\Http\Controllers\Api\V1\Store\StoreBranchController;
use App\Http\Controllers\Api\V1\Store\StoreCatalogueController;
use App\Http\Controllers\Api\V1\Store\StoreDocumentController;
use App\Http\Controllers\Api\V1\Store\StoreGoodsReceiptController;
use App\Http\Controllers\Api\V1\Store\StoreInventoryController;
use App\Http\Controllers\Api\V1\Store\StoreOrderController;
use App\Http\Controllers\Api\V1\Store\StoreProfileController;
use App\Http\Controllers\Api\V1\Store\StorePurchaseOrderController;
use App\Http\Controllers\Api\V1\Store\StoreRegistrationController;
use App\Http\Controllers\Api\V1\Store\StoreStaffController;
use App\Http\Controllers\Api\V1\Store\StoreSupplierController;
use App\Http\Controllers\Api\V1\Support\SupportTicketController;
use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// API Version 1
Route::prefix('v1')->group(function () {

    // Health check verifying API, Database, and Cache
    Route::get('/health', function () {
        $dbStatus = 'disconnected';
        $dbDriver = config('database.default');
        try {
            \Illuminate\Support\Facades\DB::connection()->getPdo();
            $dbStatus = 'connected';
        } catch (\Throwable $e) {
            $dbStatus = 'error: ' . $e->getMessage();
        }

        $cacheStatus = 'disconnected';
        $cacheDriver = config('cache.default');
        try {
            \Illuminate\Support\Facades\Cache::put('health_ping', 'pong', 10);
            if (\Illuminate\Support\Facades\Cache::get('health_ping') === 'pong') {
                $cacheStatus = 'connected';
            }
        } catch (\Throwable $e) {
            $cacheStatus = 'error: ' . $e->getMessage();
        }

        $allHealthy = ($dbStatus === 'connected' && $cacheStatus === 'connected');

        return response()->json([
            'status' => $allHealthy ? 'healthy' : 'degraded',
            'platform' => 'OdiaMart API',
            'version' => '1.0.0',
            'region' => 'Odisha, IN',
            'environment' => config('app.env'),
            'services' => [
                'database' => [
                    'status' => $dbStatus,
                    'driver' => $dbDriver,
                ],
                'cache' => [
                    'status' => $cacheStatus,
                    'driver' => $cacheDriver,
                ],
            ],
            'timestamp' => now()->toISOString(),
        ], $allHealthy ? 200 : 503);
    });

    // Authentication Routes
    Route::prefix('auth')->group(function () {
        // Public Endpoints with rate limiting to defend against brute force and SMS bombing
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/otp/request', [AuthController::class, 'requestOtp'])->middleware('throttle:otp');
        Route::post('/otp/verify', [AuthController::class, 'verifyOtp'])->middleware('throttle:otp');

        // Authenticated Endpoints
        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::put('/profile', [AuthController::class, 'updateProfile']);
            Route::put('/password', [AuthController::class, 'updatePassword']);
            Route::post('/logout', [AuthController::class, 'logout']);

            // Address Book
            Route::get('/addresses', [AuthController::class, 'getAddresses']);
            Route::post('/addresses', [AuthController::class, 'storeAddress']);
            Route::delete('/addresses/{id}', [AuthController::class, 'deleteAddress']);
        });
    });

    // Public Customer Store & Catalogue Discovery
    Route::prefix('public')->group(function () {
        Route::get('/stores', [PublicStoreController::class, 'index']);
        Route::get('/stores/{slug}', [PublicStoreController::class, 'show']);

        // Catalogue
        Route::get('/categories', [PublicCatalogueController::class, 'categories']);
        Route::get('/stores/{storeSlug}/products', [PublicCatalogueController::class, 'storeProducts']);
        Route::get('/stores/{storeSlug}/products/{productSlug}', [PublicCatalogueController::class, 'storeProductDetail']);
    });

    // Store Onboarding (Public or authenticated)
    Route::post('/store/register', [StoreRegistrationController::class, 'register']);

    // Protected Store Staff Endpoints (Strict isolation with store.access & permission middleware)
    Route::prefix('store')
        ->middleware(['auth:sanctum', 'store.access'])
        ->group(function () {
            // Profile
            Route::get('/profile', [StoreProfileController::class, 'profile'])
                ->middleware('permission:store.profile.view');
            Route::put('/profile', [StoreProfileController::class, 'update'])
                ->middleware('permission:store.profile.view');

            // Branch Management
            Route::get('/branches', [StoreBranchController::class, 'index'])
                ->middleware('permission:store.branches.manage');
            Route::post('/branches', [StoreBranchController::class, 'store'])
                ->middleware('permission:store.branches.manage');
            Route::get('/branches/{id}', [StoreBranchController::class, 'show'])
                ->middleware('permission:store.branches.manage');
            Route::put('/branches/{id}', [StoreBranchController::class, 'update'])
                ->middleware('permission:store.branches.manage');
            Route::patch('/branches/{id}', [StoreDashboardController::class, 'updateBranch'])
                ->middleware('permission:store.branches.manage');
            Route::patch('/branches/{id}/status', [StoreBranchController::class, 'updateStatus'])
                ->middleware('permission:store.branches.manage');
            Route::put('/branches/{id}/hours', [StoreBranchController::class, 'updateHours'])
                ->middleware('permission:store.branches.manage');
            Route::post('/branches/{id}/zones', [StoreBranchController::class, 'storeZone'])
                ->middleware('permission:store.branches.manage');

            // Document Management
            Route::get('/documents', [StoreDocumentController::class, 'index'])
                ->middleware('permission:store.profile.view');
            Route::post('/documents', [StoreDocumentController::class, 'store'])
                ->middleware('permission:store.profile.view');
            Route::delete('/documents/{id}', [StoreDocumentController::class, 'destroy'])
                ->middleware('permission:store.profile.view');

            // Staff Management
            Route::get('/staff', [StoreStaffController::class, 'index'])
                ->middleware('permission:store.branches.manage');
            Route::post('/staff', [StoreStaffController::class, 'store'])
                ->middleware('permission:store.branches.manage');
            Route::patch('/staff/{id}', [StoreStaffController::class, 'update'])
                ->middleware('permission:store.branches.manage');
            Route::delete('/staff/{id}', [StoreStaffController::class, 'destroy'])
                ->middleware('permission:store.branches.manage');

            // Store Catalogue & Pricing Management (Phase 4)
            Route::get('/catalogue', [StoreCatalogueController::class, 'browseCatalogue'])
                ->middleware('permission:catalog.view');
            Route::get('/products', [StoreCatalogueController::class, 'index'])
                ->middleware('permission:catalog.view');
            Route::post('/products', [StoreCatalogueController::class, 'store'])
                ->middleware('permission:catalog.update,catalog.price_override');
            Route::put('/products/{id}', [StoreCatalogueController::class, 'update'])
                ->middleware('permission:catalog.update,catalog.price_override');
            Route::patch('/products/{id}/status', [StoreCatalogueController::class, 'updateStatus'])
                ->middleware('permission:catalog.update');
            Route::delete('/products/{id}', [StoreCatalogueController::class, 'destroy'])
                ->middleware('permission:catalog.update');

            // Phase 5: Inventory & Purchasing Management
            // Inventory Overview, Movements & Stock Adjustments
            Route::get('/inventory/overview', [StoreInventoryController::class, 'overview'])
                ->middleware('permission:inventory.view');
            Route::get('/inventory/batches', [StoreInventoryController::class, 'batches'])
                ->middleware('permission:inventory.view');
            Route::get('/inventory/movements', [StoreInventoryController::class, 'movements'])
                ->middleware('permission:inventory.ledger.view,inventory.view');
            Route::get('/inventory/low-stock', [StoreInventoryController::class, 'lowStock'])
                ->middleware('permission:inventory.view');
            Route::post('/inventory/adjust', [StoreInventoryController::class, 'adjust'])
                ->middleware('permission:inventory.adjust');
            Route::post('/inventory/transfer', [StoreInventoryController::class, 'transfer'])
                ->middleware('permission:inventory.adjust');

            // Suppliers
            Route::get('/suppliers', [StoreSupplierController::class, 'index'])
                ->middleware('permission:inventory.view');
            Route::post('/suppliers', [StoreSupplierController::class, 'store'])
                ->middleware('permission:inventory.adjust');
            Route::get('/suppliers/{id}', [StoreSupplierController::class, 'show'])
                ->middleware('permission:inventory.view');
            Route::put('/suppliers/{id}', [StoreSupplierController::class, 'update'])
                ->middleware('permission:inventory.adjust');
            Route::delete('/suppliers/{id}', [StoreSupplierController::class, 'destroy'])
                ->middleware('permission:inventory.adjust');

            // Purchase Orders
            Route::get('/purchase-orders', [StorePurchaseOrderController::class, 'index'])
                ->middleware('permission:inventory.view');
            Route::post('/purchase-orders', [StorePurchaseOrderController::class, 'store'])
                ->middleware('permission:inventory.adjust');
            Route::get('/purchase-orders/{id}', [StorePurchaseOrderController::class, 'show'])
                ->middleware('permission:inventory.view');
            Route::post('/purchase-orders/{id}/approve', [StorePurchaseOrderController::class, 'approve'])
                ->middleware('permission:inventory.adjust');
            Route::post('/purchase-orders/{id}/cancel', [StorePurchaseOrderController::class, 'cancel'])
                ->middleware('permission:inventory.adjust');

            // Goods Receipts (GRN)
            Route::get('/goods-receipts', [StoreGoodsReceiptController::class, 'index'])
                ->middleware('permission:inventory.view');
            Route::post('/goods-receipts', [StoreGoodsReceiptController::class, 'store'])
                ->middleware('permission:inventory.adjust');
            Route::get('/goods-receipts/{id}', [StoreGoodsReceiptController::class, 'show'])
                ->middleware('permission:inventory.view');

            // Online Customer Orders (Store Fulfillment)
            Route::get('/orders', [StoreOrderController::class, 'index'])
                ->middleware('role:super_admin,operations_admin,store_owner,store_manager,order_picker,delivery_manager,cashier');
        });

    // Protected Marketplace Administration (SuperAdmin & AdminStaff)
    Route::prefix('admin')
        ->middleware(['auth:sanctum', 'role:super_admin,operations_admin,finance_admin,support_agent'])
        ->group(function () {
            // Supermarket Management (Phase 3)
            Route::get('/stores', [StoreAdminController::class, 'index'])
                ->middleware('permission:supermarkets.manage,supermarkets.verify');
            Route::get('/stores/{id}', [StoreAdminController::class, 'show'])
                ->middleware('permission:supermarkets.manage,supermarkets.verify');
            Route::post('/stores/{id}/review', [StoreAdminController::class, 'review'])
                ->middleware('permission:supermarkets.verify');
            Route::post('/stores/{id}/approve', [StoreAdminController::class, 'approve'])
                ->middleware('permission:supermarkets.verify');
            Route::post('/stores/{id}/reject', [StoreAdminController::class, 'reject'])
                ->middleware('permission:supermarkets.verify');
            Route::post('/stores/{id}/suspend', [StoreAdminController::class, 'suspend'])
                ->middleware('permission:supermarkets.verify');
            Route::post('/stores/{id}/reactivate', [StoreAdminController::class, 'reactivate'])
                ->middleware('permission:supermarkets.verify');
            Route::post('/stores/{id}/verify', [StoreAdminController::class, 'verify'])
                ->middleware('permission:supermarkets.verify');
            Route::post('/stores/{id}/documents/{docId}/verify', [StoreAdminController::class, 'verifyDocument'])
                ->middleware('permission:supermarkets.verify');

            // Legacy Supermarket API routes
            Route::get('/supermarkets', [AdminSupermarketController::class, 'index'])
                ->middleware('permission:supermarkets.manage,supermarkets.verify');
            Route::post('/supermarkets', [AdminSupermarketController::class, 'store'])
                ->middleware('permission:supermarkets.create');
            Route::get('/supermarkets/{id}', [AdminSupermarketController::class, 'show'])
                ->middleware('permission:supermarkets.manage,supermarkets.verify');
            Route::post('/supermarkets/{id}/verify', [AdminSupermarketController::class, 'verify'])
                ->middleware('permission:supermarkets.verify');

            // Master Catalogue Management (Phase 4)
            // Categories
            Route::get('/categories', [AdminCategoryController::class, 'index'])
                ->middleware('permission:catalog.view,catalog.create');
            Route::post('/categories', [AdminCategoryController::class, 'store'])
                ->middleware('permission:catalog.create');
            Route::get('/categories/{id}', [AdminCategoryController::class, 'show'])
                ->middleware('permission:catalog.view');
            Route::put('/categories/{id}', [AdminCategoryController::class, 'update'])
                ->middleware('permission:catalog.update');
            Route::delete('/categories/{id}', [AdminCategoryController::class, 'destroy'])
                ->middleware('permission:catalog.update');

            // Brands
            Route::get('/brands', [AdminBrandController::class, 'index'])
                ->middleware('permission:catalog.view,catalog.create');
            Route::post('/brands', [AdminBrandController::class, 'store'])
                ->middleware('permission:catalog.create');
            Route::get('/brands/{id}', [AdminBrandController::class, 'show'])
                ->middleware('permission:catalog.view');
            Route::put('/brands/{id}', [AdminBrandController::class, 'update'])
                ->middleware('permission:catalog.update');
            Route::delete('/brands/{id}', [AdminBrandController::class, 'destroy'])
                ->middleware('permission:catalog.update');

            // Products
            Route::get('/products', [AdminProductController::class, 'index'])
                ->middleware('permission:catalog.view,catalog.create');
            Route::post('/products', [AdminProductController::class, 'store'])
                ->middleware('permission:catalog.create');
            Route::get('/products/{id}', [AdminProductController::class, 'show'])
                ->middleware('permission:catalog.view');
            Route::put('/products/{id}', [AdminProductController::class, 'update'])
                ->middleware('permission:catalog.update');
            Route::delete('/products/{id}', [AdminProductController::class, 'destroy'])
                ->middleware('permission:catalog.update');
            Route::post('/products/{id}/variants', [AdminProductController::class, 'storeVariant'])
                ->middleware('permission:catalog.create,catalog.update');
            Route::post('/products/{id}/images', [AdminProductController::class, 'storeImage'])
                ->middleware('permission:catalog.create,catalog.update');

            // Finance Admin Commission route
            Route::patch('/commissions/{supermarketId}', function (Request $request, string $supermarketId) {
                $supermarket = \App\Models\Supermarket::where('uuid', $supermarketId)->orWhere('id', $supermarketId)->first();
                $store = \App\Models\Store::where('uuid', $supermarketId)->orWhere('id', $supermarketId)->first();

                $validated = $request->validate(['commission_rate' => 'required|numeric|min:0|max:100']);

                if ($supermarket) {
                    $supermarket->update($validated);
                }
                if ($store) {
                    $store->update($validated);
                }

                return response()->json([
                    'success' => true,
                    'message' => 'Commission updated',
                    'data' => $store ?? $supermarket
                ]);
            })->middleware('permission:commissions.manage');

            // Audit Logs
            Route::get('/audit-logs', function (Request $request) {
                $logs = AuditLog::with('user')
                    ->orderBy('created_at', 'desc')
                    ->paginate($request->input('per_page', 20));

                return response()->json([
                    'success' => true,
                    'data' => $logs
                ]);
            })->middleware('permission:audit_logs.view');

            // Phase 5: Admin Marketplace Inventory Overview & Exceptions
            Route::get('/inventory/overview', [AdminInventoryController::class, 'overview'])
                ->middleware('permission:catalog.view,inventory.view');
            Route::get('/inventory/exception-reports', [AdminInventoryController::class, 'exceptionReports'])
                ->middleware('permission:catalog.view,inventory.view');
            Route::get('/inventory/products', [AdminInventoryController::class, 'products'])
                ->middleware('permission:catalog.view,inventory.view');
            Route::post('/inventory/adjust', [AdminInventoryController::class, 'adjust'])
                ->middleware('permission:inventory.manage,catalog.update');
            Route::patch('/inventory/products/{id}/visibility', [AdminInventoryController::class, 'toggleVisibility'])
                ->middleware('permission:inventory.manage,catalog.update');
            Route::post('/inventory/broadcast', [AdminInventoryController::class, 'broadcastToAllStores'])
                ->middleware('permission:catalog.create,catalog.update');
        });

    // POS Terminal Endpoints (Cashier, Store Owner, Store Manager, Super Admin)
    Route::prefix('pos')
        ->middleware(['auth:sanctum', 'role:cashier,store_owner,store_manager,super_admin', 'store.access'])
        ->group(function () {
            // Products catalog for Dexie.js offline caching & search
            Route::get('/products', [PosController::class, 'getProducts'])
                ->middleware('permission:catalog.view');

            // Shift Management & Cash Reconciliation
            Route::get('/shifts/current', [PosController::class, 'getCurrentShift'])
                ->middleware('permission:pos.shifts.manage');
            Route::post('/shifts/open', [PosController::class, 'openShift'])
                ->middleware('permission:pos.shifts.manage');
            Route::post('/shifts/close', [PosController::class, 'closeShift'])
                ->middleware('permission:pos.shifts.manage');

            // Sales, Invoices & Offline Synchronization
            Route::post('/sales', [PosController::class, 'checkout'])
                ->middleware('permission:pos.checkout');
            Route::post('/sales/sync', [PosController::class, 'syncOffline'])
                ->middleware('permission:pos.checkout');
            Route::get('/sales', [PosController::class, 'getSales'])
                ->middleware('permission:pos.checkout');
            Route::get('/sales/{id}', [PosController::class, 'getSale'])
                ->middleware('permission:pos.checkout');

            // Returns & Refunds
            Route::post('/returns', [PosController::class, 'processReturn'])
                ->middleware('permission:pos.refund');

            // Daily Z-Report & Summary
            Route::get('/reports/daily', [PosController::class, 'getDailyReport'])
                ->middleware('permission:pos.shifts.manage');
        });

    // ==========================================
    // Phase 7: Customer Marketplace Endpoints
    // ==========================================
    Route::prefix('customer')->group(function () {
        // Public Store Discovery, Store-specific Products & Quotes
        Route::get('/stores', [CustomerMarketplaceController::class, 'getStores']);
        Route::get('/stores/{slug}', [CustomerMarketplaceController::class, 'getStoreDetails']);
        Route::get('/stores/{slug}/products', [CustomerMarketplaceController::class, 'getStoreProducts']);
        Route::get('/coupons', [CustomerMarketplaceController::class, 'getCoupons']);
        Route::post('/cart/quote', [CustomerMarketplaceController::class, 'getCheckoutQuote']);

        // Authenticated Customer Operations
        Route::middleware(['auth:sanctum'])->group(function () {
            // Orders & Tracking
            Route::post('/orders', [CustomerMarketplaceController::class, 'placeOrder'])->middleware('throttle:checkout');
            Route::get('/orders', [CustomerMarketplaceController::class, 'getOrders']);
            Route::get('/orders/{orderNumber}', [CustomerMarketplaceController::class, 'getOrderTracking']);
            Route::post('/orders/{orderNumber}/cancel', [CustomerMarketplaceController::class, 'cancelOrder']);
            Route::post('/orders/{orderNumber}/reorder', [CustomerMarketplaceController::class, 'reorder']);

            // Favourites & Support
            Route::get('/favourites', [CustomerMarketplaceController::class, 'getFavourites']);
            Route::post('/favourites/toggle', [CustomerMarketplaceController::class, 'toggleFavourite']);
            Route::post('/support/tickets', [CustomerMarketplaceController::class, 'createSupportTicket']);
        });
    });

    // ==========================================
    // Phase 8: Central Order & Payment Management
    // ==========================================
    Route::post('/webhooks/payments/{provider}', [OrderManagementController::class, 'handleWebhook']);

    Route::prefix('orders')->middleware(['auth:sanctum'])->group(function () {
        Route::post('/checkout', [OrderManagementController::class, 'checkout'])->middleware('throttle:checkout');
        Route::get('/{orderNumber}', [OrderManagementController::class, 'show']);
        Route::get('/{orderNumber}/status-history', [OrderManagementController::class, 'getStatusHistory']);
        Route::post('/{orderNumber}/transition', [OrderManagementController::class, 'transition']);
        Route::post('/{orderNumber}/refunds', [OrderManagementController::class, 'refund']);
        Route::post('/{orderNumber}/substitutions', [OrderManagementController::class, 'proposeSubstitution']);
        Route::post('/substitutions/{id}/respond', [OrderManagementController::class, 'respondSubstitution']);
    });

    // ==========================================
    // Phase 9: Delivery Partner App & Dispatch
    // ==========================================
    Route::prefix('delivery')->middleware(['auth:sanctum'])->group(function () {
        // Rider Onboarding & Profile
        Route::post('/register', [DeliveryManagementController::class, 'register']);
        Route::get('/profile', [DeliveryManagementController::class, 'getProfile']);
        Route::put('/profile', [DeliveryManagementController::class, 'updateProfile']);
        Route::post('/documents', [DeliveryManagementController::class, 'uploadDocument']);
        Route::get('/documents', [DeliveryManagementController::class, 'getDocuments']);

        // Availability & Geolocation Tracking
        Route::post('/availability', [DeliveryManagementController::class, 'toggleAvailability']);
        Route::post('/location', [DeliveryManagementController::class, 'updateLocation']);

        // Assignments & Active Task
        Route::get('/assignments', [DeliveryManagementController::class, 'getAssignments']);
        Route::get('/assignments/active', [DeliveryManagementController::class, 'getActiveTask']);
        Route::post('/assignments/{id}/accept', [DeliveryManagementController::class, 'acceptAssignment']);
        Route::post('/assignments/{id}/reject', [DeliveryManagementController::class, 'rejectAssignment']);

        // Pickup & Handover
        Route::post('/orders/{orderNumber}/pickup', [DeliveryManagementController::class, 'confirmPickup']);
        Route::post('/orders/{orderNumber}/verify-otp', [DeliveryManagementController::class, 'verifyDeliveryOtp']);

        // Earnings & History
        Route::get('/history', [DeliveryManagementController::class, 'getHistory']);
        Route::get('/earnings', [DeliveryManagementController::class, 'getEarnings']);
    });

    Route::prefix('dispatch')
        ->middleware(['auth:sanctum', 'role:super_admin,operations_admin,store_owner,store_manager,delivery_manager'])
        ->group(function () {
            Route::get('/candidates/{orderNumber}', [DeliveryManagementController::class, 'getCandidates']);
            Route::post('/assign-manual', [DeliveryManagementController::class, 'assignManually']);
            Route::post('/auto-assign/{orderNumber}', [DeliveryManagementController::class, 'autoAssign']);
            Route::post('/eta', [DeliveryManagementController::class, 'calculateEta']);

            Route::get('/monitor', [DeliveryManagementController::class, 'getDispatchMonitor'])
                ->middleware('role:super_admin,operations_admin');
        });

    // ==========================================
    // Phase 10: Commissions & Financial Management
    // ==========================================
    Route::prefix('finance')
        ->middleware(['auth:sanctum', 'role:super_admin,finance_admin'])
        ->group(function () {
            // Commission Rules
            Route::get('/commission-rules', [FinanceManagementController::class, 'getCommissionRules']);
            Route::post('/commission-rules', [FinanceManagementController::class, 'createCommissionRule']);
            Route::put('/commission-rules/{id}', [FinanceManagementController::class, 'updateCommissionRule']);
            Route::delete('/commission-rules/{id}', [FinanceManagementController::class, 'deleteCommissionRule']);

            // Store Settlements & Payouts
            Route::get('/settlements', [FinanceManagementController::class, 'getSettlements']);
            Route::get('/settlements/{id}', [FinanceManagementController::class, 'getSettlement']);
            Route::post('/settlements/generate', [FinanceManagementController::class, 'generateSettlement']);
            Route::post('/settlements/{id}/approve', [FinanceManagementController::class, 'approveSettlement']);
            Route::post('/settlements/{id}/payout', [FinanceManagementController::class, 'initiateSettlementPayout']);
            Route::get('/payouts', [FinanceManagementController::class, 'getPayouts']);

            // Financial Ledger & Chart of Accounts
            Route::get('/ledger', [FinanceManagementController::class, 'getLedger']);
            Route::get('/accounts', [FinanceManagementController::class, 'getAccounts']);
            Route::post('/ledger/{id}/reverse', [FinanceManagementController::class, 'reverseLedgerEntry']);
            Route::get('/ledger/verify-balance', [FinanceManagementController::class, 'verifyTrialBalance']);

            // Finance Dashboard & Reports
            Route::get('/dashboard', [FinanceManagementController::class, 'getDashboardMetrics']);
        });

    // ==========================================
    // Phase 11: Notifications, Analytics, Support & Marketing
    // ==========================================

    // 1. Notifications
    Route::prefix('notifications')->middleware(['auth:sanctum'])->group(function () {
        Route::get('/', [NotificationController::class, 'index']);
        Route::post('/{id}/read', [NotificationController::class, 'markAsRead']);
        Route::post('/read-all', [NotificationController::class, 'markAllAsRead']);

        Route::middleware('role:super_admin,operations_admin')->group(function () {
            Route::post('/dispatch-test', [NotificationController::class, 'dispatchTest']);
            Route::get('/templates', [NotificationController::class, 'getTemplates']);
            Route::post('/templates', [NotificationController::class, 'saveTemplate']);
        });
    });

    // 2. Platform & Store Analytics
    Route::prefix('analytics')->middleware(['auth:sanctum'])->group(function () {
        Route::middleware('role:super_admin,operations_admin,finance_admin')->group(function () {
            Route::get('/admin/overview', [AnalyticsController::class, 'adminOverview']);
            Route::get('/admin/stores', [AnalyticsController::class, 'adminStores']);
            Route::get('/admin/delivery', [AnalyticsController::class, 'adminDelivery']);
            Route::get('/admin/products', [AnalyticsController::class, 'adminProducts']);
        });
        Route::get('/store/{storeId}', [AnalyticsController::class, 'storeMetrics']);
    });

    // 3. Customer Support Desk
    Route::prefix('support')->middleware(['auth:sanctum'])->group(function () {
        Route::get('/tickets', [SupportTicketController::class, 'index']);
        Route::post('/tickets', [SupportTicketController::class, 'store']);
        Route::get('/tickets/{id}', [SupportTicketController::class, 'show']);
        Route::post('/tickets/{id}/messages', [SupportTicketController::class, 'addMessage']);
        Route::post('/tickets/{id}/assign', [SupportTicketController::class, 'assign'])
            ->middleware('role:super_admin,operations_admin,support_agent');
        Route::post('/tickets/{id}/status', [SupportTicketController::class, 'updateStatus'])
            ->middleware('role:super_admin,operations_admin,support_agent');
        Route::post('/tickets/{id}/rate', [SupportTicketController::class, 'rate']);
    });

    // 4. Marketing (Banners, Coupons, Favourites, Reviews, Loyalty)
    Route::prefix('marketing')->group(function () {
        // Public / Authenticated Banners
        Route::get('/banners', [MarketingController::class, 'getBanners']);
        Route::middleware(['auth:sanctum', 'role:super_admin,operations_admin'])->group(function () {
            Route::post('/banners', [MarketingController::class, 'createBanner']);
            Route::put('/banners/{id}', [MarketingController::class, 'updateBanner']);
            Route::delete('/banners/{id}', [MarketingController::class, 'deleteBanner']);
            Route::post('/coupons', [MarketingController::class, 'createCoupon']);
        });

        // Coupons
        Route::get('/coupons', [MarketingController::class, 'getCoupons']);
        Route::post('/coupons/validate', [MarketingController::class, 'validateCoupon'])->middleware(['auth:sanctum']);

        // Customer Favourites (Authenticated)
        Route::get('/favourites', [MarketingController::class, 'getFavourites'])->middleware(['auth:sanctum']);
        Route::post('/favourites/toggle', [MarketingController::class, 'toggleFavourite'])->middleware(['auth:sanctum']);

        // Product Reviews & Ratings
        Route::get('/reviews/product/{productId}', [MarketingController::class, 'getProductReviews']);
        Route::post('/reviews', [MarketingController::class, 'submitReview'])->middleware(['auth:sanctum']);
        Route::post('/reviews/{id}/reply', [MarketingController::class, 'replyToReview'])->middleware(['auth:sanctum']);

        // Loyalty Program (Authenticated)
        Route::get('/loyalty', [MarketingController::class, 'getLoyaltyAccount'])->middleware(['auth:sanctum']);
        Route::post('/loyalty/redeem', [MarketingController::class, 'redeemLoyaltyPoints'])->middleware(['auth:sanctum']);
    });
});
