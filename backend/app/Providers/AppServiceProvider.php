<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(
            \App\Services\Sms\SmsGatewayInterface::class,
            \App\Services\Sms\LogSmsGateway::class
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // General API rate limiter: 60 requests per minute
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        // Strict rate limiter for OTP requests & verification to prevent SMS bombing & brute forcing
        RateLimiter::for('otp', function (Request $request) {
            $identifier = $request->input('phone_number') ?: $request->input('phone') ?: $request->ip();
            return Limit::perMinute(5)->by($identifier . '|' . $request->ip())->response(function () {
                return response()->json([
                    'success' => false,
                    'message' => 'Too many OTP requests. Please wait a minute before retrying.',
                ], 429);
            });
        });

        // Rate limiter for login attempts
        RateLimiter::for('login', function (Request $request) {
            $identifier = $request->input('email') ?: $request->input('phone') ?: $request->ip();
            return Limit::perMinute(5)->by($identifier . '|' . $request->ip())->response(function () {
                return response()->json([
                    'success' => false,
                    'message' => 'Too many login attempts. Please try again after 60 seconds.',
                ], 429);
            });
        });

        // Checkout & payment rate limiter to prevent payment gateway flooding
        RateLimiter::for('checkout', function (Request $request) {
            return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip())->response(function () {
                return response()->json([
                    'success' => false,
                    'message' => 'Too many checkout attempts. Please wait a moment.',
                ], 429);
            });
        });
    }
}
