<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PaymentWebhook extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'provider',
        'event_type',
        'payload',
        'signature',
        'is_valid_signature',
        'processed',
        'processed_at',
        'error_message',
        'idempotency_key',
        'created_at',
    ];

    protected $casts = [
        'payload' => 'array',
        'is_valid_signature' => 'boolean',
        'processed' => 'boolean',
        'processed_at' => 'datetime',
        'created_at' => 'datetime',
    ];
}
