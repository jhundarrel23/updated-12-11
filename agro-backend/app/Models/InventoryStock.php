<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class InventoryStock extends Model
{
    use HasFactory;

    protected $fillable = [
        'inventory_id',
        'inventory_batch_id',
        'program_item_batch_id',
        'quantity',
        'movement_type',
        'transaction_type',
        'unit_cost',
        'total_value',
        'running_balance',
        'reference_number',
        'source',
        'destination',
        'transaction_date',
        'expiry_date',
        'remarks',
        'photo_url',  
        'note',
        'status',
        'movement_status',
        'current_location',
        'is_verified',
        'transacted_by',
        'recorded_by',
        'approved_by',
        'approved_at',
        'cancelled_at',
        'cancellation_reason',
        'occurred_at',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'unit_cost' => 'decimal:2',
        'total_value' => 'decimal:2',
        'running_balance' => 'decimal:2',
        'transaction_date' => 'date',
        'expiry_date' => 'date',
        'occurred_at' => 'datetime',
        'is_verified' => 'boolean',
        'approved_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    // Relationships
    public function inventory()
    {
        return $this->belongsTo(Inventory::class);
    }

    public function batch()
    {
        return $this->belongsTo(InventoryBatch::class, 'inventory_batch_id');
    }

    // FIXED: Use consistent name `programItemBatch`
    public function programItemBatch()
    {
        return $this->belongsTo(ProgramItemBatch::class, 'program_item_batch_id');
    }

    public function location()
    {
        return $this->hasOneThrough(
            InventoryLocation::class,
            InventoryBatch::class,
            'id',
            'id',
            'inventory_batch_id',
            'inventory_location_id'
        );
    }

    public function attachments()
    {
        return $this->hasMany(InventoryAttachment::class, 'inventory_stock_id');
    }

    public function transactor()
    {
        return $this->belongsTo(User::class, 'transacted_by');
    }

    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    // === SCOPES ===
    public function scopeDistribution($query)
    {
        return $query->where('transaction_type', 'distribution');
    }

    public function scopeStockIn($query)
    {
        return $query->where('movement_type', 'stock_in');
    }

    public function scopeStockOut($query)
    {
        return $query->where('movement_type', 'stock_out');
    }

    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }

    // === ACCESSORS ===
    public function getFormattedTotalValueAttribute(): string
    {
        return number_format($this->total_value, 2);
    }

    public function getFormattedUnitCostAttribute(): string
    {
        return number_format($this->unit_cost, 2);
    }

    public function getMovementDirectionAttribute(): string
    {
        return $this->movement_type === 'stock_in' ? 'in' : 'out';
    }

    public function getIsDistributionAttribute(): bool
    {
        return $this->transaction_type === 'distribution';
    }

    public function getTimelineStatusAttribute(): string
    {
        return ucfirst($this->movement_status ?? 'Pending');
    }

    public function getDisplayLocationAttribute(): string
    {
        return $this->current_location ?? optional($this->batch->location)->name ?? 'Unknown';
    }
}