<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class InventoryLocation extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'address',
        'location_type',
        'remarks',
    ];

    public function batches()
    {
        return $this->hasMany(InventoryBatch::class, 'inventory_location_id');
    }

    public function inventoryBatches()
    {
        return $this->batches();
    }

    // === SCOPES ===

    /**
     * Scope: Only warehouses
     */
    public function scopeWarehouse($query)
    {
        return $query->where('location_type', 'warehouse');
    }

    /**
     * Scope: Only stock rooms
     */
    public function scopeStockRoom($query)
    {
        return $query->where('location_type', 'stock_room');
    }

    // === ACCESSORS ===

    /**
     * Total quantity across batches (current_balance)
     */
    public function getTotalQuantityAttribute(): float
    {
        return (float) $this->batches()->sum('current_balance');
    }

    /**
     * Total value across batches (current_balance * unit_cost)
     * Uses aggregation to avoid N+1
     */
    public function getTotalValueAttribute(): float
    {
        return (float) $this->batches()
            ->selectRaw('COALESCE(SUM(current_balance * unit_cost), 0)')
            ->value('COALESCE(SUM(current_balance * unit_cost), 0)');
    }

    /**
     * Total quantity allocated to beneficiaries
     */
    public function getAllocatedQuantityAttribute(): float
    {
        return (float) $this->batches()
            ->withSum('programItemBatches', 'quantity')
            ->get()
            ->sum('program_item_batches_sum_quantity');
    }

    /**
     * Available quantity for distribution
     */
    public function getAvailableQuantityAttribute(): float
    {
        return max(0, $this->total_quantity - $this->allocated_quantity);
    }

    /**
     * Available value (approximate)
     */
    public function getAvailableValueAttribute(): float
    {
        return (float) $this->batches()
            ->get()
            ->sum(fn($batch) => $batch->available_quantity * $batch->unit_cost);
    }

    /**
     * Count of active batches
     */
    public function getActiveBatchesCountAttribute(): int
    {
        return $this->batches()->where('current_balance', '>', 0)->count();
    }
}