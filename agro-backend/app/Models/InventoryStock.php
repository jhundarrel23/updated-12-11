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
        'status',
        'is_verified',
        'transacted_by',
        'approved_by',
        'approved_at',
        'cancelled_at',
        'cancellation_reason',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'unit_cost' => 'decimal:2',
        'total_value' => 'decimal:2',
        'running_balance' => 'decimal:2',
        'transaction_date' => 'date',
        'expiry_date' => 'date',
        'is_verified' => 'boolean',
        'approved_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    public function inventory()
    {
        return $this->belongsTo(Inventory::class);
    }

    public function batch()
    {
        return $this->belongsTo(InventoryBatch::class, 'inventory_batch_id');
    }

    public function attachments()
    {
        return $this->hasMany(InventoryAttachment::class, 'inventory_stock_id');
    }
}
