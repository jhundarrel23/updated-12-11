<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ProgramBeneficiaryItem;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class DistributionPhotoController extends Controller
{
    /**
     * Upload distribution photo for a specific item
     */
    public function uploadPhoto(Request $request, $itemId): JsonResponse
    {
        try {
            $validator = Validator::make($request->all(), [
                'photo' => 'required|image|mimes:jpeg,png,jpg,gif|max:10240', // 10MB max
                'notes' => 'nullable|string|max:1000'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $item = ProgramBeneficiaryItem::findOrFail($itemId);

            // Check if user has permission to upload photo for this item
            if ($item->status !== 'distributed') {
                return response()->json([
                    'success' => false,
                    'message' => 'Photo can only be uploaded for distributed items'
                ], 400);
            }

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
                    'item_id' => $item->id,
                    'photo_url' => $item->distribution_photo_url,
                    'photo_path' => $item->distribution_photo_path,
                    'photo_notes' => $item->distribution_photo_notes,
                    'photo_taken_at' => $item->photo_taken_at
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Distribution photo upload error: ' . $e->getMessage(), [
                'exception' => $e,
                'item_id' => $itemId,
                'user_id' => auth()->id()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to upload distribution photo',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get distribution photo for a specific item
     */
    public function getPhoto($itemId): JsonResponse
    {
        try {
            $item = ProgramBeneficiaryItem::findOrFail($itemId);

            if (!$item->hasDistributionPhoto()) {
                return response()->json([
                    'success' => false,
                    'message' => 'No distribution photo found for this item'
                ], 404);
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'item_id' => $item->id,
                    'photo_url' => $item->distribution_photo_url,
                    'photo_path' => $item->distribution_photo_path,
                    'photo_notes' => $item->distribution_photo_notes,
                    'photo_taken_at' => $item->photo_taken_at
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Distribution photo retrieval error: ' . $e->getMessage(), [
                'exception' => $e,
                'item_id' => $itemId
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to retrieve distribution photo',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete distribution photo for a specific item
     */
    public function deletePhoto($itemId): JsonResponse
    {
        try {
            $item = ProgramBeneficiaryItem::findOrFail($itemId);

            if (!$item->hasDistributionPhoto()) {
                return response()->json([
                    'success' => false,
                    'message' => 'No distribution photo found for this item'
                ], 404);
            }

            // Delete the physical file
            if (Storage::disk('public')->exists($item->distribution_photo_path)) {
                Storage::disk('public')->delete($item->distribution_photo_path);
            }

            // Clear the photo information from database
            $item->update([
                'distribution_photo_path' => null,
                'distribution_photo_notes' => null,
                'photo_taken_at' => null
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Distribution photo deleted successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Distribution photo deletion error: ' . $e->getMessage(), [
                'exception' => $e,
                'item_id' => $itemId,
                'user_id' => auth()->id()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to delete distribution photo',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get all distribution photos for a program
     */
    public function getProgramPhotos($programId): JsonResponse
    {
        try {
            $photos = ProgramBeneficiaryItem::withPhotos()
                ->whereHas('programBeneficiary', function ($query) use ($programId) {
                    $query->where('subsidy_program_id', $programId);
                })
                ->where('status', 'distributed')
                ->orderBy('photo_taken_at', 'desc')
                ->get()
                ->map(function ($item) {
                    return [
                        'item_id' => $item->id,
                        'item_name' => $item->item_name,
                        'quantity' => $item->quantity,
                        'unit' => $item->unit,
                        'beneficiary_name' => $item->programBeneficiary->beneficiary->user->fname . ' ' . $item->programBeneficiary->beneficiary->user->lname,
                        'photo_url' => $item->distribution_photo_url,
                        'photo_notes' => $item->distribution_photo_notes,
                        'photo_taken_at' => $item->photo_taken_at,
                        'distributed_at' => $item->distributed_at
                    ];
                });

            return response()->json([
                'success' => true,
                'data' => $photos,
                'count' => $photos->count()
            ]);

        } catch (\Exception $e) {
            Log::error('Program photos retrieval error: ' . $e->getMessage(), [
                'exception' => $e,
                'program_id' => $programId
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to retrieve program photos',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
