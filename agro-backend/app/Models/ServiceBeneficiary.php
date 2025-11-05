<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

/**
 * Service Beneficiary Model
 * 
 * Links beneficiaries to service events with species and quantity details
 * 
 * @property int $id
 * @property int $service_event_id
 * @property int $beneficiary_id References rsbsa_enrollments.id
 * @property string|null $species e.g., "Bovine (cattle)", "Bubaline (carabao/water buffalo)"
 * @property string|null $breed e.g., "Holstein", "Brahman", "Murrah"
 * @property float $quantity Number of heads/hectares/sessions
 * @property string|null $remarks
 * @property string $status provided|cancelled
 */
class ServiceBeneficiary extends Model
{
    use HasFactory;

    protected $fillable = [
        'service_event_id',
        'beneficiary_id',
        'species',
        'breed',
        'quantity',
        'remarks',
        'status',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
    ];

    // Relationships
    public function serviceEvent(): BelongsTo
    {
        return $this->belongsTo(ServiceEvent::class, 'service_event_id');
    }

    /**
     * ✅ FIXED: beneficiary_id references rsbsa_enrollments.id
     * Get the enrollment record for this service beneficiary
     */
    public function enrollment(): BelongsTo
    {
        return $this->belongsTo(RsbsaEnrollment::class, 'beneficiary_id');
    }

    /**
     * ✅ NEW: Accessor to get beneficiary details through enrollment
     * This maintains backward compatibility with code expecting ->beneficiary
     * Only use this when enrollment is already loaded to avoid N+1 queries
     */
    public function getBeneficiaryAttribute()
    {
        // Only return if enrollment is already loaded to avoid N+1
        if ($this->relationLoaded('enrollment')) {
            return $this->enrollment?->beneficiaryDetail;
        }
        return null;
    }

    public function documents(): MorphMany
    {
        return $this->morphMany(Document::class, 'related');
    }

    /**
     * Standardize species and breed names on save
     */
    protected static function boot()
    {
        parent::boot();
        
        static::saving(function ($model) {
            if ($model->species) {
                $model->species = ucfirst(strtolower(trim($model->species)));
            }
            if ($model->breed) {
                $model->breed = ucfirst(strtolower(trim($model->breed)));
            }
        });
    }

    /**
     * Scope: Get only provided services
     */
    public function scopeProvided($query)
    {
        return $query->where('status', 'provided');
    }

    /**
     * Scope: Filter by species
     */
    public function scopeBySpecies($query, string $species)
    {
        return $query->where('species', ucfirst(strtolower($species)));
    }

    /**
     * Scope: Filter by breed
     */
    public function scopeByBreed($query, string $breed)
    {
        return $query->where('breed', ucfirst(strtolower($breed)));
    }

    /**
     * Scope: Filter by species and breed combination
     */
    public function scopeBySpeciesAndBreed($query, string $species, string $breed = null)
    {
        $query->where('species', ucfirst(strtolower($species)));
        
        if ($breed) {
            $query->where('breed', ucfirst(strtolower($breed)));
        }
        
        return $query;
    }
}