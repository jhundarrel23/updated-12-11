<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes; // ✅ ADD THIS

class ProgramItemBatch extends Model
{
    use HasFactory, SoftDeletes; // ✅ ADD SoftDeletes HERE

    protected $fillable = [
        'program_beneficiary_item_id',
        'inventory_batch_id',
        'quantity',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
    ];

    public function programBeneficiaryItem()
    {
        return $this->belongsTo(ProgramBeneficiaryItem::class, 'program_beneficiary_item_id');
    }

    public function inventoryBatch()
    {
        return $this->belongsTo(InventoryBatch::class, 'inventory_batch_id');
    }

    // Optional alias
    public function batch()
    {
        return $this->inventoryBatch();
    }

    public function inventoryStocks()
    {
        return $this->hasMany(InventoryStock::class, 'program_item_batch_id');
    }

    // === ACCESSORS ===
    public function getTotalCostAttribute(): float
    {
        return $this->quantity * ($this->inventoryBatch->unit_cost ?? 0);
    }

    public function getBatchNumberAttribute(): ?string
    {
        return $this->inventoryBatch?->batch_number;
    }

    public function getLocationNameAttribute(): ?string
    {
        return $this->inventoryBatch?->location?->name;
    }

    public function getIsExpiredAttribute(): bool
    {
        return $this->inventoryBatch?->is_expired ?? false;
    }
}