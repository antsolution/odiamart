<?php

namespace App\Http\Middleware;

use App\Models\IdempotencyKey;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class IdempotentRequest
{
    /**
     * Handle an incoming request ensuring idempotent processing.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $idempotencyKey = $request->header('Idempotency-Key');

        if (!$idempotencyKey) {
            return $next($request);
        }

        $payloadHash = hash('sha256', json_encode($request->all()));
        $cached = IdempotencyKey::where('key', $idempotencyKey)->first();

        if ($cached) {
            if ($cached->request_payload_hash !== $payloadHash) {
                return response()->json([
                    'success' => false,
                    'message' => 'Idempotency conflict: Payload does not match the previous request for this Idempotency-Key.'
                ], 409);
            }

            return response()->json($cached->response_body, $cached->response_code);
        }

        $response = $next($request);

        if ($response->isSuccessful()) {
            IdempotencyKey::create([
                'key' => $idempotencyKey,
                'request_path' => $request->path(),
                'request_payload_hash' => $payloadHash,
                'response_code' => $response->getStatusCode(),
                'response_body' => json_decode($response->getContent(), true) ?? [],
                'expires_at' => now()->addHours(24),
            ]);
        }

        return $response;
    }
}
