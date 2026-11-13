<?php

namespace App\Services;

use App\Models\GoodsReceipt;
use App\Models\GoodsReceiptItem;
use App\Models\InventoryBatch;
use App\Models\InventoryMovement;
use App\Models\PurchaseOrder;
use App\Models\StockAdjustment;
use App\Models\StockReservation;
use App\Models\StoreProduct;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class InventoryService
{
    /**
     * Record a manual or audited stock adjustment (Opening, Damage, Expiry, Return, Audit).
     */
    public function adjustStock(
        StoreProduct $storeProduct,
        float $quantityAdjusted,
        string $adjustmentType,
        string $reason,
        int $userId,
        ?int $batchId = null,
        float $unitCost = 0.00
    ): StockAdjustment {
        return DB::transaction(function () use (
            $storeProduct,
            $quantityAdjusted,
            $adjustmentType,
            $reason,
            $userId,
            $batchId,
            $unitCost
        ) {
            // Row lock store product
            $sp = StoreProduct::where('id', $storeProduct->id)->lockForUpdate()->firstOrFail();

            $physBefore = (float) $sp->physical_stock;
            $physAfter = round(max(0, $physBefore + $quantityAdjusted), 2);
            $resBefore = (float) $sp->reserved_stock;
            $resAfter = $resBefore;
            $availBefore = round(max(0, $physBefore - $resBefore), 2);
            $availAfter = round(max(0, $physAfter - $resAfter), 2);

            // Update store product stock
            $sp->physical_stock = $physAfter;
            if ($availAfter <= 0) {
                $sp->stock_status = 'out_of_stock';
                $sp->is_available = false;
            } elseif ($availAfter <= (float) $sp->low_stock_threshold) {
                $sp->stock_status = 'low_stock';
                $sp->is_available = true;
            } else {
                $sp->stock_status = 'in_stock';
                $sp->is_available = true;
            }
            $sp->save();

            // If batch specified, adjust batch current quantity
            if ($batchId) {
                $batch = InventoryBatch::where('id', $batchId)->lockForUpdate()->first();
                if ($batch) {
                    $batch->current_quantity = round(max(0, (float) $batch->current_quantity + $quantityAdjusted), 2);
                    if ($batch->current_quantity <= 0) {
                        $batch->status = 'depleted';
                    }
                    $batch->save();
                }
            }

            // Create Stock Adjustment record
            $adj = StockAdjustment::create([
                'store_id' => $sp->store_id,
                'branch_id' => $sp->branch_id,
                'store_product_id' => $sp->id,
                'batch_id' => $batchId,
                'adjustment_type' => $adjustmentType,
                'quantity_before' => $physBefore,
                'quantity_adjusted' => $quantityAdjusted,
                'quantity_after' => $physAfter,
                'unit_cost' => $unitCost,
                'reason' => $reason,
                'adjusted_by' => $userId,
            ]);

            // Create immutable Inventory Movement ledger entry
            InventoryMovement::create([
                'store_id' => $sp->store_id,
                'branch_id' => $sp->branch_id,
                'store_product_id' => $sp->id,
                'batch_id' => $batchId,
                'movement_type' => $quantityAdjusted >= 0 ? 'adjustment_add' : 'adjustment_subtract',
                'quantity' => abs($quantityAdjusted),
                'direction' => $quantityAdjusted >= 0 ? 'in' : 'out',
                'physical_stock_before' => $physBefore,
                'physical_stock_after' => $physAfter,
                'reserved_stock_before' => $resBefore,
                'reserved_stock_after' => $resAfter,
                'available_stock_before' => $availBefore,
                'available_stock_after' => $availAfter,
                'unit_cost' => $unitCost,
                'reference_type' => 'stock_adjustment',
                'reference_id' => $adj->adjustment_number,
                'user_id' => $userId,
                'notes' => $reason,
            ]);

            return $adj;
        });
    }

    /**
     * Hold stock for active checkout / order with row locking to prevent overselling.
     */
    public function reserveStock(
        StoreProduct $storeProduct,
        float $quantity,
        string $referenceType,
        string $referenceId,
        ?int $expiresInMinutes = 15,
        ?int $batchId = null
    ): StockReservation {
        if ($quantity <= 0) {
            throw new InvalidArgumentException('Reservation quantity must be greater than zero.');
        }

        return DB::transaction(function () use (
            $storeProduct,
            $quantity,
            $referenceType,
            $referenceId,
            $expiresInMinutes,
            $batchId
        ) {
            // Lock store product row
            $sp = StoreProduct::where('id', $storeProduct->id)->lockForUpdate()->firstOrFail();

            $availBefore = round(max(0, (float) $sp->physical_stock - (float) $sp->reserved_stock), 2);

            if ($availBefore < $quantity) {
                throw new InvalidArgumentException("Insufficient available stock. Requested: {$quantity}, Available: {$availBefore}");
            }

            $resBefore = (float) $sp->reserved_stock;
            $resAfter = round($resBefore + $quantity, 2);
            $availAfter = round(max(0, (float) $sp->physical_stock - $resAfter), 2);

            // Update reserved stock
            $sp->reserved_stock = $resAfter;
            if ($availAfter <= 0) {
                $sp->stock_status = 'out_of_stock';
                $sp->is_available = false;
            } elseif ($availAfter <= (float) $sp->low_stock_threshold) {
                $sp->stock_status = 'low_stock';
            }
            $sp->save();

            // Create Reservation
            $reservation = StockReservation::create([
                'store_id' => $sp->store_id,
                'branch_id' => $sp->branch_id,
                'store_product_id' => $sp->id,
                'batch_id' => $batchId,
                'quantity' => $quantity,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'status' => 'active',
                'reserved_at' => now(),
                'expires_at' => $expiresInMinutes ? now()->addMinutes($expiresInMinutes) : null,
            ]);

            // Ledger record for reservation
            InventoryMovement::create([
                'store_id' => $sp->store_id,
                'branch_id' => $sp->branch_id,
                'store_product_id' => $sp->id,
                'batch_id' => $batchId,
                'movement_type' => 'stock_reservation',
                'quantity' => $quantity,
                'direction' => 'out',
                'physical_stock_before' => (float) $sp->physical_stock,
                'physical_stock_after' => (float) $sp->physical_stock,
                'reserved_stock_before' => $resBefore,
                'reserved_stock_after' => $resAfter,
                'available_stock_before' => $availBefore,
                'available_stock_after' => $availAfter,
                'unit_cost' => 0.00,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'notes' => "Reserved {$quantity} for {$referenceType} #{$referenceId}",
            ]);

            return $reservation;
        });
    }

    /**
     * Release reservation back to available sellable stock (e.g. checkout abandoned or order cancelled).
     */
    public function releaseReservation(StockReservation $reservation, string $reason = 'Reservation expired or cancelled'): void
    {
        DB::transaction(function () use ($reservation, $reason) {
            $res = StockReservation::where('id', $reservation->id)->lockForUpdate()->firstOrFail();

            if ($res->status !== 'active') {
                return;
            }

            $sp = StoreProduct::where('id', $res->store_product_id)->lockForUpdate()->firstOrFail();

            $resBefore = (float) $sp->reserved_stock;
            $resAfter = round(max(0, $resBefore - (float) $res->quantity), 2);
            $availBefore = round(max(0, (float) $sp->physical_stock - $resBefore), 2);
            $availAfter = round(max(0, (float) $sp->physical_stock - $resAfter), 2);

            $sp->reserved_stock = $resAfter;
            if ($availAfter > 0) {
                $sp->is_available = true;
                $sp->stock_status = $availAfter <= (float) $sp->low_stock_threshold ? 'low_stock' : 'in_stock';
            }
            $sp->save();

            $res->update([
                'status' => 'released',
                'released_at' => now(),
            ]);

            // Movement record for release
            InventoryMovement::create([
                'store_id' => $sp->store_id,
                'branch_id' => $sp->branch_id,
                'store_product_id' => $sp->id,
                'batch_id' => $res->batch_id,
                'movement_type' => 'reservation_release',
                'quantity' => (float) $res->quantity,
                'direction' => 'in',
                'physical_stock_before' => (float) $sp->physical_stock,
                'physical_stock_after' => (float) $sp->physical_stock,
                'reserved_stock_before' => $resBefore,
                'reserved_stock_after' => $resAfter,
                'available_stock_before' => $availBefore,
                'available_stock_after' => $availAfter,
                'unit_cost' => 0.00,
                'reference_type' => $res->reference_type,
                'reference_id' => $res->reference_id,
                'notes' => $reason,
            ]);
        });
    }

    /**
     * Commit a stock reservation into a fulfilled online sale / checkout.
     */
    public function commitReservation(
        StockReservation $reservation,
        string $movementType = 'online_sale',
        ?int $userId = null
    ): void {
        DB::transaction(function () use ($reservation, $movementType, $userId) {
            $res = StockReservation::where('id', $reservation->id)->lockForUpdate()->firstOrFail();

            if ($res->status !== 'active') {
                return;
            }

            $sp = StoreProduct::where('id', $res->store_product_id)->lockForUpdate()->firstOrFail();

            $qty = (float) $res->quantity;
            $physBefore = (float) $sp->physical_stock;
            $physAfter = round(max(0, $physBefore - $qty), 2);
            $resBefore = (float) $sp->reserved_stock;
            $resAfter = round(max(0, $resBefore - $qty), 2);
            $availBefore = round(max(0, $physBefore - $resBefore), 2);
            $availAfter = round(max(0, $physAfter - $resAfter), 2);

            $sp->physical_stock = $physAfter;
            $sp->reserved_stock = $resAfter;
            if ($availAfter <= 0) {
                $sp->stock_status = 'out_of_stock';
                $sp->is_available = false;
            } elseif ($availAfter <= (float) $sp->low_stock_threshold) {
                $sp->stock_status = 'low_stock';
                $sp->is_available = true;
            } else {
                $sp->stock_status = 'in_stock';
                $sp->is_available = true;
            }
            $sp->save();

            // Deduct from batch if applicable
            if ($res->batch_id) {
                $batch = InventoryBatch::where('id', $res->batch_id)->lockForUpdate()->first();
                if ($batch) {
                    $batch->current_quantity = round(max(0, (float) $batch->current_quantity - $qty), 2);
                    if ($batch->current_quantity <= 0) {
                        $batch->status = 'depleted';
                    }
                    $batch->save();
                }
            }

            $res->update([
                'status' => 'committed',
                'committed_at' => now(),
            ]);

            // Ledger record for fulfilled order
            InventoryMovement::create([
                'store_id' => $sp->store_id,
                'branch_id' => $sp->branch_id,
                'store_product_id' => $sp->id,
                'batch_id' => $res->batch_id,
                'movement_type' => $movementType,
                'quantity' => $qty,
                'direction' => 'out',
                'physical_stock_before' => $physBefore,
                'physical_stock_after' => $physAfter,
                'reserved_stock_before' => $resBefore,
                'reserved_stock_after' => $resAfter,
                'available_stock_before' => $availBefore,
                'available_stock_after' => $availAfter,
                'unit_cost' => 0.00,
                'reference_type' => $res->reference_type,
                'reference_id' => $res->reference_id,
                'user_id' => $userId,
                'notes' => "Fulfilled {$movementType} for #{$res->reference_id}",
            ]);
        });
    }

    /**
     * Direct sale checkout (e.g., POS terminal cashier sales).
     */
    public function recordDirectSale(
        StoreProduct $storeProduct,
        float $quantity,
        string $referenceId,
        string $saleType = 'pos_sale',
        ?int $userId = null,
        ?int $batchId = null,
        bool $allowDeficit = false
    ): void {
        if ($quantity <= 0) {
            throw new InvalidArgumentException('Sale quantity must be positive.');
        }

        DB::transaction(function () use (
            $storeProduct,
            $quantity,
            $referenceId,
            $saleType,
            $userId,
            $batchId,
            $allowDeficit
        ) {
            $sp = StoreProduct::where('id', $storeProduct->id)->lockForUpdate()->firstOrFail();

            $availBefore = round(max(0, (float) $sp->physical_stock - (float) $sp->reserved_stock), 2);
            if ($availBefore < $quantity && !$allowDeficit) {
                throw new InvalidArgumentException("Insufficient available stock for POS sale. Available: {$availBefore}, Requested: {$quantity}");
            }

            $physBefore = (float) $sp->physical_stock;
            $physAfter = round(max(0, $physBefore - $quantity), 2);
            $resBefore = (float) $sp->reserved_stock;
            $resAfter = $resBefore;
            $availAfter = round(max(0, $physAfter - $resAfter), 2);

            $sp->physical_stock = $physAfter;
            if ($availAfter <= 0) {
                $sp->stock_status = 'out_of_stock';
                $sp->is_available = false;
            } elseif ($availAfter <= (float) $sp->low_stock_threshold) {
                $sp->stock_status = 'low_stock';
                $sp->is_available = true;
            } else {
                $sp->stock_status = 'in_stock';
                $sp->is_available = true;
            }
            $sp->save();

            // Deduct batch if specified
            if ($batchId) {
                $batch = InventoryBatch::where('id', $batchId)->lockForUpdate()->first();
                if ($batch) {
                    $batch->current_quantity = round(max(0, (float) $batch->current_quantity - $quantity), 2);
                    if ($batch->current_quantity <= 0) {
                        $batch->status = 'depleted';
                    }
                    $batch->save();
                }
            }

            // Ledger entry
            InventoryMovement::create([
                'store_id' => $sp->store_id,
                'branch_id' => $sp->branch_id,
                'store_product_id' => $sp->id,
                'batch_id' => $batchId,
                'movement_type' => $saleType,
                'quantity' => $quantity,
                'direction' => 'out',
                'physical_stock_before' => $physBefore,
                'physical_stock_after' => $physAfter,
                'reserved_stock_before' => $resBefore,
                'reserved_stock_after' => $resAfter,
                'available_stock_before' => $availBefore,
                'available_stock_after' => $availAfter,
                'unit_cost' => (float) $sp->selling_price,
                'reference_type' => $saleType,
                'reference_id' => $referenceId,
                'user_id' => $userId,
                'notes' => "Direct {$saleType} sale #{$referenceId}",
            ]);
        });
    }

    /**
     * Process Goods Receipt Note (GRN) from Supplier delivery.
     */
    public function receiveGoods(
        PurchaseOrder $po,
        array $grnData,
        array $itemsData,
        int $userId
    ): GoodsReceipt {
        return DB::transaction(function () use ($po, $grnData, $itemsData, $userId) {
            $grn = GoodsReceipt::create([
                'purchase_order_id' => $po->id,
                'store_id' => $po->store_id,
                'branch_id' => $po->branch_id,
                'supplier_id' => $po->supplier_id,
                'received_by' => $userId,
                'received_at' => now(),
                'invoice_number' => $grnData['invoice_number'] ?? null,
                'invoice_date' => $grnData['invoice_date'] ?? null,
                'invoice_amount' => $grnData['invoice_amount'] ?? null,
                'status' => 'verified',
                'notes' => $grnData['notes'] ?? null,
            ]);

            foreach ($itemsData as $item) {
                $qtyReceived = (float) $item['quantity_received'];
                $unitCost = (float) $item['unit_cost'];
                $batchNumber = $item['batch_number'] ?? ('BAT-' . date('Ym') . '-' . strtoupper(\Illuminate\Support\Str::random(5)));
                $expiryDate = $item['expiry_date'] ?? null;
                $mfgDate = $item['manufacturing_date'] ?? null;

                // 1. Record Goods Receipt Item
                $grnItem = GoodsReceiptItem::create([
                    'goods_receipt_id' => $grn->id,
                    'purchase_order_item_id' => $item['purchase_order_item_id'] ?? null,
                    'product_id' => $item['product_id'],
                    'product_variant_id' => $item['product_variant_id'] ?? null,
                    'store_product_id' => $item['store_product_id'],
                    'quantity_received' => $qtyReceived,
                    'quantity_rejected' => (float) ($item['quantity_rejected'] ?? 0.00),
                    'rejection_reason' => $item['rejection_reason'] ?? null,
                    'unit_cost' => $unitCost,
                    'batch_number' => $batchNumber,
                    'manufacturing_date' => $mfgDate,
                    'expiry_date' => $expiryDate,
                ]);

                // 2. Create Batch
                $batch = InventoryBatch::create([
                    'store_id' => $po->store_id,
                    'branch_id' => $po->branch_id,
                    'store_product_id' => $item['store_product_id'],
                    'product_id' => $item['product_id'],
                    'product_variant_id' => $item['product_variant_id'] ?? null,
                    'goods_receipt_id' => $grn->id,
                    'batch_number' => $batchNumber,
                    'quantity_received' => $qtyReceived,
                    'current_quantity' => $qtyReceived,
                    'cost_price' => $unitCost,
                    'mrp' => $item['mrp'] ?? ($unitCost * 1.25),
                    'manufacturing_date' => $mfgDate,
                    'expiry_date' => $expiryDate,
                    'status' => 'active',
                ]);

                // 3. Update StoreProduct physical stock with row lock
                $sp = StoreProduct::where('id', $item['store_product_id'])->lockForUpdate()->firstOrFail();
                $physBefore = (float) $sp->physical_stock;
                $physAfter = round($physBefore + $qtyReceived, 2);
                $resBefore = (float) $sp->reserved_stock;
                $availBefore = round(max(0, $physBefore - $resBefore), 2);
                $availAfter = round(max(0, $physAfter - $resBefore), 2);

                $sp->physical_stock = $physAfter;
                $sp->stock_status = 'in_stock';
                $sp->is_available = true;
                $sp->save();

                // 4. Update PO Item received count
                if (!empty($item['purchase_order_item_id'])) {
                    $poItem = \App\Models\PurchaseOrderItem::find($item['purchase_order_item_id']);
                    if ($poItem) {
                        $poItem->quantity_received = round((float) $poItem->quantity_received + $qtyReceived, 2);
                        $poItem->save();
                    }
                }

                // 5. Immutable ledger entry
                InventoryMovement::create([
                    'store_id' => $po->store_id,
                    'branch_id' => $po->branch_id,
                    'store_product_id' => $sp->id,
                    'batch_id' => $batch->id,
                    'movement_type' => 'purchase_in',
                    'quantity' => $qtyReceived,
                    'direction' => 'in',
                    'physical_stock_before' => $physBefore,
                    'physical_stock_after' => $physAfter,
                    'reserved_stock_before' => $resBefore,
                    'reserved_stock_after' => $resBefore,
                    'available_stock_before' => $availBefore,
                    'available_stock_after' => $availAfter,
                    'unit_cost' => $unitCost,
                    'reference_type' => 'goods_receipt',
                    'reference_id' => $grn->grn_number,
                    'user_id' => $userId,
                    'notes' => "Received GRN #{$grn->grn_number} from PO #{$po->po_number}",
                ]);
            }

            // Update PO Status
            $po->refresh();
            $allReceived = $po->items->every(fn ($i) => (float) $i->quantity_received >= (float) $i->quantity_ordered);
            $po->status = $allReceived ? 'received' : 'partially_received';
            $po->save();

            return $grn;
        });
    }

    /**
     * Transfer stock between supermarket branches.
     */
    public function transferStockBetweenBranches(
        StoreProduct $sourceProduct,
        StoreProduct $destProduct,
        float $quantity,
        int $userId,
        string $reason = 'Inter-branch rebalance'
    ): void {
        if ($quantity <= 0) {
            throw new InvalidArgumentException('Transfer quantity must be positive.');
        }

        DB::transaction(function () use ($sourceProduct, $destProduct, $quantity, $userId, $reason) {
            // Lock source product
            $src = StoreProduct::where('id', $sourceProduct->id)->lockForUpdate()->firstOrFail();
            $srcAvail = round(max(0, (float) $src->physical_stock - (float) $src->reserved_stock), 2);

            if ($srcAvail < $quantity) {
                throw new InvalidArgumentException("Insufficient available stock at source branch. Available: {$srcAvail}, Requested: {$quantity}");
            }

            // Lock destination product
            $dst = StoreProduct::where('id', $destProduct->id)->lockForUpdate()->firstOrFail();

            // 1. Deduct from source
            $srcPhysBefore = (float) $src->physical_stock;
            $srcPhysAfter = round(max(0, $srcPhysBefore - $quantity), 2);
            $srcRes = (float) $src->reserved_stock;
            $srcAvailAfter = round(max(0, $srcPhysAfter - $srcRes), 2);

            $src->physical_stock = $srcPhysAfter;
            if ($srcAvailAfter <= 0) {
                $src->stock_status = 'out_of_stock';
                $src->is_available = false;
            } elseif ($srcAvailAfter <= (float) $src->low_stock_threshold) {
                $src->stock_status = 'low_stock';
            }
            $src->save();

            // 2. Add to destination
            $dstPhysBefore = (float) $dst->physical_stock;
            $dstPhysAfter = round($dstPhysBefore + $quantity, 2);
            $dstRes = (float) $dst->reserved_stock;
            $dstAvailBefore = round(max(0, $dstPhysBefore - $dstRes), 2);
            $dstAvailAfter = round(max(0, $dstPhysAfter - $dstRes), 2);

            $dst->physical_stock = $dstPhysAfter;
            $dst->stock_status = 'in_stock';
            $dst->is_available = true;
            $dst->save();

            $transferRef = 'TRF-' . date('Ym') . '-' . strtoupper(\Illuminate\Support\Str::random(6));

            // 3. Movement out at source
            InventoryMovement::create([
                'store_id' => $src->store_id,
                'branch_id' => $src->branch_id,
                'store_product_id' => $src->id,
                'movement_type' => 'transfer_out',
                'quantity' => $quantity,
                'direction' => 'out',
                'physical_stock_before' => $srcPhysBefore,
                'physical_stock_after' => $srcPhysAfter,
                'reserved_stock_before' => $srcRes,
                'reserved_stock_after' => $srcRes,
                'available_stock_before' => $srcAvail,
                'available_stock_after' => $srcAvailAfter,
                'reference_type' => 'stock_transfer',
                'reference_id' => $transferRef,
                'user_id' => $userId,
                'notes' => "Transferred to branch #{$dst->branch_id}: {$reason}",
            ]);

            // 4. Movement in at destination
            InventoryMovement::create([
                'store_id' => $dst->store_id,
                'branch_id' => $dst->branch_id,
                'store_product_id' => $dst->id,
                'movement_type' => 'transfer_in',
                'quantity' => $quantity,
                'direction' => 'in',
                'physical_stock_before' => $dstPhysBefore,
                'physical_stock_after' => $dstPhysAfter,
                'reserved_stock_before' => $dstRes,
                'reserved_stock_after' => $dstRes,
                'available_stock_before' => $dstAvailBefore,
                'available_stock_after' => $dstAvailAfter,
                'reference_type' => 'stock_transfer',
                'reference_id' => $transferRef,
                'user_id' => $userId,
                'notes' => "Received from branch #{$src->branch_id}: {$reason}",
            ]);
        });
    }
}
