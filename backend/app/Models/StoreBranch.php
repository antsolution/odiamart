<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class StoreBranch extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'store_branches';

    protected $fillable = [
        'uuid',
        'store_id',
        'name',
        'slug',
        'branch_code',
        'contact_phone',
        'contact_email',
        'address_line1',
        'address_line2',
        'town',
        'district',
        'state',
        'pincode',
        'latitude',
        'longitude',
        'delivery_radius_km',
        'is_active',
        'is_accepting_orders',
        'status',
    ];

    protected $casts = [
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
        'delivery_radius_km' => 'decimal:1',
        'is_active' => 'boolean',
        'is_accepting_orders' => 'boolean',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($branch) {
            if (empty($branch->uuid)) {
                $branch->uuid = (string) Str::uuid();
            }
            if (empty($branch->slug)) {
                $baseSlug = Str::slug($branch->name);
                $slug = $baseSlug;
                $counter = 1;
                while (static::where('slug', $slug)->exists()) {
                    $slug = "{$baseSlug}-{$counter}";
                    $counter++;
                }
                $branch->slug = $slug;
            }
            if (empty($branch->branch_code)) {
                $prefix = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $branch->name), 0, 3));
                $branch->branch_code = $prefix . '-' . strtoupper(Str::random(5));
            }
        });
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'store_id');
    }

    public function hours(): HasMany
    {
        return $this->hasMany(StoreHour::class, 'branch_id');
    }

    public function deliveryZones(): HasMany
    {
        return $this->hasMany(DeliveryZone::class, 'branch_id');
    }

    public function staff(): HasMany
    {
        return $this->hasMany(StoreStaff::class, 'branch_id');
    }

    public function posShifts(): HasMany
    {
        return $this->hasMany(PosShift::class, 'branch_id');
    }

    public function posSales(): HasMany
    {
        return $this->hasMany(PosSale::class, 'branch_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'branch_id');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true)->where('status', 'active');
    }

    public function scopeAcceptingOrders($query)
    {
        return $query->where('is_accepting_orders', true);
    }
}
