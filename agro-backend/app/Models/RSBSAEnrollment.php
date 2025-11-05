<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RsbsaEnrollment extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'beneficiary_id',
        'farm_profile_id',
        'application_reference_code',
        'enrollment_year',
        'enrollment_type',
        'application_status',
        'submitted_at',
        'approved_at',
        'rejected_at',
        'reviewed_by',
        'interview_completed_at', 
    ];

    protected $casts = [
        'enrollment_year'        => 'integer',
        'submitted_at'           => 'datetime',
        'approved_at'            => 'datetime',
        'rejected_at'            => 'datetime',
        'interview_completed_at' => 'datetime',
    ];

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function beneficiaryDetail()
    {
        return $this->belongsTo(BeneficiaryDetail::class, 'beneficiary_id');
    }

    public function farmProfile()
    {
        return $this->belongsTo(FarmProfile::class);
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function coordinatorBeneficiaries()
    {
        return $this->hasMany(CoordinatorBeneficiary::class, 'enrollment_id');
    }

    /**
     * Services received by this enrollment
     * A single RSBSA enrollment can receive multiple services across different events
     */
    public function serviceBeneficiaries()
    {
        return $this->hasMany(ServiceBeneficiary::class, 'beneficiary_id');
    }

    /**
     * Get all service events this enrollment participated in
     */
    public function serviceEvents()
    {
        return $this->hasManyThrough(
            ServiceEvent::class,
            ServiceBeneficiary::class,
            'beneficiary_id',      // Foreign key on service_beneficiaries
            'id',                  // Foreign key on service_events
            'id',                  // Local key on rsbsa_enrollments
            'service_event_id'     // Local key on service_beneficiaries
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */
    public function scopeForUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    public function scopeLatestFirst($query)
    {
        return $query->orderByDesc('id');
    }

    /**
     * Scope: Get enrollments that have received services
     */
    public function scopeWithServices($query)
    {
        return $query->has('serviceBeneficiaries');
    }

    /**
     * Scope: Get enrollments by specific service catalog
     */
    public function scopeByService($query, int $serviceCatalogId)
    {
        return $query->whereHas('serviceEvents', function ($q) use ($serviceCatalogId) {
            $q->where('service_catalog_id', $serviceCatalogId);
        });
    }

    /**
     * Scope: Get enrollments with pending services
     */
    public function scopeWithPendingServices($query)
    {
        return $query->whereHas('serviceBeneficiaries', function ($q) {
            $q->where('status', 'pending');
        });
    }
}