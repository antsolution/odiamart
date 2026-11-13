<?php

namespace App\Services;

use App\Models\InventoryBatch;
use App\Models\PosPayment;
use App\Models\PosReturn;
use App\Models\PosReturnItem;
use App\Models\PosSale;
use App\Models\PosSaleItem;
use App\Models\PosShift;
use App\Models\Store;
use App\Models\StoreBranch;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class PosService
{
    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    /**
     * Open a new POS cashier shift.
     */
    public function openShift(
        User $cashier,
        Store $store,
        ?StoreBranch $branch,
        float $openingCash,
        ?string $notes = null
    ): PosShift {
        // Check if there is an active shift for this cashier
        $existingShift = PosShift::where('cashier_user_id', $cashier->id)
            ->where('store_id', $store->id)
            ->where('status', 'open')
            ->first();

        if ($existingShift) {
            return $existingShift;
        }

        $branchCode = $branch ? $branch->branch_code ?? 'BR' : 'MAIN';
        $shiftCode = 'SHIFT-' . strtoupper($branchCode) . '-' . date('Ymd-His');

        return PosShift::create([
            'store_id' => $store->id,
            'branch_id' => $branch?->id,
            'cashier_user_id' => $cashier->id,
            'shift_code' => $shiftCode,
            'opening_cash' => $openingCash,
            'status' => 'open',
            'opening_notes' => $notes,
            'started_at' => now(),
        ]);
    }

    /**
     * Close a POS cashier shift and perform Z-report cash reconciliation.
     */
    public function closeShift(
        PosShift $shift,
        float $closingCash,
        ?string $notes = null
    ): PosShift {
        if ($shift->status === 'closed') {
            return $shift;
        }

        return DB::transaction(function () use ($shift, $closingCash, $notes) {
            // Aggregate all sales completed in this shift
            $sales = PosSale::where('pos_shift_id', $shift->id)->get();
            $salesCount = $sales->count();
            $totalSales = $sales->sum('total_amount');
            $totalTax = $sales->sum('tax_amount');
            $totalDiscount = $sales->sum('discount_amount');

            // Aggregate payments by method
            $payments = PosPayment::whereIn('pos_sale_id', $sales->pluck('id'))->get();
            $totalCash = $payments->where('payment_method', 'cash')->sum('amount');
            $totalUpi = $payments->where('payment_method', 'upi')->sum('amount');
            $totalCard = $payments->where('payment_method', 'card')->sum('amount');

            // Aggregate returns
            $returns = PosReturn::where('pos_shift_id', $shift->id)->get();
            $refundsCount = $returns->count();
            $totalRefunds = $returns->sum('total_refund_amount');
            $cashRefunds = $returns->where('refund_payment_method', 'cash')->sum('total_refund_amount');

            // Expected cash in drawer = opening_cash + cash_sales - cash_refunds
            $expectedCash = $shift->opening_cash + $totalCash - $cashRefunds;
            $cashDifference = $closingCash - $expectedCash;

            $shift->update([
                'closing_cash' => $closingCash,
                'expected_cash' => $expectedCash,
                'cash_difference' => $cashDifference,
                'total_sales_amount' => $totalSales,
                'total_tax_amount' => $totalTax,
                'total_discount_amount' => $totalDiscount,
                'total_cash_amount' => $totalCash,
                'total_upi_amount' => $totalUpi,
                'total_card_amount' => $totalCard,
                'total_refunds_amount' => $totalRefunds,
                'sales_count' => $salesCount,
                'refunds_count' => $refundsCount,
                'status' => 'closed',
                'closing_notes' => $notes,
                'ended_at' => now(),
            ]);

            return $shift->fresh();
        });
    }

    /**
     * Process a supermarket checkout sale (live or offline sync).
     */
    public function processSale(
        array $data,
        User $cashier,
        Store $store,
        ?StoreBranch $branch = null
    ): PosSale {
        return DB::transaction(function () use ($data, $cashier, $store, $branch) {
            $clientSaleUuid = $data['client_sale_uuid'] ?? (string) Str::uuid();

            // Idempotency check: if sale with this client_sale_uuid already exists, return it!
            $existingSale = PosSale::where('client_sale_uuid', $clientSaleUuid)
                ->with(['items', 'payments', 'store', 'branch', 'cashier'])
                ->first();

            if ($existingSale) {
                return $existingSale;
            }

            // Find current active shift for this cashier
            $shift = PosShift::where('cashier_user_id', $cashier->id)
                ->where('store_id', $store->id)
                ->where('status', 'open')
                ->first();

            $itemsData = $data['items'] ?? [];
            if (empty($itemsData)) {
                throw new InvalidArgumentException("A POS sale must contain at least one item.");
            }

            // Financial Calculations
            $subtotal = 0.00;
            $totalTax = 0.00;
            $totalCgst = 0.00;
            $totalSgst = 0.00;
            $totalItemDiscount = 0.00;
            $processedItems = [];
            $hasConflict = false;
            $conflictNotes = [];

            foreach ($itemsData as $item) {
                $storeProductId = $item['store_product_id'];
                $quantity = (float) $item['quantity'];

                if ($quantity <= 0) {
                    throw new InvalidArgumentException("Item quantity must be greater than zero.");
                }

                // Lock StoreProduct row for atomic stock check and pricing
                $storeProduct = StoreProduct::where('id', $storeProductId)
                    ->where('store_id', $store->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                $product = $storeProduct->product;
                $variant = $storeProduct->variant;
                $unitPrice = (float) ($item['unit_price'] ?? $storeProduct->selling_price);
                $mrp = (float) ($storeProduct->mrp ?? $product->mrp ?? $unitPrice);
                $taxRate = (float) ($item['tax_rate'] ?? 0.00);

                // Compute line items
                $lineSubtotal = round($quantity * $unitPrice, 2);
                $itemDiscount = (float) ($item['discount_amount'] ?? 0.00);
                $taxableAmount = max(0, $lineSubtotal - $itemDiscount);
                
                // GST Calculation (Odisha intra-state: 50% CGST, 50% SGST)
                $lineTax = round($taxableAmount * ($taxRate / 100), 2);
                $lineCgst = round($lineTax / 2, 2);
                $lineSgst = round($lineTax - $lineCgst, 2);
                $lineTotal = round($taxableAmount + $lineTax, 2);

                $subtotal += $lineSubtotal;
                $totalTax += $lineTax;
                $totalCgst += $lineCgst;
                $totalSgst += $lineSgst;
                $totalItemDiscount += $itemDiscount;

                // Inventory verification & deduction
                $batchId = $item['batch_id'] ?? null;
                $isOfflineSync = ($data['sale_channel'] ?? 'pos_online') === 'pos_offline_synced';

                if ($storeProduct->available_stock < $quantity) {
                    if ($isOfflineSync) {
                        // Offline conflict detected! Record conflict note, but proceed with stock deduction to reconcile ledger
                        $hasConflict = true;
                        $conflictNotes[] = "Stock deficit for {$product->name}: Available was {$storeProduct->available_stock}, sold {$quantity} offline.";
                    } else {
                        throw new InvalidArgumentException("Insufficient available stock for {$product->name}. Requested: {$quantity}, Available: {$storeProduct->available_stock}");
                    }
                }

                $processedItems[] = [
                    'store_product' => $storeProduct,
                    'product' => $product,
                    'variant' => $variant,
                    'batch_id' => $batchId,
                    'quantity' => $quantity,
                    'is_weight_based' => (bool) ($item['is_weight_based'] ?? $product->is_weight_based ?? false),
                    'unit' => $item['unit'] ?? $product->unit ?? 'piece',
                    'unit_price' => $unitPrice,
                    'mrp' => $mrp,
                    'discount_amount' => $itemDiscount,
                    'tax_rate' => $taxRate,
                    'tax_amount' => $lineTax,
                    'total_amount' => $lineTotal,
                ];
            }

            // Bill-level discount
            $discountType = $data['discount_type'] ?? 'none';
            $discountValue = (float) ($data['discount_value'] ?? 0.00);
            $billDiscount = 0.00;

            if ($discountType === 'percentage' && $discountValue > 0) {
                $billDiscount = round(($subtotal * ($discountValue / 100)), 2);
            } elseif ($discountType === 'flat' && $discountValue > 0) {
                $billDiscount = min($subtotal, $discountValue);
            }

            $totalDiscount = $totalItemDiscount + $billDiscount;
            $rawTotal = round(($subtotal - $billDiscount) + $totalTax, 2);
            $roundedTotal = round($rawTotal);
            $roundingAdjustment = round($roundedTotal - $rawTotal, 2);

            // Generate Invoice Number
            $branchCode = $branch ? $branch->branch_code ?? 'BR' : 'M';
            $invoiceNumber = 'INV-' . strtoupper($branchCode) . '-' . date('Ymd') . '-' . strtoupper(Str::random(5));

            // Create POS Sale Record
            $posSale = PosSale::create([
                'invoice_number' => $invoiceNumber,
                'client_sale_uuid' => $clientSaleUuid,
                'store_id' => $store->id,
                'branch_id' => $branch?->id,
                'pos_shift_id' => $shift?->id,
                'cashier_user_id' => $cashier->id,
                'customer_user_id' => $data['customer_user_id'] ?? null,
                'customer_name' => $data['customer_name'] ?? 'Walk-in Customer',
                'customer_phone' => $data['customer_phone'] ?? null,
                'subtotal' => $subtotal,
                'discount_type' => $discountType,
                'discount_value' => $discountValue,
                'discount_amount' => $totalDiscount,
                'discount_authorized_by' => $data['discount_authorized_by'] ?? null,
                'tax_amount' => $totalTax,
                'cgst_amount' => $totalCgst,
                'sgst_amount' => $totalSgst,
                'igst_amount' => 0.00,
                'rounding_adjustment' => $roundingAdjustment,
                'total_amount' => $roundedTotal,
                'payment_status' => 'paid',
                'sale_channel' => $data['sale_channel'] ?? 'pos_online',
                'synced_at' => ($data['sale_channel'] ?? '') === 'pos_offline_synced' ? now() : null,
                'has_conflict' => $hasConflict,
                'conflict_notes' => !empty($conflictNotes) ? implode("\n", $conflictNotes) : null,
                'notes' => $data['notes'] ?? null,
            ]);

            // Save line items and deduct inventory atomically
            foreach ($processedItems as $item) {
                PosSaleItem::create([
                    'pos_sale_id' => $posSale->id,
                    'store_product_id' => $item['store_product']->id,
                    'product_id' => $item['product']->id,
                    'product_variant_id' => $item['variant']?->id,
                    'batch_id' => $item['batch_id'],
                    'product_name' => $item['product']->name,
                    'product_name_or' => $item['product']->name_or,
                    'sku' => $item['product']->sku,
                    'barcode' => $item['product']->barcode,
                    'quantity' => $item['quantity'],
                    'is_weight_based' => $item['is_weight_based'],
                    'unit' => $item['unit'],
                    'unit_price' => $item['unit_price'],
                    'mrp' => $item['mrp'],
                    'discount_amount' => $item['discount_amount'],
                    'tax_rate' => $item['tax_rate'],
                    'tax_amount' => $item['tax_amount'],
                    'total_amount' => $item['total_amount'],
                ]);

                // Deduct from unified inventory ledger via Phase 5 InventoryService
                $this->inventoryService->recordDirectSale(
                    storeProduct: $item['store_product'],
                    quantity: $item['quantity'],
                    referenceId: $posSale->uuid,
                    saleType: 'pos_sale',
                    userId: $cashier->id,
                    batchId: $item['batch_id'],
                    allowDeficit: $isOfflineSync
                );
            }

            // Process Payments (Cash, UPI, Card, Split)
            $paymentsData = $data['payments'] ?? [];
            if (empty($paymentsData)) {
                // Default to cash if not provided
                $paymentsData = [
                    [
                        'payment_method' => $data['payment_method'] ?? 'cash',
                        'amount' => $roundedTotal,
                        'tendered_amount' => $data['tendered_amount'] ?? $roundedTotal,
                        'change_returned' => max(0, ((float) ($data['tendered_amount'] ?? $roundedTotal)) - $roundedTotal),
                        'transaction_reference' => $data['transaction_reference'] ?? null,
                    ]
                ];
            }

            foreach ($paymentsData as $pay) {
                $amount = (float) $pay['amount'];
                $method = $pay['payment_method'];
                $tendered = isset($pay['tendered_amount']) ? (float) $pay['tendered_amount'] : $amount;
                $change = isset($pay['change_returned']) ? (float) $pay['change_returned'] : max(0, $tendered - $amount);

                PosPayment::create([
                    'pos_sale_id' => $posSale->id,
                    'payment_method' => $method,
                    'amount' => $amount,
                    'tendered_amount' => $tendered,
                    'change_returned' => $change,
                    'transaction_reference' => $pay['transaction_reference'] ?? null,
                    'card_last_four' => $pay['card_last_four'] ?? null,
                    'card_type' => $pay['card_type'] ?? null,
                    'status' => 'completed',
                ]);
            }

            // If active shift, update shift totals
            if ($shift) {
                $shift->increment('sales_count');
                $shift->increment('total_sales_amount', $roundedTotal);
                $shift->increment('total_tax_amount', $totalTax);
                $shift->increment('total_discount_amount', $totalDiscount);

                foreach ($paymentsData as $p) {
                    $m = $p['payment_method'];
                    $amt = (float) $p['amount'];
                    if ($m === 'cash') $shift->increment('total_cash_amount', $amt);
                    elseif ($m === 'upi') $shift->increment('total_upi_amount', $amt);
                    elseif ($m === 'card') $shift->increment('total_card_amount', $amt);
                }
            }

            return $posSale->load(['items', 'payments', 'store', 'branch', 'cashier']);
        });
    }

    /**
     * Batch sync offline sales from Dexie.js with idempotency & conflict detection.
     */
    public function syncOfflineSales(
        array $salesPayload,
        User $cashier,
        Store $store,
        ?StoreBranch $branch = null
    ): array {
        $synced = [];
        $conflicts = [];
        $failed = [];

        foreach ($salesPayload as $saleData) {
            try {
                $saleData['sale_channel'] = 'pos_offline_synced';
                $sale = $this->processSale($saleData, $cashier, $store, $branch);

                if ($sale->has_conflict) {
                    $conflicts[] = $sale;
                } else {
                    $synced[] = $sale;
                }
            } catch (\Throwable $e) {
                $failed[] = [
                    'client_sale_uuid' => $saleData['client_sale_uuid'] ?? null,
                    'error' => $e->getMessage(),
                ];
            }
        }

        return [
            'synced_count' => count($synced),
            'conflicts_count' => count($conflicts),
            'failed_count' => count($failed),
            'synced' => $synced,
            'conflicts' => $conflicts,
            'failed' => $failed,
        ];
    }

    /**
     * Process a product return / refund against an existing sale.
     */
    public function processReturn(
        int|string $saleId,
        array $returnItems,
        string $refundMethod,
        string $reason,
        bool $restock,
        User $cashier
    ): PosReturn {
        return DB::transaction(function () use ($saleId, $returnItems, $refundMethod, $reason, $restock, $cashier) {
            $sale = PosSale::with(['items', 'shift'])->findOrFail($saleId);

            if (empty($returnItems)) {
                throw new InvalidArgumentException("At least one item must be returned.");
            }

            $totalRefund = 0.00;
            $itemsToProcess = [];

            foreach ($returnItems as $retItem) {
                $saleItemId = $retItem['pos_sale_item_id'];
                $quantity = (float) $retItem['quantity'];
                $condition = $retItem['condition'] ?? 'resellable';

                $saleItem = PosSaleItem::where('id', $saleItemId)
                    ->where('pos_sale_id', $sale->id)
                    ->firstOrFail();

                $maxReturnable = $saleItem->quantity - $saleItem->returned_quantity;
                if ($quantity <= 0 || $quantity > $maxReturnable) {
                    throw new InvalidArgumentException("Invalid return quantity for {$saleItem->product_name}. Max returnable: {$maxReturnable}");
                }

                $refundAmount = round($quantity * $saleItem->unit_price, 2);
                $totalRefund += $refundAmount;

                $itemsToProcess[] = [
                    'sale_item' => $saleItem,
                    'quantity' => $quantity,
                    'unit_price' => $saleItem->unit_price,
                    'refund_amount' => $refundAmount,
                    'condition' => $condition,
                ];
            }

            // Create Return Record
            $branchCode = $sale->branch ? $sale->branch->branch_code ?? 'BR' : 'M';
            $returnNumber = 'RET-' . strtoupper($branchCode) . '-' . date('Ymd') . '-' . strtoupper(Str::random(5));

            $posReturn = PosReturn::create([
                'return_number' => $returnNumber,
                'pos_sale_id' => $sale->id,
                'store_id' => $sale->store_id,
                'branch_id' => $sale->branch_id,
                'pos_shift_id' => $sale->pos_shift_id,
                'cashier_user_id' => $cashier->id,
                'total_refund_amount' => $totalRefund,
                'refund_payment_method' => $refundMethod,
                'reason' => $reason,
                'restock_inventory' => $restock,
            ]);

            foreach ($itemsToProcess as $item) {
                PosReturnItem::create([
                    'pos_return_id' => $posReturn->id,
                    'pos_sale_item_id' => $item['sale_item']->id,
                    'store_product_id' => $item['sale_item']->store_product_id,
                    'batch_id' => $item['sale_item']->batch_id,
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'refund_amount' => $item['refund_amount'],
                    'condition' => $item['condition'],
                ]);

                // Update returned quantity on sale item
                $item['sale_item']->increment('returned_quantity', $item['quantity']);

                // Adjust inventory if restock enabled
                if ($restock) {
                    $adjType = match ($item['condition']) {
                        'damaged' => 'damaged',
                        'expired' => 'expired',
                        default => 'returned_by_customer',
                    };

                    $storeProd = StoreProduct::findOrFail($item['sale_item']->store_product_id);
                    $this->inventoryService->adjustStock(
                        storeProduct: $storeProd,
                        quantityAdjusted: $adjType === 'returned_by_customer' ? $item['quantity'] : -$item['quantity'],
                        adjustmentType: $adjType,
                        reason: "POS Return #{$returnNumber}: {$reason}",
                        userId: $cashier->id,
                        batchId: $item['sale_item']->batch_id
                    );
                }
            }

            // Update sale status
            $totalOriginalItems = $sale->items->sum('quantity');
            $totalReturnedItems = $sale->items->sum('returned_quantity');
            $sale->update([
                'payment_status' => $totalReturnedItems >= $totalOriginalItems ? 'refunded' : 'partially_refunded'
            ]);

            // Update shift if present
            if ($sale->shift && $sale->shift->status === 'open') {
                $sale->shift->increment('refunds_count');
                $sale->shift->increment('total_refunds_amount', $totalRefund);
            }

            return $posReturn->load(['items', 'sale', 'cashier']);
        });
    }

    /**
     * Generate daily Z-report / Shift summary.
     */
    public function getDailyReport(Store $store, ?StoreBranch $branch = null, ?string $date = null): array
    {
        $targetDate = $date ?? date('Y-m-d');

        $query = PosSale::where('store_id', $store->id)
            ->whereDate('created_at', $targetDate);

        if ($branch) {
            $query->where('branch_id', $branch->id);
        }

        $sales = $query->with('payments')->get();
        $saleIds = $sales->pluck('id');

        $payments = PosPayment::whereIn('pos_sale_id', $saleIds)->get();
        $returns = PosReturn::where('store_id', $store->id)
            ->whereDate('created_at', $targetDate)
            ->get();

        $grossSales = $sales->sum('subtotal');
        $totalDiscounts = $sales->sum('discount_amount');
        $totalTax = $sales->sum('tax_amount');
        $netSales = $sales->sum('total_amount');
        $totalRefunds = $returns->sum('total_refund_amount');

        return [
            'date' => $targetDate,
            'store_id' => $store->id,
            'branch_id' => $branch?->id,
            'sales_count' => $sales->count(),
            'refunds_count' => $returns->count(),
            'financial_summary' => [
                'gross_sales' => round($grossSales, 2),
                'total_discounts' => round($totalDiscounts, 2),
                'taxable_amount' => round($grossSales - $totalDiscounts, 2),
                'cgst_amount' => round($sales->sum('cgst_amount'), 2),
                'sgst_amount' => round($sales->sum('sgst_amount'), 2),
                'total_tax' => round($totalTax, 2),
                'net_sales' => round($netSales, 2),
                'total_refunds' => round($totalRefunds, 2),
                'final_settlement' => round($netSales - $totalRefunds, 2),
            ],
            'payment_breakdown' => [
                'cash' => round($payments->where('payment_method', 'cash')->sum('amount'), 2),
                'upi' => round($payments->where('payment_method', 'upi')->sum('amount'), 2),
                'card' => round($payments->where('payment_method', 'card')->sum('amount'), 2),
            ],
        ];
    }
}
