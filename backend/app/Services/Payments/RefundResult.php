<?php

namespace App\Services\Payments;

class RefundResult
{
    public function __construct(
        public bool $success,
        public string $status, // 'processed', 'pending', 'failed'
        public ?string $gatewayRefundId = null,
        public ?string $errorCode = null,
        public ?string $errorMessage = null,
        public array $rawResponse = []
    ) {}

    public static function success(?string $gatewayRefundId = null, array $rawResponse = []): self
    {
        return new self(
            success: true,
            status: 'processed',
            gatewayRefundId: $gatewayRefundId,
            rawResponse: $rawResponse
        );
    }

    public static function failure(string $errorCode, string $errorMessage, array $rawResponse = []): self
    {
        return new self(
            success: false,
            status: 'failed',
            errorCode: $errorCode,
            errorMessage: $errorMessage,
            rawResponse: $rawResponse
        );
    }
}
