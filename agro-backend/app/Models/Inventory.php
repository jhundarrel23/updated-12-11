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

    public function stocks()
    {
        return $this->hasMany(InventoryStock::class);
    }

    public function batches()
    {
        return $this->hasMany(InventoryBatch::class);
    }
}
