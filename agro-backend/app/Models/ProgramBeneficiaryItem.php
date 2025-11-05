<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ProgramBeneficiaryItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'program_beneficiary_id',
        'item_name',
        'inventory_id',
        'inventory_batch_id',
        'assistance_type',
        'quantity',
        'unit',
        'coordinator_notes',
        'unit_value',
        'total_value',
        'status',
        'attempt_count',
        'last_attempt_at',
        'rescheduled_at',
        'distributed_at',
        'distributed_by',
        'photo_proof',
        'signature',
        'remarks',
        'unclaimed_at',
        'unclaimed_reason',
        'cancelled_at',
        'cancelled_by',
        'cancellation_reason',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'unit_value' => 'decimal:2',
        'total_value' => 'decimal:2',
        'attempt_count' => 'integer',
        'last_attempt_at' => 'datetime',
        'rescheduled_at' => 'datetime',
        'distributed_at' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function programBeneficiary()
    {
        return $this->belongsTo(ProgramBeneficiary::class, 'program_beneficiary_id');
    }

 
    public function inventory()
    {
        return $this->belongsTo(Inventory::class, 'inventory_id');
    }

    /**
     * Get the inventory batch for this item
     */
    public function inventoryBatch()
    {
        return $this->belongsTo(InventoryBatch::class, 'inventory_batch_id');
    }


    public function distributedBy()
    {
        return $this->belongsTo(\App\Models\User::class, 'distributed_by');
    }


    public function cancelledBy()
    {
        return $this->belongsTo(\App\Models\User::class, 'cancelled_by');
    }
    /**
     * Relationship: multiple batch allocations for this program item
     */
    public function batches()
    {
        return $this->hasMany(ProgramItemBatch::class, 'program_beneficiary_item_id');
    }

    /**
     * Check if distribution photo exists
     */
    public function hasDistributionPhoto()
    {
        return !empty($this->distribution_photo_path);
    }

    /**
     * Get the full URL for the distribution photo
     */
    public function getDistributionPhotoUrlAttribute()
    {
        if (!$this->distribution_photo_path) {
            return null;
        }
        
        return asset('storage/' . $this->distribution_photo_path);
    }

    /**
     * Scope: Get items with distribution photos
     */
    public function scopeWithPhotos($query)
    {
        return $query->whereNotNull('distribution_photo_path');
    }

    /**
     * Scope: Get items without distribution photos
     */
    public function scopeWithoutPhotos($query)
    {
        return $query->whereNull('distribution_photo_path');
    }
}
