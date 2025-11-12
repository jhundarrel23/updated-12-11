<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\Inventory;
use App\Models\InventoryLocation;
use App\Models\InventoryStock;
use App\Models\InventoryAttachment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

class InventoryBatchController extends Controller
{
    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: LIST INVENTORY BATCHES (FULL VISIBILITY)
    // ═══════════════════════════════════════════════════════════
    public function index(Request $request)
    {
        $user = Auth::user();

        // ✅ SECURITY: Check user role
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized batch list access attempt', [
                'user_id' => $user->id,
                'role' => $user->role
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to view inventory batches.'
            ], 403);
        }

        // ✅ BOTH admin and coordinator can see ALL batches
        $query = InventoryBatch::with(['inventory', 'location', 'creator']);

        // === FILTERS ===
        if ($request->filled('inventory_id')) {
            $query->where('inventory_id', $request->inventory_id);
        }

        if ($request->filled('location_id')) {
            $query->where('inventory_location_id', $request->location_id);
        }

        if ($request->filled('creator_id')) {
            $query->where('created_by', $request->creator_id);
        }

        if ($request->filled('is_expired')) {
            if ($request->is_expired === 'true') {
                $query->expired();
            } else {
                $query->notExpired();
            }
        }

        if ($request->filled('near_expiry')) {
            $query->nearExpiry();
        }

        $batches = $query->latest()->paginate($request->per_page ?? 15);

        // === ADD ATTACHMENTS, CREATOR INFO, AND MODIFICATION PERMISSION ===
        $batches->getCollection()->transform(function ($batch) use ($user) {
            $stockIds = InventoryStock::where('inventory_batch_id', $batch->id)->pluck('id')->toArray();
            $attachments = InventoryAttachment::whereIn('inventory_stock_id', $stockIds)->get();

            $batch->attachments = $attachments->map(function ($attachment) {
                $url = $attachment->url ?: ($attachment->file_path ? Storage::url(str_replace('storage/', '', $attachment->file_path)) : null);
                return [
                    'id' => $attachment->id,
                    'file_name' => $attachment->file_name,
                    'file_path' => $attachment->file_path,
                    'file_type' => $attachment->file_type,
                    'url' => $url,
                ];
            })->values()->toArray();

            // ✅ FIX: Changed from ->name to ->full_name
            $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';

            $batch->creator_info = $batch->creator ? [
                'id' => $batch->creator->id,
                'name' => $batch->creator->full_name, // ✅ Changed
                'email' => $batch->creator->email,
                'role' => $batch->creator->role,
            ] : null;

            // ✅ ADD PERMISSION FLAG: Can this user modify this batch?
            $batch->can_modify = ($user->role === 'admin') || 
                                 ($batch->created_by === $user->id) ||
                                 (InventoryStock::where('inventory_batch_id', $batch->id)
                                     ->where('transacted_by', $user->id)
                                     ->exists());

            return $batch;
        });

        Log::info('Inventory batches fetched', [
            'user_id' => $user->id,
            'role' => $user->role,
            'count' => $batches->total()
        ]);

        return response()->json($batches);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: CREATE INVENTORY BATCH (Admin & Coordinator)
    // ═══════════════════════════════════════════════════════════
    public function store(Request $request)
    {
        $user = Auth::user();

        // ✅ Allow only admin and coordinator
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized batch creation attempt', [
                'user_id' => $user->id,
                'role' => $user->role
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Access denied. Only administrators and coordinators can create inventory batches.'
            ], 403);
        }

        // ✅ Validate input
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
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $inventory = Inventory::findOrFail($request->inventory_id);
        $location = InventoryLocation::findOrFail($request->inventory_location_id);

        // ✅ Create batch with created_by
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
            'is_expired' => $request->expiry_date ? Carbon::parse($request->expiry_date)->isPast() : false,
            'created_by' => $user->id,
        ]);

        $batch->load(['inventory', 'location', 'creator']);

        Log::info('Inventory batch created', [
            'user_id' => $user->id,
            'batch_id' => $batch->id,
            'batch_number' => $batch->batch_number
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Inventory batch created successfully',
            'data' => [
                'batch' => $batch,
                'creator_info' => [
                    'id' => $user->id,
                    'name' => $user->full_name, // ✅ Changed
                    'email' => $user->email,
                    'role' => $user->role,
                ],
                'can_modify' => true // Creator always can modify their own batch
            ]
        ], 201);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: SHOW BATCH DETAILS (FULL VISIBILITY)
    // ═══════════════════════════════════════════════════════════
    public function show(string $id)
    {
        $user = Auth::user();

        // ✅ Allow only admin or coordinator
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized batch view attempt', [
                'user_id' => $user->id,
                'role' => $user->role,
                'batch_id' => $id
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to view batch details.'
            ], 403);
        }

        // ✅ Load batch with all relevant relationships
        $batch = InventoryBatch::with([
            'inventory',
            'location',
            'programBeneficiaryItems',
            'inventoryStocks',
            'creator'
        ])->findOrFail($id);

        // ✅ Get all attachments related to this batch
        $stockIds = InventoryStock::where('inventory_batch_id', $batch->id)
            ->pluck('id')
            ->toArray();

        $attachments = InventoryAttachment::whereIn('inventory_stock_id', $stockIds)->get();

        $batch->attachments = $attachments->map(function ($attachment) {
            $url = $attachment->url;
            if (!$url && $attachment->file_path) {
                $path = str_replace('storage/', '', $attachment->file_path);
                $url = Storage::url($path);
            }

            return [
                'id' => $attachment->id,
                'file_name' => $attachment->file_name,
                'file_path' => $attachment->file_path,
                'file_type' => $attachment->file_type,
                'url' => $url,
            ];
        })->values();

        // ✅ FIX: Changed from ->name to ->full_name
        $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';

        // ✅ Add creator info
        $batch->creator_info = $batch->creator ? [
            'id' => $batch->creator->id,
            'name' => $batch->creator->full_name, // ✅ Changed
            'email' => $batch->creator->email,
            'role' => $batch->creator->role,
        ] : null;

        // ✅ Add modification permission
        $batch->can_modify = ($user->role === 'admin') || 
                             ($batch->created_by === $user->id) ||
                             (InventoryStock::where('inventory_batch_id', $batch->id)
                                 ->where('transacted_by', $user->id)
                                 ->exists());

        Log::info('Batch details viewed', [
            'user_id' => $user->id,
            'role' => $user->role,
            'batch_id' => $id
        ]);

        return response()->json([
            'success' => true,
            'data' => $batch
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: UPDATE BATCH (Admin or Creator/Transactor)
    // ═══════════════════════════════════════════════════════════
    public function update(Request $request, string $id)
    {
        $user = Auth::user();
        
        // Allow admin OR coordinator
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized batch update attempt (role)', [
                'user_id' => $user->id,
                'role' => $user->role,
                'batch_id' => $id
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to update inventory batches.'
            ], 403);
        }

        $batch = InventoryBatch::findOrFail($id);

        // ✅ If coordinator, check if they created it OR transacted with it
        if ($user->role === 'coordinator') {
            $canModify = ($batch->created_by === $user->id) ||
                         InventoryStock::where('inventory_batch_id', $id)
                             ->where('transacted_by', $user->id)
                             ->exists();

            if (!$canModify) {
                Log::warning('Unauthorized batch update attempt (not creator/transactor)', [
                    'user_id' => $user->id,
                    'role' => $user->role,
                    'batch_id' => $id
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied. You can only update batches you created or transacted with.'
                ], 403);
            }
        }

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
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 422);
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

        if ($request->has('expiry_date')) {
            $updateData['is_expired'] = Carbon::parse($request->expiry_date)->isPast();
        }

        $batch->update($updateData);
        $batch->load(['inventory', 'location', 'creator']);

        Log::info('Inventory batch updated', [
            'user_id' => $user->id,
            'batch_id' => $id
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Inventory batch updated successfully',
            'data' => $batch
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: DELETE BATCH (Admin or Creator/Transactor)
    // ═══════════════════════════════════════════════════════════
    public function destroy(string $id)
    {
        $user = Auth::user();
        
        // Allow admin OR coordinator
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized batch deletion attempt (role)', [
                'user_id' => $user->id,
                'role' => $user->role,
                'batch_id' => $id
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Only administrators or coordinators can delete inventory batches.'
            ], 403);
        }

        $batch = InventoryBatch::findOrFail($id);

        // ✅ If coordinator, check if they created it OR transacted with it
        if ($user->role === 'coordinator') {
            $canModify = ($batch->created_by === $user->id) ||
                         InventoryStock::where('inventory_batch_id', $id)
                             ->where('transacted_by', $user->id)
                             ->exists();

            if (!$canModify) {
                Log::warning('Unauthorized batch deletion attempt (not creator/transactor)', [
                    'user_id' => $user->id,
                    'role' => $user->role,
                    'batch_id' => $id
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied. You can only delete batches you created or transacted with.'
                ], 403);
            }
        }

        // Check if batch has been used in distributions
        if ($batch->programBeneficiaryItems()->exists()) {
            Log::warning('Attempted to delete batch in use', [
                'user_id' => $user->id,
                'batch_id' => $id
            ]);
            
            return response()->json([
                'success' => false,
                'error' => 'Cannot delete batch that has been used in distributions.'
            ], 422);
        }

        $batch->delete();

        Log::info('Inventory batch deleted', [
            'user_id' => $user->id,
            'batch_id' => $id
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Inventory batch deleted successfully'
        ]);
    }

    // ═════════════════════════════════════════════════════════════
    //  ✅ SECURED: GET BATCHES BY INVENTORY (FULL VISIBILITY)
    // ═════════════════════════════════════════════════════════════
    public function getBatchesByInventory(string $inventoryId)
    {
        $user = Auth::user();
        
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized batch access attempt', [
                'user_id' => $user->id,
                'role' => $user->role,
                'inventory_id' => $inventoryId
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions.'
            ], 403);
        }

        $batches = InventoryBatch::with(['location', 'creator'])
            ->where('inventory_id', $inventoryId)
            ->notExpired()
            ->orderBy('expiry_date', 'asc')
            ->get();

        // ✅ FIX: Changed from ->name to ->full_name
        $batches->transform(function($batch) use ($user) {
            $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';
            
            $batch->can_modify = ($user->role === 'admin') || 
                                 ($batch->created_by === $user->id) ||
                                 (InventoryStock::where('inventory_batch_id', $batch->id)
                                     ->where('transacted_by', $user->id)
                                     ->exists());
            return $batch;
        });

        Log::info('Batches by inventory fetched', [
            'user_id' => $user->id,
            'inventory_id' => $inventoryId,
            'count' => $batches->count()
        ]);

        return response()->json([
            'success' => true,
            'data' => $batches
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: GET EXPIRED BATCHES (FULL VISIBILITY)
    // ═══════════════════════════════════════════════════════════
    public function getExpiredBatches()
    {
        $user = Auth::user();
        
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized expired batches access', [
                'user_id' => $user->id,
                'role' => $user->role
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions.'
            ], 403);
        }

        $batches = InventoryBatch::with(['inventory', 'location', 'creator'])
            ->expired()
            ->get();

        // ✅ FIX: Changed from ->name to ->full_name
        $batches->transform(function($batch) use ($user) {
            $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';
            
            $batch->can_modify = ($user->role === 'admin') || 
                                 ($batch->created_by === $user->id) ||
                                 (InventoryStock::where('inventory_batch_id', $batch->id)
                                     ->where('transacted_by', $user->id)
                                     ->exists());
            return $batch;
        });

        Log::info('Expired batches fetched', [
            'user_id' => $user->id,
            'count' => $batches->count()
        ]);

        return response()->json([
            'success' => true,
            'data' => $batches
        ]);
    }

    // ═════════════════════════════════════════════════════════════
    //  ✅ SECURED: GET NEAR EXPIRY BATCHES (FULL VISIBILITY)
    // ═════════════════════════════════════════════════════════════
    public function getNearExpiryBatches()
    {
        $user = Auth::user();
        
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized near expiry access', [
                'user_id' => $user->id,
                'role' => $user->role
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions.'
            ], 403);
        }

        $batches = InventoryBatch::with(['inventory', 'location', 'creator'])
            ->nearExpiry()
            ->get();

        // ✅ FIX: Changed from ->name to ->full_name
        $batches->transform(function($batch) use ($user) {
            $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';
            
            $batch->can_modify = ($user->role === 'admin') || 
                                 ($batch->created_by === $user->id) ||
                                 (InventoryStock::where('inventory_batch_id', $batch->id)
                                     ->where('transacted_by', $user->id)
                                     ->exists());
            return $batch;
        });

        Log::info('Near expiry batches fetched', [
            'user_id' => $user->id,
            'count' => $batches->count()
        ]);

        return response()->json([
            'success' => true,
            'data' => $batches
        ]);
    }
}