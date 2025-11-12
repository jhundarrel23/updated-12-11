<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class InventoryBatch extends Model
{
    use HasFactory;

    protected $fillable = [
        'inventory_id',
        'inventory_location_id',
        'batch_number',
        'date_received',
        'expiry_date',
        'source',
        'current_balance',
        'unit_cost',
        'is_expired',
        'created_by',
        'remarks',
    ];

    protected $casts = [
        'date_received' => 'date',
        'expiry_date' => 'date',
        'current_balance' => 'decimal:2',
        'unit_cost' => 'decimal:2',
        'is_expired' => 'boolean',
    ];

    // === RELATIONSHIPS ===
    public function inventory()
    {
        return $this->belongsTo(Inventory::class);
    }

    public function location()
    {
        return $this->belongsTo(InventoryLocation::class, 'inventory_location_id');
    }

    public function inventoryStocks()
    {
        return $this->hasMany(InventoryStock::class, 'inventory_batch_id');
    }

    public function programItemBatches()
    {
        return $this->hasMany(ProgramItemBatch::class, 'inventory_batch_id');
    }

    // ✅ NEW: Track who created the batch
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    // === SCOPES ===
    public function scopeExpired($query)
    {
        return $query->where('is_expired', true);
    }

    public function scopeNotExpired($query)
    {
        return $query->where('is_expired', false);
    }

    public function scopeNearExpiry($query)
    {
        return $query->where(function ($q) {
                $q->whereNull('is_expired')->orWhere('is_expired', false);
            })
            ->whereNotNull('expiry_date')
            ->whereBetween('expiry_date', [now(), now()->addDays(30)]);
    }

    public function scopeAvailable($query)
    {
        return $query->where('current_balance', '>', 0)
                     ->where('is_expired', false);
    }

    // === ACCESSORS ===
    public function getRemainingAttribute()
    {
        return $this->current_balance;
    }

    public function canFulfill(float $quantity): bool
    {
        return !$this->is_expired && $this->current_balance >= $quantity;
    }

    public function getAllocatedQuantityAttribute()
    {
        return $this->programItemBatches()->sum('quantity') ?? 0.0;
    }

    public function getAvailableQuantityAttribute()
    {
        return max(0, $this->current_balance - $this->allocated_quantity);
    }
}
