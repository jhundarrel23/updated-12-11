<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ProgramItemBatch extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * (Optional — only include if you want to explicitly define it)
     */
    protected $table = 'program_item_batches';

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'program_beneficiary_item_id',
        'inventory_batch_id',
        'quantity',
    ];

    /**
     * Relationships
     */

    // 🔗 Belongs to a Program Beneficiary Item
    public function programItem()
    {
        return $this->belongsTo(ProgramBeneficiaryItem::class, 'program_beneficiary_item_id');
    }

    // 🔗 Belongs to an Inventory Batch
    public function inventoryBatch()
    {
        return $this->belongsTo(InventoryBatch::class, 'inventory_batch_id');
    }
}
