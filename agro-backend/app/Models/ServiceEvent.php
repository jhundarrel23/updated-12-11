<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

/**
 * Service Event Model
 * 
 * Represents a scheduled service delivery event
 * 
 * @property int $id
 * @property int $service_catalog_id
 * @property int $coordinator_id
 * @property string $barangay
 * @property string $service_date
 * @property string|null $remarks
 * @property string $status pending|scheduled|completed|cancelled
 */
class ServiceEvent extends Model
{
    use HasFactory;

    protected $fillable = [
        'service_catalog_id',
        'coordinator_id',
        'barangay',
        'service_date',
        'remarks',
        'status',
    ];

    protected $casts = [
        'service_date' => 'date',
    ];

    // Relationships
    public function catalog(): BelongsTo
    {
        return $this->belongsTo(ServiceCatalog::class, 'service_catalog_id');
    }

    public function coordinator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'coordinator_id');
    }

    public function beneficiaries(): HasMany
    {
        return $this->hasMany(ServiceBeneficiary::class, 'service_event_id');
    }

    /**
     * Walk-in participants (service aggregates)
     * These are non-registered participants who receive basic services
     */
    public function serviceAggregates(): HasMany
    {
        return $this->hasMany(ServiceAggregate::class, 'service_event_id');
    }

    /**
     * Many-to-Many relationship with InventoryStock through pivot table
     * Uses ServiceEventStock as the pivot model
     */
    public function stocks(): BelongsToMany
    {
        return $this->belongsToMany(
            InventoryStock::class,      // Related model
            'service_event_stocks',     // Pivot table name
            'service_event_id',         // Foreign key on pivot table for THIS model
            'inventory_stock_id'        // Foreign key on pivot table for RELATED model
        )
        ->using(ServiceEventStock::class)  // Use custom pivot model
        ->withPivot('quantity_used', 'remarks')
        ->withTimestamps();
    }

    public function documents(): MorphMany
    {
        return $this->morphMany(Document::class, 'related');
    }

    // Scopes
    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopeByBarangay($query, string $barangay)
    {
        return $query->where('barangay', $barangay);
    }

    public function scopeDateRange($query, $startDate, $endDate)
    {
        return $query->whereBetween('service_date', [$startDate, $endDate]);
    }

   
    public function scopeWithWalkIns($query)
    {
        return $query->with('serviceAggregates');
    }

    public function scopeWithAllParticipants($query)
    {
        return $query->with(['beneficiaries', 'serviceAggregates']);
    }
}