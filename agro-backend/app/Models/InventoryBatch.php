<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class InventoryBatch extends Model
{
    use HasFactory;

    /**
     * Cache for computed locked quantity so we don't run duplicate queries
     * within the same request lifecycle.
     */
    protected ?float $lockedQuantityCache = null;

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
        'created_by',
    ];

    protected $casts = [
        'date_received' => 'date',
        'expiry_date' => 'date',
        'current_balance' => 'decimal:2',
        'unit_cost' => 'decimal:2',
        'is_expired' => 'boolean',
    ];

    protected $appends = [
        'locked_quantity',
        'available_quantity',
        'is_locked',
        'is_near_expiry',
    ];

    // ── Relationships ────────────────────────────────────────────

    public function inventory()
    {
        return $this->belongsTo(Inventory::class);
    }

    public function location()
    {
        return $this->belongsTo(InventoryLocation::class, 'inventory_location_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function inventoryStocks()
    {
        return $this->hasMany(InventoryStock::class, 'inventory_batch_id');
    }

    public function programItemBatches()
    {
        return $this->hasMany(ProgramItemBatch::class, 'inventory_batch_id');
    }

    // ── Scopes ───────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('current_balance', '>', 0);
    }

    public function scopeExpired($query)
    {
        return $query->where(function ($q) {
            $q->where('is_expired', true)
              ->orWhere(function ($inner) {
                  $inner->whereNotNull('expiry_date')
                        ->whereDate('expiry_date', '<', now());
              });
        });
    }

    public function scopeNotExpired($query)
    {
        return $query->where(function ($q) {
            $q->where('is_expired', false)
              ->orWhereNull('expiry_date')
              ->orWhereDate('expiry_date', '>=', now());
        });
    }

    public function scopeNearExpiry($query, int $days = 30)
    {
        $start = Carbon::now();
        $end = Carbon::now()->addDays($days);

        return $query->whereNotNull('expiry_date')
            ->whereBetween('expiry_date', [$start, $end])
            ->where('is_expired', false);
    }

    // ── Accessors ────────────────────────────────────────────────

    public function getLockedQuantityAttribute(): float
    {
        if ($this->lockedQuantityCache !== null) {
            return $this->lockedQuantityCache;
        }

        $locked = DB::table('program_item_batches as pib')
            ->join('program_beneficiary_items as items', 'pib.program_beneficiary_item_id', '=', 'items.id')
            ->where('pib.inventory_batch_id', $this->id)
            ->whereNull('pib.deleted_at')
            ->whereIn('items.status', ['cancelled', 'damaged'])
            ->whereExists(function ($query) {
                $query->select(DB::raw(1))
                    ->from('inventory_stocks as stock')
                    ->whereColumn('stock.program_item_batch_id', 'pib.id')
                    ->where('stock.movement_status', 'returning_to_stock_room')
                    ->where('stock.status', 'pending');
            })
            ->sum('pib.quantity');

        return $this->lockedQuantityCache = (float) $locked;
    }

    public function getAvailableQuantityAttribute(): float
    {
        $balance = (float) ($this->current_balance ?? 0);
        return max(0, $balance - $this->locked_quantity);
    }

    public function getIsLockedAttribute(): bool
    {
        return $this->locked_quantity > 0;
    }

    public function getIsNearExpiryAttribute(): bool
    {
        if (!$this->expiry_date) {
            return false;
        }

        $expiry = $this->expiry_date instanceof Carbon
            ? $this->expiry_date
            : Carbon::parse($this->expiry_date);

        if ($expiry->isPast()) {
            return true;
        }

        return $expiry->diffInDays(Carbon::now()) <= 30;
    }
}

