<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Inventory extends Model
{
    protected $fillable = [
        'item_name',
        'item_code',
        'unit_of_measure',
        'item_type',
        'category',
        'is_trackable_stock',
        'total_value',
        'description'
    ];

    protected $casts = [
        'is_trackable_stock' => 'boolean',
        'total_value' => 'decimal:2',
    ];

    public function stocks()
    {
        return $this->hasMany(InventoryStock::class);
    }

    public function batches()
    {
        return $this->hasMany(InventoryBatch::class);
    }

    // === SCOPES ===
    public function scopeTrackable($query)
    {
        return $query->where('is_trackable_stock', true);
    }

    public function scopeNonTrackable($query)
    {
        return $query->where('is_trackable_stock', false);
    }

    // === ACCESSORS ===
    public function getTotalQuantityAttribute(): float
    {
        return (float) $this->batches()->sum('current_balance');
    }

    public function getTotalStockValueAttribute(): float
    {
        return (float) $this->batches()->get()->sum(fn($batch) =>
            $batch->current_balance * $batch->unit_cost
        );
    }

    public function getAllocatedQuantityAttribute(): float
    {
        return (float) $this->batches()
            ->with('programItemBatches')
            ->get()
            ->sum(fn($batch) => $batch->allocated_quantity);
    }

    public function getAvailableQuantityAttribute(): float
    {
        return max(0, $this->total_quantity - $this->allocated_quantity);
    }

    public function getDisplayUnitAttribute(): string
    {
        return $this->unit_of_measure ?? '';
    }

    public function getUnitAttribute(): string
    {
        return $this->unit_of_measure ?? '';
    }

    public function getFullNameAttribute(): string
    {
        return trim("{$this->item_name} ({$this->item_code})");
    }

    public function hasAvailableStock(float $quantity): bool
    {
        return $this->available_quantity >= $quantity;
    }
}