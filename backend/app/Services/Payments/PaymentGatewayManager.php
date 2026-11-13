<?php

namespace App\Services\Payments;

use InvalidArgumentException;

class PaymentGatewayManager
{
    protected array $gateways = [];

    public function __construct()
    {
        $this->register('cod', new CashOnDeliveryAdapter());
        $this->register('manual_upi', new ManualUpiAdapter());
        $this->register('simulator', new SimulatorPaymentAdapter());
    }

    public function register(string $name, PaymentGatewayInterface $gateway): void
    {
        $this->gateways[$name] = $gateway;
    }

    public function gateway(?string $provider = null): PaymentGatewayInterface
    {
        $provider = $provider ?? config('services.payments.default', 'simulator');

        if (!isset($this->gateways[$provider])) {
            throw new InvalidArgumentException("Payment provider '{$provider}' is not supported or configured.");
        }

        return $this->gateways[$provider];
    }
}
