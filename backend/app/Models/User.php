<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Collection;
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

    // ==========================================
    // RBAC & PERMISSION METHODS
    // ==========================================

    public function userRoles(): HasMany
    {
        return $this->hasMany(UserRole::class);
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_roles')
            ->withPivot(['supermarket_id', 'branch_id'])
            ->withTimestamps();
    }

    public function hasRole(string|array $roles, ?int $supermarketId = null): bool
    {
        if ($this->role === 'super_admin') {
            return true;
        }

        $roles = is_array($roles) ? $roles : [$roles];

        // Check primary role
        if (in_array($this->role, $roles)) {
            return true;
        }

        // Check assigned roles in user_roles pivot
        return $this->userRoles()
            ->whereHas('role', fn ($q) => $q->whereIn('name', $roles))
            ->when($supermarketId !== null, fn ($q) => $q->where('supermarket_id', $supermarketId))
            ->exists();
    }

    public function hasPermission(string|array $permissions, ?int $supermarketId = null): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        $permissions = is_array($permissions) ? $permissions : [$permissions];

        return $this->userRoles()
            ->when($supermarketId !== null, fn ($q) => $q->where(function ($sub) use ($supermarketId) {
                $sub->where('supermarket_id', $supermarketId)->orWhereNull('supermarket_id');
            }))
            ->whereHas('role.permissions', fn ($q) => $q->whereIn('name', $permissions))
            ->exists();
    }

    public function getAllPermissions(): array
    {
        if ($this->isSuperAdmin()) {
            return Permission::pluck('name')->toArray();
        }

        return Permission::whereHas('roles.users', fn ($q) => $q->where('users.id', $this->id))
            ->pluck('name')
            ->unique()
            ->values()
            ->toArray();
    }

    public function assignRole(string|Role $role, ?int $supermarketId = null, ?int $branchId = null): UserRole
    {
        $roleId = $role instanceof Role ? $role->id : Role::where('name', $role)->firstOrFail()->id;

        return UserRole::firstOrCreate([
            'user_id' => $this->id,
            'role_id' => $roleId,
            'supermarket_id' => $supermarketId,
            'branch_id' => $branchId,
        ]);
    }

    // Role helper queries
    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin' || $this->hasRole('super_admin');
    }

    public function isOperationsAdmin(): bool
    {
        return $this->hasRole(['super_admin', 'operations_admin']);
    }

    public function isFinanceAdmin(): bool
    {
        return $this->hasRole(['super_admin', 'finance_admin']);
    }

    public function isSupportAgent(): bool
    {
        return $this->hasRole(['super_admin', 'support_agent']);
    }

    public function isPlatformStaff(): bool
    {
        return in_array($this->role, ['super_admin', 'operations_admin', 'finance_admin', 'support_agent']) ||
            $this->hasRole(['super_admin', 'operations_admin', 'finance_admin', 'support_agent']);
    }

    public function isAdminStaff(): bool
    {
        return $this->isPlatformStaff();
    }

    public function isStoreOwner(?int $supermarketId = null): bool
    {
        return $this->hasRole('store_owner', $supermarketId);
    }

    public function isStoreStaff(?int $supermarketId = null): bool
    {
        $storeRoles = ['store_owner', 'store_manager', 'cashier', 'inventory_manager', 'order_picker', 'delivery_manager', 'pos_cashier'];
        return in_array($this->role, $storeRoles) || $this->hasRole($storeRoles, $supermarketId);
    }

    public function isCashier(?int $supermarketId = null): bool
    {
        return $this->hasRole(['cashier', 'pos_cashier'], $supermarketId);
    }

    public function isDeliveryPartner(): bool
    {
        return $this->role === 'delivery_partner' || $this->hasRole('delivery_partner');
    }

    public function isCustomer(): bool
    {
        return $this->role === 'customer' || $this->hasRole('customer');
    }

    // ==========================================
    // RELATIONSHIPS
    // ==========================================

    public function addresses(): HasMany
    {
        return $this->hasMany(UserAddress::class);
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(UserSession::class);
    }

    public function storeUsers(): HasMany
    {
        return $this->hasMany(StoreUser::class);
    }

    public function storeStaff(): HasMany
    {
        return $this->hasMany(StoreStaff::class, 'user_id');
    }

    public function supermarkets(): BelongsToMany
    {
        return $this->belongsToMany(Supermarket::class, 'store_users')
            ->withPivot('branch_id', 'store_role', 'is_primary')
            ->withTimestamps();
    }

    public function stores(): BelongsToMany
    {
        return $this->belongsToMany(Store::class, 'store_staff', 'user_id', 'store_id')
            ->withPivot('branch_id', 'store_role', 'is_primary', 'is_active')
            ->withTimestamps();
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'customer_id');
    }

    public function favourites(): HasMany
    {
        return $this->hasMany(CustomerFavourite::class, 'user_id');
    }

    public function supportTickets(): HasMany
    {
        return $this->hasMany(CustomerSupportTicket::class, 'user_id');
    }

    public function deliveryPartner(): HasOne
    {
        return $this->hasOne(DeliveryPartner::class);
    }

    public function appNotifications(): HasMany
    {
        return $this->hasMany(Notification::class, 'user_id')->orderBy('created_at', 'desc');
    }

    public function loyaltyAccount(): HasOne
    {
        return $this->hasOne(LoyaltyAccount::class, 'user_id');
    }

    public function supportDeskTickets(): HasMany
    {
        return $this->hasMany(SupportTicket::class, 'user_id');
    }

    public function assignedTickets(): HasMany
    {
        return $this->hasMany(SupportTicket::class, 'assigned_to');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'user_id');
    }
}
