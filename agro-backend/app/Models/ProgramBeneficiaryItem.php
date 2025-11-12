<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ProgramBeneficiaryItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'program_beneficiary_id',
        'inventory_id',
        'item_name',
        'assistance_type',
        'quantity',
        'unit',
        'unit_value',
        'total_value',
        'status',
        'attempt_count',
        'last_attempt_at',
        'rescheduled_at',
        'distributed_at',
        'distributed_by',
        'remarks',
        'photo_proof',
        'signature',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'unit_value' => 'decimal:2',
        'total_value' => 'decimal:2',
        'attempt_count' => 'integer',
        'last_attempt_at' => 'datetime',
        'rescheduled_at' => 'datetime',
        'distributed_at' => 'datetime',
    ];

    protected $attributes = [
        'status' => 'pending',
        'attempt_count' => 0,
    ];

    // === RELATIONSHIPS ===

    public function programBeneficiary()
    {
        return $this->belongsTo(ProgramBeneficiary::class, 'program_beneficiary_id');
    }

    public function inventory()
    {
        return $this->belongsTo(Inventory::class, 'inventory_id');
    }

    public function distributor()
    {
        return $this->belongsTo(User::class, 'distributed_by');
    }

    public function itemBatches()
    {
        return $this->hasMany(ProgramItemBatch::class, 'program_beneficiary_item_id');
    }

    // === SCOPES ===

    public function scopeDistributed($query)
    {
        return $query->where('status', 'distributed');
    }

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeUnclaimed($query)
    {
        return $query->where('status', 'unclaimed');
    }

    public function scopeOutForDelivery($query)
    {
        return $query->where('status', 'out_for_delivery');
    }

    public function scopeFailed($query)
    {
        return $query->where('status', 'failed');
    }

    public function scopeFullyAllocated($query)
    {
        return $query->whereRaw('(SELECT COALESCE(SUM(quantity), 0) FROM program_item_batches WHERE program_beneficiary_item_id = program_beneficiary_items.id) >= quantity');
    }

    public function scopeNotFullyAllocated($query)
    {
        return $query->whereRaw('(SELECT COALESCE(SUM(quantity), 0) FROM program_item_batches WHERE program_beneficiary_item_id = program_beneficiary_items.id) < quantity');
    }

    // === ACCESSORS ===

    /**
     * Get total allocated quantity from batches
     */
    public function getAllocatedQuantityAttribute(): float
    {
        return (float) $this->itemBatches()->sum('quantity');
    }

    /**
     * Check if item is fully allocated
     */
    public function getIsFullyAllocatedAttribute(): bool
    {
        return $this->allocated_quantity >= $this->quantity;
    }

    /**
     * Get remaining quantity to allocate
     */
    public function getRemainingQuantityAttribute(): float
    {
        return max(0, $this->quantity - $this->allocated_quantity);
    }

    /**
     * Get display unit (fallback to inventory unit)
     */
    public function getDisplayUnitAttribute(): string
    {
        return $this->unit ?? $this->inventory?->unit_of_measure ?? '';
    }

    /**
     * Get display item name (fallback to inventory name)
     */
    public function getDisplayItemNameAttribute(): string
    {
        return $this->item_name ?? $this->inventory?->item_name ?? 'Unknown Item';
    }

    /**
     * Check if item is distributed
     */
    public function getIsDistributedAttribute(): bool
    {
        return $this->status === 'distributed';
    }

    /**
     * Check if item is pending
     */
    public function getIsPendingAttribute(): bool
    {
        return $this->status === 'pending';
    }

    /**
     * Get batch numbers associated with this item
     */
    public function getBatchNumbersAttribute(): array
    {
        return $this->itemBatches()
            ->with('inventoryBatch')
            ->get()
            ->pluck('inventoryBatch.batch_number')
            ->filter()
            ->values()
            ->toArray();
    }

    /**
     * Get formatted distributed date
     */
    public function getDistributedDateAttribute(): ?string
    {
        return $this->distributed_at?->format('M d, Y h:i A');
    }

    /**
     * Get distributor name
     */
    public function getDistributorNameAttribute(): ?string
    {
        return $this->distributor?->full_name ?? null;
    }

    // === MUTATORS ===

    /**
     * Automatically calculate total value when quantity or unit_value changes
     */
    protected static function booted()
    {
        static::saving(function ($item) {
            if ($item->isDirty(['quantity', 'unit_value'])) {
                $item->total_value = $item->quantity * $item->unit_value;
            }
        });
    }
}