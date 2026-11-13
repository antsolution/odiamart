<?php

namespace App\Services\Payments;

class PaymentResult
{
    public function __construct(
        public bool $success,
        public string $status, // 'authorized', 'captured', 'pending', 'failed'
        public ?string $transactionReference = null,
        public ?string $gatewayOrderId = null,
        public ?string $gatewayPaymentId = null,
        public ?string $errorCode = null,
        public ?string $errorMessage = null,
        public array $rawResponse = []
    ) {}

    public static function success(
        string $status,
        ?string $transactionReference = null,
        ?string $gatewayOrderId = null,
        ?string $gatewayPaymentId = null,
        array $rawResponse = []
    ): self {
        return new self(
            success: true,
            status: $status,
            transactionReference: $transactionReference,
            gatewayOrderId: $gatewayOrderId,
            gatewayPaymentId: $gatewayPaymentId,
            rawResponse: $rawResponse
        );
    }

    public static function failure(
        string $errorCode,
        string $errorMessage,
        array $rawResponse = []
    ): self {
        return new self(
            success: false,
            status: 'failed',
            errorCode: $errorCode,
            errorMessage: $errorMessage,
            rawResponse: $rawResponse
        );
    }
}
