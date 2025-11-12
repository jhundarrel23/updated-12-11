<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SubsidyProgram extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'start_date',
        'end_date',
        'status',
        'barangay',
        'approval_status',
        'approved_by',
        'approved_at',
        'created_by',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'approved_at' => 'datetime',
    ];

    // === RELATIONSHIPS ===
    
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function beneficiaries()
    {
        return $this->hasMany(ProgramBeneficiary::class, 'subsidy_program_id');
    }

    // === SCOPES ===

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeOngoing($query)
    {
        return $query->where('status', 'ongoing');
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopeCancelled($query)
    {
        return $query->where('status', 'cancelled');
    }

    public function scopeApproved($query)
    {
        return $query->where('approval_status', 'approved');
    }

    public function scopeActive($query)
    {
        return $query->whereIn('status', ['pending', 'ongoing'])
                     ->where('approval_status', 'approved');
    }

    // === ACCESSORS ===

    /**
     * Total beneficiaries in program
     */
    public function getTotalBeneficiariesAttribute(): int
    {
        return $this->beneficiaries()->count();
    }

    /**
     * Total items to distribute
     */
    public function getTotalItemsAttribute(): int
    {
        return $this->beneficiaries()
            ->withCount('items')
            ->get()
            ->sum('items_count');
    }

    /**
     * Total distributed items
     */
    public function getDistributedItemsAttribute(): int
    {
        return ProgramBeneficiaryItem::whereHas('programBeneficiary', function($q) {
                $q->where('subsidy_program_id', $this->id);
            })
            ->where('status', 'distributed')
            ->count();
    }

    /**
     * Distribution progress percentage
     */
    public function getProgressPercentageAttribute(): float
    {
        if ($this->total_items === 0) return 0.0;
        return round(($this->distributed_items / $this->total_items) * 100, 2);
    }

    /**
     * Check if program is overdue
     */
    public function getIsOverdueAttribute(): bool
    {
        return $this->end_date && now()->gt($this->end_date) && $this->status !== 'completed';
    }

    /**
     * Days remaining until end date
     */
    public function getDaysRemainingAttribute(): ?int
    {
        if (!$this->end_date) return null;
        return now()->diffInDays($this->end_date, false);
    }
}