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

    protected $appends = ['url'];

    public function stock()
    {
        return $this->belongsTo(InventoryStock::class, 'inventory_stock_id');
    }

    /**
     * Get the full URL for the file
     * Uses Laravel's Storage facade which handles everything correctly
     */
    public function getUrlAttribute()
    {
        if (!$this->file_path) {
            return null;
        }

        // If file_path already contains a full URL, return as is
        if (str_starts_with($this->file_path, 'http://') || str_starts_with($this->file_path, 'https://')) {
            return $this->file_path;
        }

        // Clean the path - remove 'storage/' prefix if it exists (for backward compatibility)
        $cleanPath = $this->file_path;
        if (str_starts_with($cleanPath, 'storage/')) {
            $cleanPath = substr($cleanPath, 8); // Remove 'storage/' (8 characters)
        }

        // Use Storage::disk('public')->url() which:
        // 1. Gets APP_URL from config
        // 2. Adds /storage/ prefix automatically
        // 3. Returns: http://192.168.254.101:8000/storage/inventory/attachments/stock_X/file.jpg
        return Storage::disk('public')->url($cleanPath);
    }

    /**
     * Get file size in bytes
     */
    public function getFileSizeAttribute()
    {
        if (!$this->file_path) {
            return null;
        }

        try {
            // Clean path for storage operations
            $cleanPath = $this->file_path;
            if (str_starts_with($cleanPath, 'storage/')) {
                $cleanPath = substr($cleanPath, 8);
            }
            
            if (Storage::disk('public')->exists($cleanPath)) {
                return Storage::disk('public')->size($cleanPath);
            }
        } catch (\Exception $e) {
            \Log::warning('Failed to get file size: ' . $e->getMessage());
        }

        return null;
    }

    /**
     * Check if file exists in storage
     */
    public function fileExists(): bool
    {
        if (!$this->file_path) {
            return false;
        }

        try {
            // Clean path for storage operations
            $cleanPath = $this->file_path;
            if (str_starts_with($cleanPath, 'storage/')) {
                $cleanPath = substr($cleanPath, 8);
            }
            
            return Storage::disk('public')->exists($cleanPath);
        } catch (\Exception $e) {
            return false;
        }
    }

    /**
     * Get human readable file size
     */
    public function getFormattedFileSizeAttribute()
    {
        $bytes = $this->file_size;
        
        if (!$bytes) {
            return null;
        }

        $units = ['B', 'KB', 'MB', 'GB'];
        $i = 0;
        
        while ($bytes >= 1024 && $i < count($units) - 1) {
            $bytes /= 1024;
            $i++;
        }
        
        return round($bytes, 2) . ' ' . $units[$i];
    }

    /**
     * Check if file is an image
     */
    public function isImage(): bool
    {
        return str_starts_with($this->file_type ?? '', 'image/');
    }

    /**
     * Check if file is a PDF
     */
    public function isPdf(): bool
    {
        return $this->file_type === 'application/pdf';
    }

    /**
     * Check if file is a document (Word, Excel, etc.)
     */
    public function isDocument(): bool
    {
        $documentTypes = [
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'text/csv',
        ];

        return in_array($this->file_type, $documentTypes);
    }

    /**
     * Delete the physical file from storage
     */
    public function deleteFile(): bool
    {
        if (!$this->file_path) {
            return false;
        }

        try {
            // Clean path for storage operations
            $cleanPath = $this->file_path;
            if (str_starts_with($cleanPath, 'storage/')) {
                $cleanPath = substr($cleanPath, 8);
            }
            
            if (Storage::disk('public')->exists($cleanPath)) {
                return Storage::disk('public')->delete($cleanPath);
            }
        } catch (\Exception $e) {
            \Log::error('Failed to delete file: ' . $e->getMessage());
        }

        return false;
    }

    /**
     * Boot method - automatically delete file when model is deleted
     */
    protected static function boot()
    {
        parent::boot();

        static::deleting(function ($attachment) {
            $attachment->deleteFile();
        });
    }
}