<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'uuid',
        'name',
        'email',
        'phone',
        'password',
        'role',
        'is_active',
        'preferred_language',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($user) {
            if (empty($user->uuid)) {
                $user->uuid = (string) Str::uuid();
            }
        });
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin';
    }

    public function isAdminStaff(): bool
    {
        return in_array($this->role, ['super_admin', 'admin_staff']);
    }

    public function isStoreOwner(): bool
    {
        return $this->role === 'store_owner';
    }

    public function isStoreStaff(): bool
    {
        return in_array($this->role, ['store_owner', 'store_staff', 'pos_cashier']);
    }

    public function isPosCashier(): bool
    {
        return $this->role === 'pos_cashier';
    }

    public function isDeliveryPartner(): bool
    {
        return $this->role === 'delivery_partner';
    }

    public function isCustomer(): bool
    {
        return $this->role === 'customer';
    }

    public function storeUsers(): HasMany
    {
        return $this->hasMany(StoreUser::class);
    }

    public function supermarkets(): BelongsToMany
    {
        return $this->belongsToMany(Supermarket::class, 'store_users')
            ->withPivot('branch_id', 'store_role', 'is_primary')
            ->withTimestamps();
    }
}
