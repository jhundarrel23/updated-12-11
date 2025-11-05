<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Service Catalog Model
 * 
 * Defines available services (Vaccination, Deworming, etc.)
 * 
 * @property int $id
 * @property string $name e.g., "Vaccination", "Deworming"
 * @property int $sector_id
 * @property string|null $unit e.g., "head", "hectare", "session"
 * @property string|null $description
 * @property bool $is_active
 */
class ServiceCatalog extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'sector_id',
        'unit',
        'description',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    // Relationships
    public function sector(): BelongsTo
    {
        return $this->belongsTo(Sector::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(ServiceEvent::class, 'service_catalog_id');
    }

    // Scopes
    
    /**
     * Scope: Get only active services
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope: Get services by sector
     */
    public function scopeBySector($query, int $sectorId)
    {
        return $query->where('sector_id', $sectorId);
    }
}