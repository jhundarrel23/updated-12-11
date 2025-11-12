<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class InventoryAttachment extends Model
{
    use HasFactory;

    protected $fillable = [
        'inventory_stock_id',
        'file_name',
        'file_path',
        'file_type',
    ];

    // Append these to JSON
    protected $appends = ['url', 'file_size', 'file_size_formatted', 'exists'];

    public function stock()
    {
        return $this->belongsTo(InventoryStock::class, 'inventory_stock_id');
    }

    // === CORE PATH HELPER ===
    private function cleanPath(): ?string
    {
        if (!$this->file_path) return null;

        $path = $this->file_path;
        if (str_starts_with($path, 'storage/')) {
            $path = substr($path, 8);
        }

        return $path;
    }

    // === URL ===
    public function getUrlAttribute(): ?string
    {
        if (!$this->file_path) return null;

        if (str_starts_with($this->file_path, 'http')) {
            return $this->file_path;
        }

        return Storage::disk('public')->url($this->cleanPath());
    }

    // === FILE SIZE (cached in memory) ===
    protected $cachedFileSize = null;

    public function getFileSizeAttribute(): ?int
    {
        if ($this->cachedFileSize !== null) {
            return $this->cachedFileSize;
        }

        $path = $this->cleanPath();
        if (!$path) return null;

        try {
            $this->cachedFileSize = Storage::disk('public')->exists($path)
                ? Storage::disk('public')->size($path)
                : null;
        } catch (\Exception $e) {
            \Log::warning('File size check failed: ' . $e->getMessage());
            $this->cachedFileSize = null;
        }

        return $this->cachedFileSize;
    }

    // === FORMATTED SIZE ===
    public function getFileSizeFormattedAttribute(): ?string
    {
        $bytes = $this->file_size;
        if (!$bytes) return null;

        $units = ['B', 'KB', 'MB', 'GB'];
        $i = 0;
        while ($bytes >= 1024 && $i < count($units) - 1) {
            $bytes /= 1024;
            $i++;
        }

        return round($bytes, 2) . ' ' . $units[$i];
    }

    // === EXISTS ===
    public function getExistsAttribute(): bool
    {
        $path = $this->cleanPath();
        return $path && Storage::disk('public')->exists($path);
    }

    // === TYPE HELPERS ===
    public function isImage(): bool
    {
        return str_starts_with($this->file_type ?? '', 'image/');
    }

    public function isPdf(): bool
    {
        return $this->file_type === 'application/pdf';
    }

    public function isDocument(): bool
    {
        $types = [
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'text/csv',
        ];
        return in_array($this->file_type, $types);
    }

    // === DELETE FILE ===
    public function deleteFile(): bool
    {
        $path = $this->cleanPath();
        if (!$path || !Storage::disk('public')->exists($path)) {
            return false;
        }

        try {
            return Storage::disk('public')->delete($path);
        } catch (\Exception $e) {
            \Log::error('Delete failed: ' . $e->getMessage());
            return false;
        }
    }

    // === BOOT ===
    protected static function boot()
    {
        parent::boot();

        static::deleting(fn($attachment) => $attachment->deleteFile());
    }
}