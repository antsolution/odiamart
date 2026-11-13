<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Store extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'stores';

    protected $fillable = [
        'uuid',
        'name',
        'slug',
        'owner_name',
        'contact_phone',
        'contact_email',
        'address',
        'town',
        'district',
        'state',
        'pincode',
        'pan_number',
        'gst_number',
        'fssai_license_number',
        'fssai_expiry_date',
        'bank_account_name',
        'bank_account_number',
        'bank_ifsc',
        'bank_name',
        'bank_branch',
        'logo_url',
        'banner_url',
        'store_images',
        'verification_status',
        'commission_rate',
        'is_active',
        'verified_at',
        'verified_by',
        'rejection_reason',
        'suspended_reason',
        'operating_hours_notes',
    ];

    protected $casts = [
        'store_images' => 'array',
        'commission_rate' => 'decimal:2',
        'is_active' => 'boolean',
        'verified_at' => 'datetime',
        'fssai_expiry_date' => 'date',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($store) {
            if (empty($store->uuid)) {
                $store->uuid = (string) Str::uuid();
            }
            if (empty($store->slug)) {
                $baseSlug = Str::slug($store->name);
                $slug = $baseSlug;
                $counter = 1;
                while (static::where('slug', $slug)->exists()) {
                    $slug = "{$baseSlug}-{$counter}";
                    $counter++;
                }
                $store->slug = $slug;
            }
        });
    }

    // ==========================================
    // RELATIONSHIPS
    // ==========================================

    public function branches(): HasMany
    {
        return $this->hasMany(StoreBranch::class, 'store_id');
    }

    public function hours(): HasMany
    {
        return $this->hasMany(StoreHour::class, 'store_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(StoreDocument::class, 'store_id');
    }

    public function staff(): HasMany
    {
        return $this->hasMany(StoreStaff::class, 'store_id');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'store_staff', 'store_id', 'user_id')
            ->withPivot('branch_id', 'store_role', 'is_primary', 'is_active')
            ->withTimestamps();
    }

    public function storeProducts(): HasMany
    {
        return $this->hasMany(StoreProduct::class, 'store_id');
    }

    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'store_products', 'store_id', 'product_id')
            ->withPivot('product_variant_id', 'selling_price', 'mrp', 'discount_percentage', 'stock_status', 'is_available', 'is_visible')
            ->withTimestamps();
    }

    public function verifiedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function posShifts(): HasMany
    {
        return $this->hasMany(PosShift::class, 'store_id');
    }

    public function posSales(): HasMany
    {
        return $this->hasMany(PosSale::class, 'store_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'store_id');
    }

    // ==========================================
    // SCOPES & HELPERS
    // ==========================================

    public function scopeApproved($query)
    {
        return $query->whereIn('verification_status', ['approved', 'verified']);
    }

    public function scopePending($query)
    {
        return $query->whereIn('verification_status', ['pending', 'pending_verification']);
    }

    public function scopeUnderReview($query)
    {
        return $query->where('verification_status', 'under_review');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function isApproved(): bool
    {
        return in_array($this->verification_status, ['approved', 'verified']);
    }

    public function canReceiveOrders(): bool
    {
        return $this->isApproved() && $this->is_active;
    }
}
