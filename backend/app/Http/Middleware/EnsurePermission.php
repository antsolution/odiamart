<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePermission
{
    /**
     * Handle an incoming request and check required permissions.
     */
    public function handle(Request $request, Closure $next, ...$permissions): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.'
            ], 401);
        }

        // Check if store context is present
        $currentSupermarket = $request->attributes->get('current_supermarket');
        $supermarketId = $currentSupermarket?->id;

        if (!$user->hasPermission($permissions, $supermarketId)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden: You do not possess the required permission: [' . implode(', ', $permissions) . '].'
            ], 403);
        }

        return $next($request);
    }
}
