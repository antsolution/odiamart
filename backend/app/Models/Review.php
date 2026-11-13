<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Review extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'product_id',
        'store_id',
        'order_id',
        'rating',
        'title',
        'comment',
        'images',
        'verified_purchase',
        'status',
        'store_reply',
        'replied_at',
        'helpful_count',
    ];

    protected $casts = [
        'rating' => 'integer',
        'images' => 'array',
        'verified_purchase' => 'boolean',
        'helpful_count' => 'integer',
        'replied_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'store_id');
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'order_id');
    }
}
