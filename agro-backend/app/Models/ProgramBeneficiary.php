<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ProgramBeneficiary extends Model
{
    use HasFactory;

    protected $fillable = [
        'subsidy_program_id',
        'beneficiary_id',
    ];

    // ✅ PRIMARY RELATIONSHIP - This is what your controller expects
    public function subsidyProgram()
    {
        return $this->belongsTo(SubsidyProgram::class, 'subsidy_program_id');
    }

    // ✅ ALIAS for backward compatibility
    public function program()
    {
        return $this->subsidyProgram();
    }

    public function beneficiary()
    {
        return $this->belongsTo(BeneficiaryDetail::class, 'beneficiary_id');
    }

    public function items()
    {
        return $this->hasMany(ProgramBeneficiaryItem::class, 'program_beneficiary_id');
    }

    // === ACCESSORS ===
    public function getTotalItemsAttribute(): int
    {
        return $this->items()->count();
    }

    public function getDistributedItemsAttribute(): int
    {
        return $this->items()->where('status', 'distributed')->count();
    }

    public function getPendingItemsAttribute(): int
    {
        return $this->items()->where('status', 'pending')->count();
    }

    public function getProgressPercentageAttribute(): float
    {
        if ($this->total_items === 0) return 0.0;
        return round(($this->distributed_items / $this->total_items) * 100, 2);
    }

    public function getFullNameAttribute(): string
    {
        return $this->beneficiary?->full_name ?? 'Unknown';
    }

    public function getRsbaNumberAttribute(): ?string
    {
        return $this->beneficiary?->rsbsa_number;
    }

    public function getIsFullyDistributedAttribute(): bool
    {
        return $this->total_items > 0 && $this->distributed_items === $this->total_items;
    }
}