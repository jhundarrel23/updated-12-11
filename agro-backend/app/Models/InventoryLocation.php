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

    /**
     * Alias used by some controllers
     */
    public function inventoryBatches()
    {
        return $this->batches();
    }

    /**
     * Computed: total quantity across batches
     */
    public function getTotalQuantityAttribute()
    {
        return (float) $this->batches()->sum('current_balance');
    }

    /**
     * Computed: total value across batches
     */
    public function getTotalValueAttribute()
    {
        return (float) $this->batches()->get()->sum(function ($batch) {
            return (float) $batch->current_balance * (float) $batch->unit_cost;
        });
    }
}
