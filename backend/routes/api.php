<?php

use App\Http\Controllers\Api\V1\Admin\SupermarketController as AdminSupermarketController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\Public\StoreController as PublicStoreController;
use App\Http\Controllers\Api\V1\Store\DashboardController as StoreDashboardController;
use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// API Version 1
Route::prefix('v1')->group(function () {

    // Health check
    Route::get('/health', function () {
        return response()->json([
            'status' => 'healthy',
            'platform' => 'OdiaMart API',
            'version' => '1.0.0',
            'region' => 'Odisha, IN',
            'timestamp' => now()->toISOString(),
        ]);
    });

    // Public Authentication
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/register', [AuthController::class, 'register']);

        // Authenticated Auth Endpoints
        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
        });
    });

    // Public Customer Store Discovery (Only verified active supermarkets)
    Route::prefix('public')->group(function () {
        Route::get('/stores', [PublicStoreController::class, 'index']);
        Route::get('/stores/{slug}', [PublicStoreController::class, 'show']);
    });

    // Protected Store Staff Endpoints (Strict isolation with store.access middleware)
    Route::prefix('store')
        ->middleware(['auth:sanctum', 'store.access'])
        ->group(function () {
            Route::get('/profile', [StoreDashboardController::class, 'profile']);
            Route::patch('/branches/{branchId}', [StoreDashboardController::class, 'updateBranch']);
        });

    // Protected Marketplace Administration (SuperAdmin & AdminStaff)
    Route::prefix('admin')
        ->middleware(['auth:sanctum', 'role:super_admin,admin_staff'])
        ->group(function () {
            Route::get('/supermarkets', [AdminSupermarketController::class, 'index']);
            Route::post('/supermarkets', [AdminSupermarketController::class, 'store']);
            Route::get('/supermarkets/{id}', [AdminSupermarketController::class, 'show']);
            Route::post('/supermarkets/{id}/verify', [AdminSupermarketController::class, 'verify']);

            Route::get('/audit-logs', function (Request $request) {
                $logs = AuditLog::with('user')
                    ->orderBy('created_at', 'desc')
                    ->paginate($request->input('per_page', 20));

                return response()->json([
                    'success' => true,
                    'data' => $logs
                ]);
            });
        });
});
