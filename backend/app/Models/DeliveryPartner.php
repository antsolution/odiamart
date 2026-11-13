<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class DeliveryPartner extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'rider_code',
        'phone',
        'vehicle_type',
        'vehicle_number',
        'driving_licence_number',
        'pan_number',
        'bank_account_name',
        'bank_account_number',
        'bank_ifsc',
        'verification_status',
        'rejection_reason',
        'is_online',
        'active_status',
        'current_latitude',
        'current_longitude',
        'last_location_updated_at',
        'max_concurrent_orders',
        'active_assignments_count',
        'total_deliveries_completed',
        'rating',
        'total_earnings',
    ];

    protected $casts = [
        'is_online' => 'boolean',
        'current_latitude' => 'float',
        'current_longitude' => 'float',
        'last_location_updated_at' => 'datetime',
        'rating' => 'float',
        'total_earnings' => 'float',
        'max_concurrent_orders' => 'integer',
        'active_assignments_count' => 'integer',
        'total_deliveries_completed' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(RiderDocument::class);
    }

    public function availabilityLogs(): HasMany
    {
        return $this->hasMany(RiderAvailability::class);
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(DeliveryAssignment::class);
    }

    public function activeAssignment(): HasOne
    {
        return $this->hasOne(DeliveryAssignment::class)
            ->whereIn('status', ['offered', 'accepted'])
            ->latestOfMany();
    }

    public function trackingLogs(): HasMany
    {
        return $this->hasMany(DeliveryTracking::class);
    }

    public function proofs(): HasMany
    {
        return $this->hasMany(DeliveryProof::class);
    }

    /**
     * Check if the delivery partner is currently eligible to receive a new order assignment.
     */
    public function isAvailableForDispatch(): bool
    {
        return $this->is_online
            && $this->verification_status === 'verified'
            && $this->active_status === 'active'
            && $this->active_assignments_count < $this->max_concurrent_orders;
    }
}
