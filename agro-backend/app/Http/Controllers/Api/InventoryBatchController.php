<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InventoryBatch;
use App\Models\Inventory;
use App\Models\InventoryLocation;
use App\Models\InventoryStock;
use App\Models\InventoryStockAttachment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class InventoryBatchController extends Controller
{
    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: LIST INVENTORY BATCHES (FULL VISIBILITY)
    // ═══════════════════════════════════════════════════════════
    public function index(Request $request)
    {
        $user = Auth::user();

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

        // ✅ FIXED: Properly load attachments through inventoryStocks relationship
        $query = InventoryBatch::with([
            'inventory', 
            'location', 
            'creator',
            'inventoryStocks.attachments' // Load attachments through stocks
        ]);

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

        // === FORMAT ATTACHMENTS AND ADD METADATA ===
        $batches->getCollection()->transform(function ($batch) use ($user) {
            
            // ✅ FIXED: Properly collect ALL attachments from related stocks
            $attachments = collect();
            
            if ($batch->inventoryStocks) {
                foreach ($batch->inventoryStocks as $stock) {
                    if ($stock->attachments) {
                        foreach ($stock->attachments as $attachment) {
                            $attachments->push($attachment);
                        }
                    }
                }
            }

            // Debug log
            Log::info('Batch attachments collected', [
                'batch_id' => $batch->id,
                'batch_number' => $batch->batch_number,
                'stocks_count' => $batch->inventoryStocks ? $batch->inventoryStocks->count() : 0,
                'attachments_collected' => $attachments->count()
            ]);

            // Format attachments with full URLs
            $batch->attachments = $attachments->unique('id')->map(function ($attachment) {
                // Clean the path
                $cleanPath = $attachment->file_path;
                if (str_starts_with($cleanPath, 'storage/')) {
                    $cleanPath = substr($cleanPath, 8);
                }
                
                // Generate proper URL
                $url = null;
                if ($attachment->file_path) {
                    if (str_starts_with($attachment->file_path, 'http')) {
                        $url = $attachment->file_path;
                    } else {
                        $url = url('storage/' . $cleanPath);
                    }
                }

                return [
                    'id' => $attachment->id,
                    'file_name' => $attachment->file_name,
                    'file_path' => $attachment->file_path,
                    'file_type' => $attachment->file_type,
                    'url' => $url,
                    'file_size' => $attachment->file_size ?? null,
                    'file_size_formatted' => $attachment->file_size_formatted ?? null,
                    'exists' => $attachment->exists ?? false
                ];
            })->values()->toArray();

            // Add creator info
            $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';

            $batch->creator_info = $batch->creator ? [
                'id' => $batch->creator->id,
                'name' => $batch->creator->full_name,
                'email' => $batch->creator->email,
                'role' => $batch->creator->role,
            ] : null;

            // Add permission flag
            $batch->can_modify = ($user->role === 'admin') || 
                                 ($batch->created_by === $user->id) ||
                                 (InventoryStock::where('inventory_batch_id', $batch->id)
                                     ->where('transacted_by', $user->id)
                                     ->exists());

            // Add reference_number from initial stock transaction
            $initialStock = InventoryStock::where('inventory_batch_id', $batch->id)
                ->where('movement_type', 'stock_in')
                ->orderBy('id', 'asc')
                ->first();
            $batch->reference_number = $initialStock->reference_number ?? null;
            $batch->initial_reference_number = $initialStock->reference_number ?? null;

            // Remove the inventoryStocks from response to keep it clean
            unset($batch->inventoryStocks);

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
            'reference_number' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();
        
        try {
            // 1️⃣ Create batch FIRST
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

            // 2️⃣ Create stock-in record WITH inventory_batch_id! ✅
            $stockIn = InventoryStock::create([
                'inventory_id' => $batch->inventory_id,
                'inventory_batch_id' => $batch->id,
                'quantity' => $request->current_balance,
                'movement_type' => 'stock_in',
                'transaction_type' => $request->source ? 'grant' : 'purchase',
                'unit_cost' => $request->unit_cost,
                'total_value' => $request->current_balance * $request->unit_cost,
                'running_balance' => $request->current_balance,
                'source' => $request->source,
                'reference_number' => $request->reference_number, 
                'transaction_date' => $request->date_received,
                'expiry_date' => $request->expiry_date,
                'remarks' => $request->remarks,
                'status' => 'approved',
                'is_verified' => true,
                'transacted_by' => $user->id,
                'occurred_at' => now(),
            ]);

            DB::commit();

            // Load relationships with attachments
            $batch->load([
                'inventory', 
                'location', 
                'creator',
                'inventoryStocks.attachments'
            ]);

            // Format attachments
            $attachments = collect();
            if ($batch->inventoryStocks) {
                foreach ($batch->inventoryStocks as $stock) {
                    if ($stock->attachments) {
                        foreach ($stock->attachments as $attachment) {
                            $attachments->push($attachment);
                        }
                    }
                }
            }

            $batch->attachments = $attachments->unique('id')->map(function ($attachment) {
                $cleanPath = str_replace('storage/', '', $attachment->file_path ?? '');
                return [
                    'id' => $attachment->id,
                    'file_name' => $attachment->file_name,
                    'file_path' => $attachment->file_path,
                    'file_type' => $attachment->file_type,
                    'url' => $attachment->file_path ? url('storage/' . $cleanPath) : null,
                ];
            })->values()->toArray();

            unset($batch->inventoryStocks);

            Log::info('Inventory batch created', [
                'user_id' => $user->id,
                'batch_id' => $batch->id,
                'stock_id' => $stockIn->id
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Inventory batch created successfully',
                'data' => [
                    'batch' => $batch,
                    'stock_id' => $stockIn->id, // ✅ Return stock ID for attachment upload
                    'creator_info' => [
                        'id' => $user->id,
                        'name' => $user->full_name,
                        'email' => $user->email,
                        'role' => $user->role,
                    ],
                    'can_modify' => true
                ]
            ], 201);
            
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to create batch', ['error' => $e->getMessage()]);
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to create inventory batch',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: SHOW BATCH DETAILS (FULL VISIBILITY)
    // ═══════════════════════════════════════════════════════════
    public function show(string $id)
    {
        $user = Auth::user();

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

        $batch = InventoryBatch::with([
            'inventory',
            'location',
            'programItemBatches',
            'inventoryStocks.attachments',
            'creator'
        ])->findOrFail($id);

        // Collect attachments
        $attachments = collect();
        if ($batch->inventoryStocks) {
            foreach ($batch->inventoryStocks as $stock) {
                if ($stock->attachments) {
                    foreach ($stock->attachments as $attachment) {
                        $attachments->push($attachment);
                    }
                }
            }
        }

        // Format attachments
        $batch->attachments = $attachments->unique('id')->map(function ($attachment) {
            $cleanPath = str_replace('storage/', '', $attachment->file_path ?? '');
            return [
                'id' => $attachment->id,
                'file_name' => $attachment->file_name,
                'file_path' => $attachment->file_path,
                'file_type' => $attachment->file_type,
                'url' => $attachment->file_path ? url('storage/' . $cleanPath) : null,
            ];
        })->values();

        $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';

        $batch->creator_info = $batch->creator ? [
            'id' => $batch->creator->id,
            'name' => $batch->creator->full_name,
            'email' => $batch->creator->email,
            'role' => $batch->creator->role,
        ] : null;

        $batch->can_modify = ($user->role === 'admin') || 
                             ($batch->created_by === $user->id) ||
                             (InventoryStock::where('inventory_batch_id', $batch->id)
                                 ->where('transacted_by', $user->id)
                                 ->exists());

        unset($batch->inventoryStocks);

        Log::info('Batch details viewed', [
            'user_id' => $user->id,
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
        
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized batch update attempt', [
                'user_id' => $user->id,
                'batch_id' => $id
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to update inventory batches.'
            ], 403);
        }

        $batch = InventoryBatch::findOrFail($id);

        if ($user->role === 'coordinator') {
            $canModify = ($batch->created_by === $user->id) ||
                         InventoryStock::where('inventory_batch_id', $id)
                             ->where('transacted_by', $user->id)
                             ->exists();

            if (!$canModify) {
                Log::warning('Unauthorized batch update attempt', [
                    'user_id' => $user->id,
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
        
        $batch->load([
            'inventory', 
            'location', 
            'creator',
            'inventoryStocks.attachments'
        ]);

        // Format attachments
        $attachments = collect();
        if ($batch->inventoryStocks) {
            foreach ($batch->inventoryStocks as $stock) {
                if ($stock->attachments) {
                    foreach ($stock->attachments as $attachment) {
                        $attachments->push($attachment);
                    }
                }
            }
        }

        $batch->attachments = $attachments->unique('id')->map(function ($attachment) {
            $cleanPath = str_replace('storage/', '', $attachment->file_path ?? '');
            return [
                'id' => $attachment->id,
                'file_name' => $attachment->file_name,
                'file_path' => $attachment->file_path,
                'file_type' => $attachment->file_type,
                'url' => $attachment->file_path ? url('storage/' . $cleanPath) : null,
            ];
        })->values()->toArray();

        unset($batch->inventoryStocks);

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
        
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized batch deletion attempt', [
                'user_id' => $user->id,
                'batch_id' => $id
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Only administrators or coordinators can delete inventory batches.'
            ], 403);
        }

        $batch = InventoryBatch::findOrFail($id);

        if ($user->role === 'coordinator') {
            $canModify = ($batch->created_by === $user->id) ||
                         InventoryStock::where('inventory_batch_id', $id)
                             ->where('transacted_by', $user->id)
                             ->exists();

            if (!$canModify) {
                Log::warning('Unauthorized batch deletion attempt', [
                    'user_id' => $user->id,
                    'batch_id' => $id
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied. You can only delete batches you created or transacted with.'
                ], 403);
            }
        }

        if ($batch->programItemBatches()->exists()) {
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
                'inventory_id' => $inventoryId
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions.'
            ], 403);
        }

        $batches = InventoryBatch::with([
            'location', 
            'creator',
            'inventoryStocks.attachments'
        ])
            ->where('inventory_id', $inventoryId)
            ->notExpired()
            ->orderBy('expiry_date', 'asc')
            ->get();

        $batches->transform(function($batch) use ($user) {
            $attachments = collect();
            
            if ($batch->inventoryStocks) {
                foreach ($batch->inventoryStocks as $stock) {
                    if ($stock->attachments) {
                        foreach ($stock->attachments as $attachment) {
                            $attachments->push($attachment);
                        }
                    }
                }
            }

            $batch->attachments = $attachments->unique('id')->map(function ($attachment) {
                $cleanPath = str_replace('storage/', '', $attachment->file_path ?? '');
                return [
                    'id' => $attachment->id,
                    'file_name' => $attachment->file_name,
                    'file_path' => $attachment->file_path,
                    'file_type' => $attachment->file_type,
                    'url' => $attachment->file_path ? url('storage/' . $cleanPath) : null,
                ];
            })->values()->toArray();

            $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';
            
            $batch->can_modify = ($user->role === 'admin') || 
                                 ($batch->created_by === $user->id) ||
                                 (InventoryStock::where('inventory_batch_id', $batch->id)
                                     ->where('transacted_by', $user->id)
                                     ->exists());
            
            unset($batch->inventoryStocks);
            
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

        $batches = InventoryBatch::with([
            'inventory', 
            'location', 
            'creator',
            'inventoryStocks.attachments'
        ])
            ->expired()
            ->get();

        $batches->transform(function($batch) use ($user) {
            $attachments = collect();
            
            if ($batch->inventoryStocks) {
                foreach ($batch->inventoryStocks as $stock) {
                    if ($stock->attachments) {
                        foreach ($stock->attachments as $attachment) {
                            $attachments->push($attachment);
                        }
                    }
                }
            }

            $batch->attachments = $attachments->unique('id')->map(function ($attachment) {
                $cleanPath = str_replace('storage/', '', $attachment->file_path ?? '');
                return [
                    'id' => $attachment->id,
                    'file_name' => $attachment->file_name,
                    'file_path' => $attachment->file_path,
                    'file_type' => $attachment->file_type,
                    'url' => $attachment->file_path ? url('storage/' . $cleanPath) : null,
                ];
            })->values()->toArray();

            $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';
            
            $batch->can_modify = ($user->role === 'admin') || 
                                 ($batch->created_by === $user->id) ||
                                 (InventoryStock::where('inventory_batch_id', $batch->id)
                                     ->where('transacted_by', $user->id)
                                     ->exists());
            
            unset($batch->inventoryStocks);
            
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

        $batches = InventoryBatch::with([
            'inventory', 
            'location', 
            'creator',
            'inventoryStocks.attachments'
        ])
            ->nearExpiry()
            ->get();

        $batches->transform(function($batch) use ($user) {
            $attachments = collect();
            
            if ($batch->inventoryStocks) {
                foreach ($batch->inventoryStocks as $stock) {
                    if ($stock->attachments) {
                        foreach ($stock->attachments as $attachment) {
                            $attachments->push($attachment);
                        }
                    }
                }
            }

            $batch->attachments = $attachments->unique('id')->map(function ($attachment) {
                $cleanPath = str_replace('storage/', '', $attachment->file_path ?? '');
                return [
                    'id' => $attachment->id,
                    'file_name' => $attachment->file_name,
                    'file_path' => $attachment->file_path,
                    'file_type' => $attachment->file_type,
                    'url' => $attachment->file_path ? url('storage/' . $cleanPath) : null,
                ];
            })->values()->toArray();

            $batch->created_by_name = $batch->creator ? $batch->creator->full_name : 'Unknown';
            
            $batch->can_modify = ($user->role === 'admin') || 
                                 ($batch->created_by === $user->id) ||
                                 (InventoryStock::where('inventory_batch_id', $batch->id)
                                     ->where('transacted_by', $user->id)
                                     ->exists());
            
            unset($batch->inventoryStocks);
            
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