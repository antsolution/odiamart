<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Hash;

class OtpVerification extends Model
{
    use HasFactory;

    protected $fillable = [
        'phone',
        'otp_hash',
        'purpose',
        'attempts',
        'max_attempts',
        'is_verified',
        'verified_at',
        'expires_at',
        'ip_address',
    ];

    protected $casts = [
        'is_verified' => 'boolean',
        'verified_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    public function isExpired(): bool
    {
        return now()->isAfter($this->expires_at);
    }

    public function hasExceededAttempts(): bool
    {
        return $this->attempts >= $this->max_attempts;
    }

    public function verify(string $plainOtp): bool
    {
        if ($this->is_verified || $this->isExpired() || $this->hasExceededAttempts()) {
            return false;
        }

        $this->increment('attempts');

        if (Hash::check($plainOtp, $this->otp_hash)) {
            $this->update([
                'is_verified' => true,
                'verified_at' => now(),
            ]);
            return true;
        }

        return false;
    }
}
