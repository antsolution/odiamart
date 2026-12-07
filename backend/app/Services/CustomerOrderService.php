<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusLog;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CustomerOrderService
{
    /**
     * Calculate checkout quote with single-store check, inventory check, GST, delivery fee, and coupons.
     */
    public function calculateQuote(array $data): array
    {
        $storeId = (int)$data['store_id'];
        $branchId = (int)($data['branch_id'] ?? 1);
        $items = $data['items'] ?? [];
        $couponCode = !empty($data['coupon_code']) ? trim(strtoupper($data['coupon_code'])) : null;
        $tipAmount = max(0.0, (float)($data['tip_amount'] ?? 0.0));

        if (empty($items)) {
            throw ValidationException::withMessages([
                'items' => 'Cart is empty. Please add items to checkout.',
            ]);
        }

        $store = Store::with('branches')->findOrFail($storeId);
        if (!$store->canReceiveOrders()) {
            throw ValidationException::withMessages([
                'store_id' => "Supermarket '{$store->name}' is currently not taking marketplace orders.",
            ]);
        }

        $branch = StoreBranch::where('store_id', $storeId)->find($branchId);
        if (!$branch || !$branch->is_active || !$branch->is_accepting_orders) {
            throw ValidationException::withMessages([
                'branch_id' => 'This supermarket branch is currently closed or not taking orders.',
            ]);
        }

        $subtotal = 0.0;
        $taxAmount = 0.0;
        $quoteItems = [];
        $unavailableItems = [];

        foreach ($items as $item) {
            $storeProductId = (int)$item['store_product_id'];
            $quantity = (float)$item['quantity'];

            if ($quantity <= 0) {
                continue;
            }

            $storeProduct = StoreProduct::with('product.taxRate')
                ->where('store_id', $storeId)
                ->find($storeProductId);

            if (!$storeProduct) {
                throw ValidationException::withMessages([
                    'store_product_id' => "Product #{$storeProductId} does not belong to {$store->name}. Cart must contain items from a single supermarket.",
                ]);
            }

            $availableStock = max(0.0, (float)$storeProduct->physical_stock - (float)$storeProduct->reserved_stock);

            if (!$storeProduct->is_available || $availableStock < $quantity) {
                $unavailableItems[] = [
                    'store_product_id' => $storeProduct->id,
                    'name' => $storeProduct->product->name,
                    'available_stock' => $availableStock,
                    'requested_quantity' => $quantity,
                ];
            }

            $unitPrice = (float)$storeProduct->selling_price;
            $lineGross = round($quantity * $unitPrice, 2);
            $taxRate = $storeProduct->product->taxRate ? (float)$storeProduct->product->taxRate->rate : 0.0;
            $lineTax = round(($lineGross * $taxRate) / 100, 2);
            $lineTotal = round($lineGross + $lineTax, 2);

            $subtotal += $lineGross;
            $taxAmount += $lineTax;

            $quoteItems[] = [
                'store_product_id' => $storeProduct->id,
                'product_id' => $storeProduct->product_id,
                'name' => $storeProduct->product->name,
                'name_or' => $storeProduct->product->name_or,
                'unit' => $storeProduct->product->unit ?? 'piece',
                'unit_price' => $unitPrice,
                'quantity' => $quantity,
                'tax_rate' => $taxRate,
                'tax_amount' => $lineTax,
                'total_amount' => $lineTotal,
                'is_available' => empty($unavailableItems),
            ];
        }

        if (!empty($unavailableItems)) {
            $names = implode(', ', array_column($unavailableItems, 'name'));
            throw ValidationException::withMessages([
                'stock' => "Some items in your cart are currently out of stock or have insufficient quantity: {$names}",
            ]);
        }

        // Delivery fee: ₹29 base fee, FREE for orders ₹500 and above
        $deliveryFee = $subtotal >= 500.0 ? 0.00 : 29.00;
        $packagingFee = 15.00;

        // Coupon calculation
        $discountAmount = 0.00;
        $couponApplied = null;
        if ($couponCode) {
            $coupon = Coupon::where('code', $couponCode)->where('is_active', true)->first();
            if ($coupon && $coupon->isValidForAmount($subtotal)) {
                $discountAmount = $coupon->calculateDiscount($subtotal);
                $couponApplied = [
                    'code' => $coupon->code,
                    'title' => $coupon->title,
                    'discount_amount' => $discountAmount,
                ];
            } else {
                throw ValidationException::withMessages([
                    'coupon_code' => "Coupon code '{$couponCode}' is invalid or minimum order requirement not met.",
                ]);
            }
        }

        $grandTotal = max(0.00, round($subtotal + $taxAmount + $deliveryFee + $packagingFee - $discountAmount + $tipAmount, 2));

        return [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
            ],
            'branch' => [
                'id' => $branch->id,
                'name' => $branch->name,
                'city' => $branch->city,
                'estimated_delivery_minutes' => 30,
            ],
            'items' => $quoteItems,
            'summary' => [
                'item_count' => count($quoteItems),
                'subtotal' => round($subtotal, 2),
                'tax_amount' => round($taxAmount, 2),
                'delivery_fee' => round($deliveryFee, 2),
                'packaging_fee' => round($packagingFee, 2),
                'discount_amount' => round($discountAmount, 2),
                'tip_amount' => round($tipAmount, 2),
                'total_amount' => $grandTotal,
                'coupon' => $couponApplied,
                'free_delivery_threshold' => 500.00,
                'free_delivery_remaining' => max(0.00, round(500.00 - $subtotal, 2)),
                'estimated_delivery_minutes' => 30,
            ],
        ];
    }

    /**
     * Place order atomically, reserve stock, and generate delivery OTP.
     */
    public function placeOrder(User $customer, array $data): Order
    {
        $quote = $this->calculateQuote($data);
        $summary = $quote['summary'];
        $storeId = (int)$data['store_id'];
        $branchId = (int)($data['branch_id'] ?? 1);
        $paymentMethod = $data['payment_method'] ?? 'cash_on_delivery';

        // Resolve delivery address
        $deliveryAddressId = $data['delivery_address_id'] ?? null;
        $deliverySnapshot = [];
        $deliveryPincode = '751007';

        if ($deliveryAddressId) {
            $addr = UserAddress::where('user_id', $customer->id)->find($deliveryAddressId);
            if ($addr) {
                $deliverySnapshot = [
                    'recipient_name' => $addr->recipient_name,
                    'recipient_phone' => $addr->recipient_phone,
                    'address_line1' => $addr->address_line1,
                    'address_line2' => $addr->address_line2,
                    'landmark' => $addr->landmark,
                    'city' => $addr->city,
                    'district' => $addr->district,
                    'state' => $addr->state,
                    'pincode' => $addr->pincode,
                ];
                $deliveryPincode = $addr->pincode;
            }
        }

        if (empty($deliverySnapshot)) {
            $deliverySnapshot = [
                'recipient_name' => $data['recipient_name'] ?? $customer->name,
                'recipient_phone' => $data['recipient_phone'] ?? $customer->phone,
                'address_line1' => $data['address_line1'] ?? 'Saheed Nagar Market Road',
                'city' => $data['city'] ?? 'Bhubaneswar',
                'district' => 'Khordha',
                'state' => 'Odisha',
                'pincode' => $data['pincode'] ?? '751007',
            ];
            $deliveryPincode = $deliverySnapshot['pincode'];
        }

        return DB::transaction(function () use ($customer, $storeId, $branchId, $quote, $summary, $paymentMethod, $deliveryAddressId, $deliverySnapshot, $deliveryPincode, $data) {
            // 1. Create master order record
            $order = Order::create([
                'customer_id' => $customer->id,
                'store_id' => $storeId,
                'branch_id' => $branchId,
                'delivery_address_id' => $deliveryAddressId,
                'customer_name' => $deliverySnapshot['recipient_name'],
                'customer_phone' => $deliverySnapshot['recipient_phone'],
                'delivery_address_snapshot' => $deliverySnapshot,
                'delivery_pincode' => $deliveryPincode,
                'status' => 'placed',
                'order_lifecycle_status' => 'confirmed',
                'payment_method' => $paymentMethod,
                'payment_status' => $paymentMethod === 'cash_on_delivery' ? 'pending' : 'paid',
                'payment_reference' => $data['payment_reference'] ?? null,
                'subtotal' => $summary['subtotal'],
                'delivery_fee' => $summary['delivery_fee'],
                'packaging_fee' => $summary['packaging_fee'],
                'tax_amount' => $summary['tax_amount'],
                'discount_amount' => $summary['discount_amount'],
                'coupon_code' => $summary['coupon']['code'] ?? null,
                'tip_amount' => $summary['tip_amount'],
                'total_amount' => $summary['total_amount'],
                'estimated_delivery_minutes' => 30,
                'special_instructions' => $data['special_instructions'] ?? null,
                'placed_at' => now(),
            ]);

            // 2. Lock and reserve inventory & create line items
            foreach ($quote['items'] as $item) {
                $sp = StoreProduct::where('store_id', $storeId)
                    ->where('id', $item['store_product_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                $available = (float)$sp->physical_stock - (float)$sp->reserved_stock;
                if ($available < (float)$item['quantity']) {
                    throw ValidationException::withMessages([
                        'stock' => "Product '{$item['name']}' just went out of stock. Please adjust quantity.",
                    ]);
                }

                // Increment reserved stock so concurrent shoppers cannot oversell
                $sp->increment('reserved_stock', $item['quantity']);

                // Create stock_reservations record linked to this confirmed order
                DB::table('stock_reservations')->insert([
                    'uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'store_id' => $storeId,
                    'branch_id' => $branchId,
                    'store_product_id' => $sp->id,
                    'quantity' => $item['quantity'],
                    'reference_type' => 'order',
                    'reference_id' => $order->order_number,
                    'status' => 'active',
                    'reserved_at' => now(),
                    'expires_at' => now()->addMinutes(45),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                // Create line items
                OrderItem::create([
                    'order_id' => $order->id,
                    'store_product_id' => $item['store_product_id'],
                    'product_id' => $item['product_id'],
                    'product_name' => $item['name'],
                    'product_name_or' => $item['name_or'],
                    'unit' => $item['unit'],
                    'unit_price' => $item['unit_price'],
                    'quantity' => $item['quantity'],
                    'tax_rate' => $item['tax_rate'],
                    'tax_amount' => $item['tax_amount'],
                    'total_amount' => $item['total_amount'],
                ]);
            }

            // 4. Record initial status log
            OrderStatusLog::create([
                'order_id' => $order->id,
                'status' => 'placed',
                'notes' => 'Order placed successfully by customer on OdiaMart.',
                'created_by' => $customer->id,
                'created_at' => now(),
            ]);

            // 5. Update coupon usage
            if (!empty($summary['coupon']['code'])) {
                Coupon::where('code', $summary['coupon']['code'])->increment('used_count');
            }

            return $order->load(['items', 'store', 'branch', 'statusLogs']);
        });
    }

    /**
     * Cancel customer order and release reserved stock.
     */
    public function cancelOrder(Order $order, User $customer, string $reason): Order
    {
        if ($order->customer_id !== $customer->id) {
            throw ValidationException::withMessages([
                'order' => 'Unauthorized access to this order.',
            ]);
        }

        if (!in_array($order->status, ['placed', 'confirmed'])) {
            throw ValidationException::withMessages([
                'order' => 'Order is already being prepared or out for delivery and cannot be cancelled.',
            ]);
        }

        return DB::transaction(function () use ($order, $customer, $reason) {
            // Release reserved inventory
            $order->load('items.storeProduct');
            foreach ($order->items as $item) {
                if ($item->storeProduct) {
                    $item->storeProduct->decrement('reserved_stock', min((float)$item->quantity, (float)$item->storeProduct->reserved_stock));
                }
            }

            $order->update([
                'status' => 'cancelled',
                'cancellation_reason' => $reason,
                'cancelled_at' => now(),
            ]);

            OrderStatusLog::create([
                'order_id' => $order->id,
                'status' => 'cancelled',
                'notes' => "Cancelled by customer: {$reason}",
                'created_by' => $customer->id,
                'created_at' => now(),
            ]);

            return $order->fresh(['items', 'statusLogs']);
        });
    }

    /**
     * Prepare reorder cart items from past order.
     */
    public function prepareReorder(Order $order): array
    {
        $order->load(['items.storeProduct.product', 'store']);
        $reorderItems = [];
        $unavailableCount = 0;

        foreach ($order->items as $item) {
            $sp = $item->storeProduct;
            $isAvailable = $sp && $sp->is_available && ((float)$sp->physical_stock - (float)$sp->reserved_stock >= (float)$item->quantity);

            if (!$isAvailable) {
                $unavailableCount++;
            }

            $reorderItems[] = [
                'store_product_id' => $item->store_product_id,
                'product_id' => $item->product_id,
                'name' => $item->product_name,
                'name_or' => $item->product_name_or,
                'unit' => $item->unit,
                'selling_price' => $sp ? (float)$sp->selling_price : (float)$item->unit_price,
                'quantity' => (float)$item->quantity,
                'is_available' => $isAvailable,
            ];
        }

        return [
            'store_id' => $order->store_id,
            'store_name' => $order->store->name,
            'items' => $reorderItems,
            'all_available' => $unavailableCount === 0,
            'unavailable_count' => $unavailableCount,
        ];
    }
}
