<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderSubstitution extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'original_order_item_id',
        'substitute_store_product_id',
        'substitute_product_name',
        'original_price',
        'substitute_price',
        'price_difference',
        'status',
        'proposed_by_user_id',
        'notes',
    ];

    protected $casts = [
        'original_price' => 'decimal:2',
        'substitute_price' => 'decimal:2',
        'price_difference' => 'decimal:2',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function originalItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class, 'original_order_item_id');
    }

    public function substituteStoreProduct(): BelongsTo
    {
        return $this->belongsTo(StoreProduct::class, 'substitute_store_product_id');
    }

    public function proposedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'proposed_by_user_id');
    }
}
