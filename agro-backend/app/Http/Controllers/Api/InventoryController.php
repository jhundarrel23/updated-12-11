<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Inventory;
use App\Models\InventoryStock;
use App\Models\InventoryBatch;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;

class InventoryController extends Controller
{
    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: LIST ALL INVENTORIES
    //  Only authenticated users with inventory access
    // ═══════════════════════════════════════════════════════════
    public function index()
    {
        $user = Auth::user();
        
        // ✅ SECURITY: Check user role authorization
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized inventory access attempt', [
                'user_id' => $user->id,
                'role' => $user->role
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to view inventory.'
            ], 403);
        }

        // ✅ LOAD BATCHES WITH LOCATION
        $inventories = Inventory::with([
            'batches' => function($query) {
                $query->where('current_balance', '>', 0)
                      ->where('is_expired', false)
                      ->orderBy('expiry_date', 'asc')
                      ->orderBy('date_received', 'asc');
            },
            'batches.location:id,name'
        ])->get();
        
        // Calculate stock for each inventory item
        $inventoriesWithStock = $inventories->map(function ($inventory) {
            $lastStock = InventoryStock::where('inventory_id', $inventory->id)
                ->where('status', 'approved')
                ->where('is_verified', true)
                ->latest('id')
                ->first();
            
            $onHand = 0;
            
            if ($lastStock && isset($lastStock->running_balance) && $lastStock->running_balance !== null) {
                $onHand = (float) $lastStock->running_balance;
            } else {
                $stockIn = InventoryStock::where('inventory_id', $inventory->id)
                    ->where('movement_type', 'stock_in')
                    ->where('status', 'approved')
                    ->where('is_verified', true)
                    ->sum('quantity') ?? 0;
                
                $stockOut = InventoryStock::where('inventory_id', $inventory->id)
                    ->whereIn('movement_type', ['stock_out', 'distribution'])
                    ->where('status', 'approved')
                    ->where('is_verified', true)
                    ->sum('quantity') ?? 0;
                
                $onHand = (float) ($stockIn - $stockOut);
                
                if ($onHand == 0) {
                    $batchSum = InventoryBatch::where('inventory_id', $inventory->id)
                        ->where('is_expired', false)
                        ->sum('current_balance');
                    $onHand = (float) $batchSum;
                }
            }
            
            // Calculate reserved stock from pending programs
            $reserved = DB::table('program_beneficiary_items as items')
                ->join('program_beneficiaries as b', 'items.program_beneficiary_id', '=', 'b.id')
                ->join('subsidy_programs as p', 'b.subsidy_program_id', '=', 'p.id')
                ->where('items.inventory_id', $inventory->id)
                ->whereIn('p.approval_status', ['pending', 'approved'])
                ->whereIn('p.status', ['pending', 'ongoing'])
                ->sum('items.quantity');
            
            $available = max(0, $onHand - $reserved);
            
            // Calculate total value from batches
            $batchValue = InventoryBatch::where('inventory_id', $inventory->id)
                ->where('is_expired', false)
                ->selectRaw('SUM(current_balance * unit_cost) as total')
                ->value('total') ?? 0;
            
            // ✅ FORMAT BATCHES DATA
            $formattedBatches = $inventory->batches->map(function($batch) {
                return [
                    'id' => $batch->id,
                    'batch_number' => $batch->batch_number,
                    'current_balance' => (float) $batch->current_balance,
                    'unit_cost' => (float) $batch->unit_cost,
                    'expiry_date' => $batch->expiry_date,
                    'date_received' => $batch->date_received,
                    'is_expired' => $batch->is_expired,
                    'source' => $batch->source,
                    'inventory_location_id' => $batch->inventory_location_id,
                    'location' => [
                        'id' => $batch->location->id ?? null,
                        'name' => $batch->location->name ?? 'Unknown'
                    ]
                ];
            });
            
            return [
                'id' => $inventory->id,
                'item_name' => $inventory->item_name,
                'item_code' => $inventory->item_code,
                'unit_of_measure' => $inventory->unit_of_measure,
                'item_type' => $inventory->item_type,
                'category' => $inventory->category,
                'is_trackable_stock' => $inventory->is_trackable_stock,
                'description' => $inventory->description,
                
                'available' => (float) $available,
                'available_stock' => (float) $available,
                'current_stock' => (float) $onHand,
                'on_hand' => (float) $onHand,
                'reserved' => (float) $reserved,
                'total_value' => $batchValue > 0 ? (float) $batchValue : ($inventory->total_value ?? 0),
                
                'batch_count' => $formattedBatches->count(),
                'batches' => $formattedBatches,
                
                'created_at' => $inventory->created_at,
                'updated_at' => $inventory->updated_at,
            ];
        });
        
        Log::info('Inventories fetched', [
            'user_id' => $user->id,
            'role' => $user->role,
            'count' => $inventoriesWithStock->count()
        ]);
        
        return response()->json([
            'success' => true,
            'data' => $inventoriesWithStock
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: SHOW SINGLE INVENTORY
    // ═══════════════════════════════════════════════════════════
    public function show($id)
    {
        $user = Auth::user();
        
        // ✅ SECURITY: Check user role authorization
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized inventory view attempt', [
                'user_id' => $user->id,
                'role' => $user->role,
                'inventory_id' => $id
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to view inventory details.'
            ], 403);
        }

        $inventory = Inventory::with([
            'batches' => function($query) {
                $query->where('current_balance', '>', 0)
                      ->where('is_expired', false)
                      ->orderBy('expiry_date', 'asc')
                      ->orderBy('date_received', 'asc');
            },
            'batches.location:id,name'
        ])->findOrFail($id);
        
        $lastStock = InventoryStock::where('inventory_id', $inventory->id)
            ->where('status', 'approved')
            ->where('is_verified', true)
            ->latest('id')
            ->first();
        
        $onHand = 0;
        if ($lastStock && isset($lastStock->running_balance) && $lastStock->running_balance !== null) {
            $onHand = (float) $lastStock->running_balance;
        } else {
            $stockIn = InventoryStock::where('inventory_id', $inventory->id)
                ->where('movement_type', 'stock_in')
                ->where('status', 'approved')
                ->where('is_verified', true)
                ->sum('quantity') ?? 0;
            
            $stockOut = InventoryStock::where('inventory_id', $inventory->id)
                ->whereIn('movement_type', ['stock_out', 'distribution'])
                ->where('status', 'approved')
                ->where('is_verified', true)
                ->sum('quantity') ?? 0;
            
            $onHand = (float) ($stockIn - $stockOut);
            
            if ($onHand == 0) {
                $batchSum = InventoryBatch::where('inventory_id', $inventory->id)
                    ->where('is_expired', false)
                    ->sum('current_balance');
                $onHand = (float) $batchSum;
            }
        }
        
        $reserved = DB::table('program_beneficiary_items as items')
            ->join('program_beneficiaries as b', 'items.program_beneficiary_id', '=', 'b.id')
            ->join('subsidy_programs as p', 'b.subsidy_program_id', '=', 'p.id')
            ->where('items.inventory_id', $inventory->id)
            ->whereIn('p.approval_status', ['pending', 'approved'])
            ->whereIn('p.status', ['pending', 'ongoing'])
            ->sum('items.quantity');
        
        $available = max(0, $onHand - $reserved);
        
        $batchValue = InventoryBatch::where('inventory_id', $inventory->id)
            ->where('is_expired', false)
            ->selectRaw('SUM(current_balance * unit_cost) as total')
            ->value('total') ?? 0;
        
        $formattedBatches = $inventory->batches->map(function($batch) {
            return [
                'id' => $batch->id,
                'batch_number' => $batch->batch_number,
                'current_balance' => (float) $batch->current_balance,
                'unit_cost' => (float) $batch->unit_cost,
                'expiry_date' => $batch->expiry_date,
                'date_received' => $batch->date_received,
                'is_expired' => $batch->is_expired,
                'source' => $batch->source,
                'inventory_location_id' => $batch->inventory_location_id,
                'location' => [
                    'id' => $batch->location->id ?? null,
                    'name' => $batch->location->name ?? 'Unknown'
                ]
            ];
        });

        Log::info('Inventory details viewed', [
            'user_id' => $user->id,
            'role' => $user->role,
            'inventory_id' => $id
        ]);
        
        return response()->json([
            'success' => true,
            'data' => [
                'id' => $inventory->id,
                'item_name' => $inventory->item_name,
                'item_code' => $inventory->item_code,
                'unit_of_measure' => $inventory->unit_of_measure,
                'item_type' => $inventory->item_type,
                'category' => $inventory->category,
                'is_trackable_stock' => $inventory->is_trackable_stock,
                'description' => $inventory->description,
                
                'available' => (float) $available,
                'available_stock' => (float) $available,
                'current_stock' => (float) $onHand,
                'on_hand' => (float) $onHand,
                'reserved' => (float) $reserved,
                'total_value' => $batchValue > 0 ? (float) $batchValue : ($inventory->total_value ?? 0),
                
                'batch_count' => $formattedBatches->count(),
                'batches' => $formattedBatches,
                
                'created_at' => $inventory->created_at,
                'updated_at' => $inventory->updated_at,
            ]
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: CREATE INVENTORY (Admin & Coordinator)
    // ═══════════════════════════════════════════════════════════
    public function store(Request $request)
    {
        $user = Auth::user();
        
        // ✅ SECURITY: Only admins and coordinators can create inventory items
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized inventory creation attempt', [
                'user_id' => $user->id,
                'role' => $user->role
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to create inventory items.'
            ], 403);
        }

        $data = $request->validate([
            'item_name' => 'required|string|max:255',
            'item_code' => 'nullable|string|max:100|unique:inventories,item_code',
            'unit_of_measure' => 'required|string|max:50',
            'item_type' => 'nullable|string|max:100',
            'category' => 'nullable|string|max:100',
            'is_trackable_stock' => 'boolean',
            'total_value' => 'nullable|numeric',
            'description' => 'nullable|string',
        ]);
        
        $inventory = Inventory::create($data);

        Log::info('Inventory item created', [
            'user_id' => $user->id,
            'role' => $user->role,
            'inventory_id' => $inventory->id,
            'item_name' => $inventory->item_name
        ]);
        
        return response()->json([
            'success' => true,
            'message' => 'Inventory item created successfully',
            'data' => $inventory
        ], 201);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: UPDATE INVENTORY (Admin & Coordinator)
    // ═══════════════════════════════════════════════════════════
    public function update(Request $request, $id)
    {
        $user = Auth::user();
        
        // ✅ SECURITY: Only admins and coordinators can update inventory items
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized inventory update attempt', [
                'user_id' => $user->id,
                'role' => $user->role,
                'inventory_id' => $id
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to update inventory items.'
            ], 403);
        }

        $inventory = Inventory::findOrFail($id);
        
        $data = $request->validate([
            'item_name' => 'sometimes|required|string|max:255',
            'item_code' => 'nullable|string|max:100|unique:inventories,item_code,'.$id,
            'unit_of_measure' => 'sometimes|required|string|max:50',
            'item_type' => 'nullable|string|max:100',
            'category' => 'nullable|string|max:100',
            'is_trackable_stock' => 'boolean',
            'total_value' => 'nullable|numeric',
            'description' => 'nullable|string',
        ]);
        
        $inventory->update($data);
        
        $inventory->load([
            'batches' => function($query) {
                $query->where('current_balance', '>', 0)
                      ->where('is_expired', false);
            },
            'batches.location'
        ]);

        Log::info('Inventory item updated', [
            'user_id' => $user->id,
            'role' => $user->role,
            'inventory_id' => $id
        ]);
        
        return response()->json([
            'success' => true,
            'message' => 'Inventory item updated successfully',
            'data' => $inventory
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SECURED: DELETE INVENTORY (Admin & Coordinator)
    // ═══════════════════════════════════════════════════════════
    public function destroy($id)
    {
        $user = Auth::user();
        
        // ✅ SECURITY: Only admins and coordinators can delete inventory items
        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized inventory deletion attempt', [
                'user_id' => $user->id,
                'role' => $user->role,
                'inventory_id' => $id
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to delete inventory items.'
            ], 403);
        }

        $inventory = Inventory::findOrFail($id);
        
        // Check if has batches with stock
        $hasBatches = InventoryBatch::where('inventory_id', $id)
            ->where('current_balance', '>', 0)
            ->exists();
        
        if ($hasBatches) {
            Log::warning('Attempted to delete inventory with active batches', [
                'user_id' => $user->id,
                'role' => $user->role,
                'inventory_id' => $id
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete inventory with active batches'
            ], 422);
        }
        
        $inventory->delete();

        Log::info('Inventory item deleted', [
            'user_id' => $user->id,
            'role' => $user->role,
            'inventory_id' => $id
        ]);
        
        return response()->json([
            'success' => true,
            'message' => 'Inventory item deleted successfully'
        ]);
    }
}