<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LoyaltyAccount extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'points_balance',
        'lifetime_points_earned',
        'tier',
        'is_active',
    ];

    protected $casts = [
        'points_balance' => 'integer',
        'lifetime_points_earned' => 'integer',
        'is_active' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(LoyaltyTransaction::class, 'loyalty_account_id')->orderBy('created_at', 'desc');
    }

    public function recalculateTier(): void
    {
        $earned = $this->lifetime_points_earned;
        if ($earned >= 5000) {
            $this->tier = 'platinum';
        } elseif ($earned >= 2000) {
            $this->tier = 'gold';
        } elseif ($earned >= 500) {
            $this->tier = 'silver';
        } else {
            $this->tier = 'bronze';
        }
    }
}
