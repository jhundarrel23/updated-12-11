# Distribution Photo System Documentation

## Overview
The distribution photo system allows coordinators to capture and store photos during the distribution of items to beneficiaries. This provides visual proof of distribution and helps with accountability and record-keeping.

## Database Schema

### New Columns Added to `program_beneficiary_items` Table

| Column Name | Type | Description | Nullable |
|-------------|------|-------------|----------|
| `distribution_photo_path` | VARCHAR(255) | File path to the distribution photo | Yes |
| `distribution_photo_notes` | TEXT | Additional notes about the photo | Yes |
| `photo_taken_at` | TIMESTAMP | When the photo was taken | Yes |

### Database Structure
```sql
-- Distribution photo columns added to program_beneficiary_items table
ALTER TABLE program_beneficiary_items 
ADD COLUMN distribution_photo_path VARCHAR(255) NULL AFTER distributed_at,
ADD COLUMN distribution_photo_notes TEXT NULL AFTER distribution_photo_path,
ADD COLUMN photo_taken_at TIMESTAMP NULL AFTER distribution_photo_notes;
```

## Model Updates

### ProgramBeneficiaryItem Model

#### New Fillable Fields
```php
protected $fillable = [
    // ... existing fields ...
    'distribution_photo_path',
    'distribution_photo_notes', 
    'photo_taken_at',
    // ... other fields ...
];
```

#### New Methods

##### `hasDistributionPhoto()`
```php
public function hasDistributionPhoto()
{
    return !empty($this->distribution_photo_path);
}
```
**Purpose**: Check if a distribution photo exists for this item.

##### `getDistributionPhotoUrlAttribute()`
```php
public function getDistributionPhotoUrlAttribute()
{
    if (!$this->distribution_photo_path) {
        return null;
    }
    
    return asset('storage/' . $this->distribution_photo_path);
}
```
**Purpose**: Get the full URL for accessing the distribution photo.

#### New Scopes

##### `scopeWithPhotos($query)`
```php
public function scopeWithPhotos($query)
{
    return $query->whereNotNull('distribution_photo_path');
}
```
**Purpose**: Filter items that have distribution photos.

##### `scopeWithoutPhotos($query)`
```php
public function scopeWithoutPhotos($query)
{
    return $query->whereNull('distribution_photo_path');
}
```
**Purpose**: Filter items that don't have distribution photos.

## Usage Examples

### 1. Storing Distribution Photo
```php
// When distributing an item and taking a photo
$item = ProgramBeneficiaryItem::find($itemId);

$item->update([
    'status' => 'distributed',
    'distributed_at' => now(),
    'distributed_by' => auth()->id(),
    'distribution_photo_path' => 'distribution-photos/2024/10/photo_123456.jpg',
    'distribution_photo_notes' => 'Beneficiary receiving rice seeds',
    'photo_taken_at' => now()
]);
```

### 2. Checking for Photos
```php
// Check if item has a distribution photo
if ($item->hasDistributionPhoto()) {
    echo "Photo available: " . $item->distribution_photo_url;
} else {
    echo "No photo taken during distribution";
}
```

### 3. Querying Items with Photos
```php
// Get all distributed items with photos
$itemsWithPhotos = ProgramBeneficiaryItem::withPhotos()
    ->where('status', 'distributed')
    ->get();

// Get items without photos (for follow-up)
$itemsWithoutPhotos = ProgramBeneficiaryItem::withoutPhotos()
    ->where('status', 'distributed')
    ->get();
```

### 4. API Response Example
```json
{
    "id": 1,
    "item_name": "Rice Seeds",
    "quantity": "50",
    "unit": "kg",
    "status": "distributed",
    "distributed_at": "2024-10-24T10:30:00.000000Z",
    "distribution_photo_path": "distribution-photos/2024/10/photo_123456.jpg",
    "distribution_photo_url": "http://localhost:8000/storage/distribution-photos/2024/10/photo_123456.jpg",
    "distribution_photo_notes": "Beneficiary receiving rice seeds",
    "photo_taken_at": "2024-10-24T10:35:00.000000Z"
}
```

## File Storage Structure

### Recommended Storage Path
```
storage/app/public/distribution-photos/
├── 2024/
│   ├── 01/
│   │   ├── photo_001.jpg
│   │   ├── photo_002.jpg
│   │   └── ...
│   ├── 02/
│   └── ...
├── 2025/
└── ...
```

### File Naming Convention
- Format: `photo_{timestamp}_{item_id}.{extension}`
- Example: `photo_20241024103500_123.jpg`
- Timestamp format: `YYYYMMDDHHMMSS`

## API Integration

### Upload Distribution Photo Endpoint
```php
// POST /api/subsidy-programs/items/{itemId}/distribution-photo
public function uploadDistributionPhoto(Request $request, $itemId)
{
    $request->validate([
        'photo' => 'required|image|max:10240', // 10MB max
        'notes' => 'nullable|string|max:1000'
    ]);

    $item = ProgramBeneficiaryItem::findOrFail($itemId);
    
    // Store the photo
    $photoPath = $request->file('photo')->store(
        'distribution-photos/' . date('Y/m'),
        'public'
    );

    // Update the item with photo information
    $item->update([
        'distribution_photo_path' => $photoPath,
        'distribution_photo_notes' => $request->notes,
        'photo_taken_at' => now()
    ]);

    return response()->json([
        'success' => true,
        'message' => 'Distribution photo uploaded successfully',
        'data' => [
            'photo_url' => $item->distribution_photo_url,
            'photo_path' => $item->distribution_photo_path,
            'photo_taken_at' => $item->photo_taken_at
        ]
    ]);
}
```

## Mobile App Integration

### Photo Capture Flow
1. Coordinator distributes item to beneficiary
2. Mobile app prompts to take photo
3. Photo is captured and uploaded to server
4. Server stores photo and updates database
5. Photo URL is returned to mobile app
6. Photo is displayed in distribution history

### Mobile App Data Structure
```javascript
const distributionItem = {
    id: 1,
    itemName: "Rice Seeds",
    quantity: "50",
    unit: "kg",
    status: "distributed",
    distributedAt: "2024-10-24T10:30:00.000Z",
    distributionPhoto: {
        path: "distribution-photos/2024/10/photo_123456.jpg",
        url: "http://localhost:8000/storage/distribution-photos/2024/10/photo_123456.jpg",
        notes: "Beneficiary receiving rice seeds",
        takenAt: "2024-10-24T10:35:00.000Z"
    }
};
```

## Security Considerations

### File Upload Security
- Validate file types (only images: jpg, jpeg, png, gif)
- Limit file size (recommended: 10MB max)
- Scan for malicious content
- Use secure file naming

### Access Control
- Only coordinators can upload distribution photos
- Photos are linked to specific distribution items
- Audit trail for photo uploads

## Reporting and Analytics

### Photo Coverage Report
```php
// Get photo coverage statistics
$totalDistributed = ProgramBeneficiaryItem::where('status', 'distributed')->count();
$withPhotos = ProgramBeneficiaryItem::withPhotos()->where('status', 'distributed')->count();
$coveragePercentage = ($withPhotos / $totalDistributed) * 100;
```

### Recent Distribution Photos
```php
// Get recent distribution photos
$recentPhotos = ProgramBeneficiaryItem::withPhotos()
    ->where('status', 'distributed')
    ->where('photo_taken_at', '>=', now()->subDays(7))
    ->orderBy('photo_taken_at', 'desc')
    ->get();
```

## Migration Details

### Migration File
- **File**: `2025_10_24_034418_add_distribution_photo_to_program_beneficiary_items_table.php`
- **Status**: ✅ Applied
- **Columns Added**: 3 new columns
- **Backward Compatible**: Yes (all columns nullable)

### Rollback
```bash
php artisan migrate:rollback --step=1
```

## Future Enhancements

### Potential Features
1. **Photo Compression**: Automatically compress large photos
2. **Multiple Photos**: Support multiple photos per distribution
3. **Photo Metadata**: Store EXIF data (GPS, camera info)
4. **Photo Verification**: AI-based photo validation
5. **Photo Gallery**: Web interface for viewing all distribution photos
6. **Photo Reports**: Generate reports with photos included

### Database Optimizations
1. **Indexing**: Add indexes on `photo_taken_at` for faster queries
2. **Partitioning**: Consider partitioning by date for large datasets
3. **Archiving**: Archive old photos to reduce storage costs

## Troubleshooting

### Common Issues
1. **File Upload Fails**: Check storage permissions and disk space
2. **Photo Not Displaying**: Verify file path and storage link
3. **Large File Sizes**: Implement compression or size limits
4. **Storage Full**: Set up automated cleanup of old photos

### Debug Commands
```bash
# Check storage link
php artisan storage:link

# Check file permissions
ls -la storage/app/public/distribution-photos/

# Clear storage cache
php artisan cache:clear
```

---

**Last Updated**: October 24, 2024  
**Version**: 1.0  
**Author**: Development Team
