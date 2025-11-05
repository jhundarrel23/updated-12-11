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
        'remarks',
    ];

    protected $casts = [
        'date_received' => 'date',
        'expiry_date' => 'date',
        'current_balance' => 'decimal:2',
        'unit_cost' => 'decimal:2',
        'is_expired' => 'boolean',
    ];

    public function inventory()
    {
        return $this->belongsTo(Inventory::class);
    }

    public function location()
    {
        return $this->belongsTo(InventoryLocation::class, 'inventory_location_id');
    }

    /**
     * Relationship: inventory stocks linked to this batch
     */
    public function inventoryStocks()
    {
        return $this->hasMany(InventoryStock::class, 'inventory_batch_id');
    }

    /**
     * Relationship: program beneficiary items sourced from this batch
     */
    public function programBeneficiaryItems()
    {
        return $this->hasMany(ProgramBeneficiaryItem::class, 'inventory_batch_id');
    }

    /**
 * Relationship: program item batch allocations linked to this inventory batch
 */
public function programItemBatches()
{
    return $this->hasMany(ProgramItemBatch::class, 'inventory_batch_id');
}


    /**
     * Scope: only expired batches
     */
    public function scopeExpired($query)
    {
        return $query->where('is_expired', true);
    }

    /**
     * Scope: only non-expired batches
     */
    public function scopeNotExpired($query)
    {
        return $query->where('is_expired', false);
    }

    /**
     * Scope: batches expiring within the next 30 days
     */
    public function scopeNearExpiry($query)
    {
        return $query->where(function ($q) {
                $q->whereNull('is_expired')->orWhere('is_expired', false);
            })
            ->whereNotNull('expiry_date')
            ->whereBetween('expiry_date', [now(), now()->addDays(30)]);
    }
}
