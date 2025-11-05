<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\Inventory;
use App\Models\InventoryLocation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Auth;

class InventoryBatchController extends Controller
{
    /**
     * Display a listing of inventory batches
     */
    public function index(Request $request)
    {
        $query = InventoryBatch::with(['inventory', 'location']);

        // Filter by inventory
        if ($request->filled('inventory_id')) {
            $query->where('inventory_id', $request->inventory_id);
        }

        // Filter by location
        if ($request->filled('location_id')) {
            $query->where('inventory_location_id', $request->location_id);
        }

        // Filter by expired status
        if ($request->filled('is_expired')) {
            if ($request->is_expired === 'true') {
                $query->expired();
            } else {
                $query->notExpired();
            }
        }

        // Filter by near expiry
        if ($request->filled('near_expiry')) {
            $query->nearExpiry();
        }

        $batches = $query->latest()->paginate($request->per_page ?? 15);
        
        // Load attachments from related stocks for each batch
        $batches->getCollection()->transform(function ($batch) {
            // Get all stocks for this batch
            $stockIds = \App\Models\InventoryStock::where('inventory_batch_id', $batch->id)
                ->pluck('id')
                ->toArray();
            
            // Get attachments from those stocks
            $attachments = \App\Models\InventoryAttachment::whereIn('inventory_stock_id', $stockIds)
                ->get();
            
            // Debug: Log what we found
            \Log::info("Batch {$batch->id} ({$batch->batch_number}): Found " . $attachments->count() . " attachments from " . count($stockIds) . " stocks");
            
            // Transform attachments to include URLs
            $batch->attachments = $attachments->map(function ($attachment) {
                $url = $attachment->url;
                // If url accessor didn't work, manually generate it using Storage
                if (!$url && $attachment->file_path) {
                    $path = str_replace('storage/', '', $attachment->file_path);
                    $url = \Illuminate\Support\Facades\Storage::url($path);
                }
                
                \Log::info("Attachment ID {$attachment->id}: file_path={$attachment->file_path}, url={$url}");
                
                return [
                    'id' => $attachment->id,
                    'file_name' => $attachment->file_name,
                    'file_path' => $attachment->file_path,
                    'file_type' => $attachment->file_type,
                    'url' => $url,
                ];
            })->values()->toArray(); // Use values() and toArray() to ensure it's a proper array
            
            // Ensure attachments is always set, even if empty
            if (!$batch->attachments) {
                $batch->attachments = [];
            }
            
            return $batch;
        });
        
        return response()->json($batches);
    }

    /**
     * Store a newly created inventory batch
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'inventory_id' => 'required|exists:inventories,id',
            'inventory_location_id' => 'required|exists:inventory_locations,id',
            'batch_number' => 'required|string|max:100|unique:inventory_batches,batch_number',
            'date_received' => 'required|date',
            'expiry_date' => 'nullable|date|after_or_equal:date_received',
            'source' => 'nullable|string|max:255',
            'current_balance' => 'required|numeric|min:0',
            'unit_cost' => 'required|numeric|min:0',
            'remarks' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Check if inventory exists
        $inventory = Inventory::findOrFail($request->inventory_id);

        // Check if location exists
        $location = InventoryLocation::findOrFail($request->inventory_location_id);

        $batch = InventoryBatch::create([
            'inventory_id' => $request->inventory_id,
            'inventory_location_id' => $request->inventory_location_id,
            'batch_number' => $request->batch_number,
            'date_received' => $request->date_received,
            'expiry_date' => $request->expiry_date,
            'source' => $request->source,
            'current_balance' => $request->current_balance,
            'unit_cost' => $request->unit_cost,
            'remarks' => $request->remarks,
            'is_expired' => $request->expiry_date ? (\Carbon\Carbon::parse($request->expiry_date)->isPast()) : false,
        ]);

        $batch->load(['inventory', 'location']);

        return response()->json([
            'message' => 'Inventory batch created successfully',
            'data' => $batch
        ], 201);
    }

    /**
     * Display the specified inventory batch
     */
    public function show(string $id)
    {
        $batch = InventoryBatch::with([
            'inventory',
            'location',
            'programBeneficiaryItems',
            'inventoryStocks'
        ])->findOrFail($id);

        // Get all stocks for this batch
        $stockIds = \App\Models\InventoryStock::where('inventory_batch_id', $batch->id)
            ->pluck('id')
            ->toArray();
        
        // Get attachments from those stocks
        $attachments = \App\Models\InventoryAttachment::whereIn('inventory_stock_id', $stockIds)
            ->get();
        
        // Transform attachments to include URLs
        $batch->attachments = $attachments->map(function ($attachment) {
            return [
                'id' => $attachment->id,
                'file_name' => $attachment->file_name,
                'file_path' => $attachment->file_path,
                'file_type' => $attachment->file_type,
                'url' => $attachment->url,
            ];
        })->values(); // Use values() to ensure it's a proper array

        return response()->json($batch);
    }

    /**
     * Update the specified inventory batch
     */
    public function update(Request $request, string $id)
    {
        $batch = InventoryBatch::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'inventory_id' => 'sometimes|exists:inventories,id',
            'inventory_location_id' => 'sometimes|exists:inventory_locations,id',
            'batch_number' => 'sometimes|string|max:100|unique:inventory_batches,batch_number,' . $id,
            'date_received' => 'sometimes|date',
            'expiry_date' => 'nullable|date',
            'source' => 'nullable|string|max:255',
            'current_balance' => 'sometimes|numeric|min:0',
            'unit_cost' => 'sometimes|numeric|min:0',
            'remarks' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $updateData = $request->only([
            'inventory_id',
            'inventory_location_id',
            'batch_number',
            'date_received',
            'expiry_date',
            'source',
            'current_balance',
            'unit_cost',
            'remarks'
        ]);

        // Update expiry status
        if ($request->has('expiry_date')) {
            $updateData['is_expired'] = \Carbon\Carbon::parse($request->expiry_date)->isPast();
        }

        $batch->update($updateData);
        $batch->load(['inventory', 'location']);

        return response()->json([
            'message' => 'Inventory batch updated successfully',
            'data' => $batch
        ]);
    }

    /**
     * Remove the specified inventory batch
     */
    public function destroy(string $id)
    {
        $batch = InventoryBatch::findOrFail($id);

        // Check if batch has been used in distributions
        if ($batch->programBeneficiaryItems()->exists()) {
            return response()->json([
                'error' => 'Cannot delete batch that has been used in distributions.'
            ], 422);
        }

        $batch->delete();

        return response()->json([
            'message' => 'Inventory batch deleted successfully'
        ]);
    }

    /**
     * Get batches for a specific inventory item
     */
    public function getBatchesByInventory(string $inventoryId)
    {
        $batches = InventoryBatch::with('location')
            ->where('inventory_id', $inventoryId)
            ->notExpired()
            ->orderBy('expiry_date', 'asc')
            ->get();

        return response()->json($batches);
    }

    /**
     * Get expired batches
     */
    public function getExpiredBatches()
    {
        $batches = InventoryBatch::with(['inventory', 'location'])
            ->expired()
            ->get();

        return response()->json($batches);
    }

    /**
     * Get batches nearing expiry
     */
    public function getNearExpiryBatches()
    {
        $batches = InventoryBatch::with(['inventory', 'location'])
            ->nearExpiry()
            ->get();

        return response()->json($batches);
    }
}


