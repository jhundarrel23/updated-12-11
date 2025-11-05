<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceAggregate extends Model
{
    use HasFactory;

    protected $fillable = [
        'service_event_id',
        'service_catalog_id',
        'owner_name',
        'owner_contact',
        'service_item',
        'target_category',
        'quantity',
        'unit',
        'remarks',
        'status'
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'service_event_id' => 'integer',
        'service_catalog_id' => 'integer',
        'service_item' => 'array', // ✅ NEW: Auto-decode JSON to array
    ];

    // ✅ NEW: Append computed attributes to JSON responses
    protected $appends = ['service_items_count'];

    // Relationships
    public function serviceEvent(): BelongsTo
    {
        return $this->belongsTo(ServiceEvent::class);
    }

    public function serviceCatalog(): BelongsTo
    {
        return $this->belongsTo(ServiceCatalog::class);
    }

    // ✅ NEW: Accessor to get service items as array (with fallback)
    public function getServiceItemsAttribute()
    {
        // If service_item is already decoded by cast
        if (is_array($this->attributes['service_item'] ?? null)) {
            return $this->attributes['service_item'];
        }
        
        // If it's still a JSON string, decode it
        if (is_string($this->attributes['service_item'] ?? null)) {
            try {
                return json_decode($this->attributes['service_item'], true) ?? [];
            } catch (\Exception $e) {
                return [];
            }
        }
        
        return [];
    }

    // ✅ NEW: Get count of service items
    public function getServiceItemsCountAttribute(): int
    {
        $items = $this->service_items;
        return is_array($items) ? count($items) : 0;
    }

    // ✅ NEW: Check if has multiple service items
    public function hasMultipleItems(): bool
    {
        return $this->service_items_count > 1;
    }

    // ✅ NEW: Get formatted service items for display
    public function getFormattedServiceItemsAttribute(): string
    {
        $items = $this->service_items;
        
        if (empty($items) || !is_array($items)) {
            return 'No items specified';
        }

        return collect($items)->map(function ($item) {
            $quantity = $item['quantity'] ?? '';
            $unit = $item['unit'] ?? '';
            $name = $item['item_name'] ?? 'Unknown item';
            
            return "{$name} ({$quantity} {$unit})";
        })->join(', ');
    }

    // ✅ NEW: Get total quantity of all service items
    public function getTotalItemsQuantityAttribute(): float
    {
        $items = $this->service_items;
        
        if (empty($items) || !is_array($items)) {
            return 0;
        }

        return collect($items)->sum(function ($item) {
            return floatval($item['quantity'] ?? 0);
        });
    }

    // Scopes
    public function scopeByTargetCategory($query, $category)
    {
        return $query->where('target_category', $category);
    }

    public function scopeByServiceType($query, $serviceType)
    {
        return $query->whereHas('serviceCatalog', function($q) use ($serviceType) {
            $q->where('name', 'like', '%' . $serviceType . '%');
        });
    }

    public function scopeProvided($query)
    {
        return $query->where('status', 'provided');
    }

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeCancelled($query)
    {
        return $query->where('status', 'cancelled');
    }

    public function scopeNoShow($query)
    {
        return $query->where('status', 'no_show');
    }

    // ✅ NEW: Scope to filter by having service items
    public function scopeWithServiceItems($query)
    {
        return $query->whereNotNull('service_item')
                     ->where('service_item', '!=', '')
                     ->where('service_item', '!=', '[]');
    }

    // Methods
    public function markAsProvided(?string $remarks = null): void
    {
        $updateData = ['status' => 'provided'];
        
        if ($remarks) {
            $existingRemarks = $this->remarks;
            $updateData['remarks'] = $existingRemarks 
                ? $existingRemarks . "\n\nPROVIDED: " . $remarks
                : "PROVIDED: " . $remarks;
        }
        
        $this->update($updateData);
    }

    public function markAsCancelled(?string $reason = null): void
    {
        $updateData = ['status' => 'cancelled'];
        
        if ($reason) {
            $existingRemarks = $this->remarks;
            $updateData['remarks'] = $existingRemarks 
                ? $existingRemarks . "\n\nCANCELLED: " . $reason
                : "CANCELLED: " . $reason;
        }
        
        $this->update($updateData);
    }

    public function markAsNoShow(?string $reason = null): void
    {
        $updateData = ['status' => 'no_show'];
        
        if ($reason) {
            $existingRemarks = $this->remarks;
            $updateData['remarks'] = $existingRemarks 
                ? $existingRemarks . "\n\nNO SHOW: " . $reason
                : "NO SHOW: " . $reason;
        }
        
        $this->update($updateData);
    }

    // Static methods for reporting
    public static function getTotalByTargetCategory($category): float
    {
        return static::where('target_category', $category)
            ->where('status', 'provided')
            ->sum('quantity');
    }

    public static function getTotalByServiceCatalog($catalogId): float
    {
        return static::where('service_catalog_id', $catalogId)
            ->where('status', 'provided')
            ->sum('quantity');
    }

    public static function getEventSummary($eventId): array
    {
        $event = static::where('service_event_id', $eventId);
        
        return [
            'total_services' => $event->count(),
            'provided' => $event->where('status', 'provided')->count(),
            'pending' => $event->where('status', 'pending')->count(),
            'cancelled' => $event->where('status', 'cancelled')->count(),
            'no_show' => $event->where('status', 'no_show')->count(),
        ];
    }

    // ✅ NEW: Get service items breakdown for reporting
    public static function getServiceItemsBreakdown($eventId): array
    {
        $aggregates = static::where('service_event_id', $eventId)
            ->where('status', 'provided')
            ->get();

        $itemsBreakdown = [];

        foreach ($aggregates as $aggregate) {
            $items = $aggregate->service_items;
            
            if (is_array($items)) {
                foreach ($items as $item) {
                    $itemName = $item['item_name'] ?? 'Unknown';
                    $quantity = floatval($item['quantity'] ?? 0);
                    $unit = $item['unit'] ?? 'pcs';

                    if (!isset($itemsBreakdown[$itemName])) {
                        $itemsBreakdown[$itemName] = [
                            'item_name' => $itemName,
                            'total_quantity' => 0,
                            'unit' => $unit,
                            'usage_count' => 0
                        ];
                    }

                    $itemsBreakdown[$itemName]['total_quantity'] += $quantity;
                    $itemsBreakdown[$itemName]['usage_count']++;
                }
            }
        }

        return array_values($itemsBreakdown);
    }

    // ✅ NEW: Get detailed summary with service items
    public static function getDetailedEventSummary($eventId): array
    {
        $basicSummary = static::getEventSummary($eventId);
        $itemsBreakdown = static::getServiceItemsBreakdown($eventId);
        
        $event = static::where('service_event_id', $eventId)
            ->where('status', 'provided')
            ->get();

        $totalAnimals = $event->sum('quantity');
        $totalServiceItems = $event->sum(function ($aggregate) {
            return $aggregate->service_items_count;
        });

        return array_merge($basicSummary, [
            'total_animals' => $totalAnimals,
            'total_service_items_used' => $totalServiceItems,
            'service_items_breakdown' => $itemsBreakdown,
        ]);
    }
}