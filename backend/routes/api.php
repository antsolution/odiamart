<?php

use App\Http\Controllers\Api\V1\Admin\StoreAdminController;
use App\Http\Controllers\Api\V1\Admin\SupermarketController as AdminSupermarketController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\Public\StoreController as PublicStoreController;
use App\Http\Controllers\Api\V1\Store\DashboardController as StoreDashboardController;
use App\Http\Controllers\Api\V1\Store\StoreBranchController;
use App\Http\Controllers\Api\V1\Store\StoreDocumentController;
use App\Http\Controllers\Api\V1\Store\StoreProfileController;
use App\Http\Controllers\Api\V1\Store\StoreRegistrationController;
use App\Http\Controllers\Api\V1\Store\StoreStaffController;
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
        // Public Endpoints
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/otp/request', [AuthController::class, 'requestOtp']);
        Route::post('/otp/verify', [AuthController::class, 'verifyOtp']);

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

    // Public Customer Store Discovery (Only verified active supermarkets)
    Route::prefix('public')->group(function () {
        Route::get('/stores', [PublicStoreController::class, 'index']);
        Route::get('/stores/{slug}', [PublicStoreController::class, 'show']);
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
        });

    // Protected Marketplace Administration (SuperAdmin & AdminStaff)
    Route::prefix('admin')
        ->middleware(['auth:sanctum', 'role:super_admin,operations_admin,finance_admin,support_agent'])
        ->group(function () {
            // Supermarket Management (Phase 3 Complete)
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

            // Legacy Supermarket API routes (preserves all existing tests)
            Route::get('/supermarkets', [AdminSupermarketController::class, 'index'])
                ->middleware('permission:supermarkets.manage,supermarkets.verify');
            Route::post('/supermarkets', [AdminSupermarketController::class, 'store'])
                ->middleware('permission:supermarkets.create');
            Route::get('/supermarkets/{id}', [AdminSupermarketController::class, 'show'])
                ->middleware('permission:supermarkets.manage,supermarkets.verify');
            Route::post('/supermarkets/{id}/verify', [AdminSupermarketController::class, 'verify'])
                ->middleware('permission:supermarkets.verify');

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
        });
});
