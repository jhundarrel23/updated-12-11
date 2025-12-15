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
    //  ✅ FIXED: LIST ALL INVENTORIES
    //  Only authenticated users with inventory access
    // ═══════════════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════════════
//  ✅ FIXED: LIST ALL INVENTORIES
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

    // ✅ LOAD ALL BATCHES (including zero balance to see reservations)
    $inventories = Inventory::with([
        'batches' => function($query) {
            $query->where('is_expired', false)
                  ->orderBy('expiry_date', 'asc')
                  ->orderBy('date_received', 'asc');
        },
        'batches.location:id,name,location_type,address'
    ])->get();
    
    // Calculate stock for each inventory item
    $inventoriesWithStock = $inventories->map(function ($inventory) {
        // ✅ FIX: Calculate on_hand from latest inventory_stocks running_balance for each batch
        $onHand = DB::table('inventory_stocks as s')
            ->join('inventory_batches as b', 's.inventory_batch_id', '=', 'b.id')
            ->where('b.inventory_id', $inventory->id)
            ->where('b.is_expired', false)
            ->where('s.status', 'approved')
            ->whereIn('s.id', function($query) {
                $query->select(DB::raw('MAX(id)'))
                      ->from('inventory_stocks')
                      ->groupBy('inventory_batch_id');
            })
            ->sum('s.running_balance');
        
        $onHand = (float) ($onHand ?? 0);
        
        // ✅ FALLBACK: If no stock movements exist, use batch current_balance
        if ($onHand == 0) {
            $batchSum = InventoryBatch::where('inventory_id', $inventory->id)
                ->where('is_expired', false)
                ->sum('current_balance');
            
            $onHand = (float) ($batchSum ?? 0);
        }
        
        // ✅ Calculate reserved stock from pending/ongoing programs
        $reserved = DB::table('program_beneficiary_items as items')
            ->join('program_beneficiaries as b', 'items.program_beneficiary_id', '=', 'b.id')
            ->join('subsidy_programs as p', 'b.subsidy_program_id', '=', 'p.id')
            ->where('items.inventory_id', $inventory->id)
            ->whereIn('items.status', ['pending', 'out_for_delivery'])
            ->whereIn('p.approval_status', ['pending', 'approved'])
            ->whereIn('p.status', ['pending', 'ongoing'])
            ->sum('items.quantity');
        
        $reserved = (float) ($reserved ?? 0);
        
        // ✅ Available = On Hand - Reserved (cannot be negative)
        $available = max(0, $onHand - $reserved);
        
        // ✅ Calculate total value from batches with latest running balance
        $batchValue = DB::table('inventory_stocks as s')
            ->join('inventory_batches as b', 's.inventory_batch_id', '=', 'b.id')
            ->where('b.inventory_id', $inventory->id)
            ->where('b.is_expired', false)
            ->where('s.status', 'approved')
            ->whereIn('s.id', function($query) {
                $query->select(DB::raw('MAX(id)'))
                      ->from('inventory_stocks')
                      ->groupBy('inventory_batch_id');
            })
            ->selectRaw('SUM(s.running_balance * b.unit_cost) as total_value')
            ->value('total_value');
        
        $batchValue = (float) ($batchValue ?? 0);
        
        // ✅ FORMAT BATCHES DATA with actual running balance
            $formattedBatches = $inventory->batches->map(function($batch) {
            // Get latest running balance for this batch
            $latestStock = DB::table('inventory_stocks')
                ->where('inventory_batch_id', $batch->id)
                ->where('status', 'approved')
                ->orderBy('id', 'desc')
                ->first();
            
            $actualBalance = $latestStock ? (float) $latestStock->running_balance : (float) $batch->current_balance;
            
            return [
                'id' => $batch->id,
                'batch_number' => $batch->batch_number,
                'current_balance' => $actualBalance,
                'unit_cost' => (float) $batch->unit_cost,
                'expiry_date' => $batch->expiry_date,
                'date_received' => $batch->date_received,
                'is_expired' => $batch->is_expired,
                'source' => $batch->source,
                'inventory_location_id' => $batch->inventory_location_id,
                'location' => [
                    'id' => $batch->location->id ?? null,
                    'name' => $batch->location->name ?? 'Unknown',
                    'type' => $batch->location->location_type ?? null,
                    'address' => $batch->location->address ?? null,
                ]
            ];
        });
        
        $primaryLocation = $formattedBatches->first(function ($batch) {
            return ($batch['current_balance'] ?? 0) > 0;
        }) ?? $formattedBatches->first();
        $primaryLocationData = $primaryLocation['location'] ?? null;
        
        return [
            'id' => $inventory->id,
            'item_name' => $inventory->item_name,
            'item_code' => $inventory->item_code,
            'unit_of_measure' => $inventory->unit_of_measure,
            'item_type' => $inventory->item_type,
            'category' => $inventory->category,
            'is_trackable_stock' => $inventory->is_trackable_stock,
            'description' => $inventory->description,
            'location_name' => $primaryLocationData['name'] ?? null,
            'location_type' => $primaryLocationData['type'] ?? null,
            'location_address' => $primaryLocationData['address'] ?? null,
            'primary_location' => $primaryLocation,
            
            'available' => (float) $available,
            'available_stock' => (float) $available,
            'current_stock' => (float) $onHand,
            'on_hand' => (float) $onHand,
            'reserved' => (float) $reserved,
            'total_value' => $batchValue,
            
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
//  ✅ FIXED: SHOW SINGLE INVENTORY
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
            $query->where('is_expired', false)
                  ->orderBy('expiry_date', 'asc')
                  ->orderBy('date_received', 'asc');
        },
        'batches.location:id,name,location_type,address'
    ])->findOrFail($id);
    
    // ✅ FIX: Calculate on_hand from latest inventory_stocks running_balance for each batch
    $onHand = DB::table('inventory_stocks as s')
        ->join('inventory_batches as b', 's.inventory_batch_id', '=', 'b.id')
        ->where('b.inventory_id', $inventory->id)
        ->where('b.is_expired', false)
        ->where('s.status', 'approved')
        ->whereIn('s.id', function($query) {
            $query->select(DB::raw('MAX(id)'))
                  ->from('inventory_stocks')
                  ->groupBy('inventory_batch_id');
        })
        ->sum('s.running_balance');
    
    $onHand = (float) ($onHand ?? 0);
    
    // ✅ FALLBACK: If no stock movements exist, use batch current_balance
    if ($onHand == 0) {
        $batchSum = InventoryBatch::where('inventory_id', $inventory->id)
            ->where('is_expired', false)
            ->sum('current_balance');
        
        $onHand = (float) ($batchSum ?? 0);
    }
    
    // ✅ Calculate reserved stock from pending/ongoing programs
    $reserved = DB::table('program_beneficiary_items as items')
        ->join('program_beneficiaries as b', 'items.program_beneficiary_id', '=', 'b.id')
        ->join('subsidy_programs as p', 'b.subsidy_program_id', '=', 'p.id')
        ->where('items.inventory_id', $inventory->id)
        ->whereIn('items.status', ['pending', 'out_for_delivery'])
        ->whereIn('p.approval_status', ['pending', 'approved'])
        ->whereIn('p.status', ['pending', 'ongoing'])
        ->sum('items.quantity');
    
    $reserved = (float) ($reserved ?? 0);
    
    // ✅ Available = On Hand - Reserved (cannot be negative)
    $available = max(0, $onHand - $reserved);
    
    // ✅ Calculate total value from batches with latest running balance
    $batchValue = DB::table('inventory_stocks as s')
        ->join('inventory_batches as b', 's.inventory_batch_id', '=', 'b.id')
        ->where('b.inventory_id', $inventory->id)
        ->where('b.is_expired', false)
        ->where('s.status', 'approved')
        ->whereIn('s.id', function($query) {
            $query->select(DB::raw('MAX(id)'))
                  ->from('inventory_stocks')
                  ->groupBy('inventory_batch_id');
        })
        ->selectRaw('SUM(s.running_balance * b.unit_cost) as total_value')
        ->value('total_value');
    
    $batchValue = (float) ($batchValue ?? 0);
    
    // ✅ FORMAT BATCHES DATA with actual running balance
            $formattedBatches = $inventory->batches->map(function($batch) {
        // Get latest running balance for this batch
        $latestStock = DB::table('inventory_stocks')
            ->where('inventory_batch_id', $batch->id)
            ->where('status', 'approved')
            ->orderBy('id', 'desc')
            ->first();
        
        $actualBalance = $latestStock ? (float) $latestStock->running_balance : (float) $batch->current_balance;
        
        return [
            'id' => $batch->id,
            'batch_number' => $batch->batch_number,
            'current_balance' => $actualBalance,
            'unit_cost' => (float) $batch->unit_cost,
            'expiry_date' => $batch->expiry_date,
            'date_received' => $batch->date_received,
            'is_expired' => $batch->is_expired,
            'source' => $batch->source,
            'inventory_location_id' => $batch->inventory_location_id,
            'location' => [
                'id' => $batch->location->id ?? null,
                    'name' => $batch->location->name ?? 'Unknown',
                    'type' => $batch->location->location_type ?? null,
                    'address' => $batch->location->address ?? null,
            ]
        ];
    });

    $primaryLocation = $formattedBatches->first(function ($batch) {
        return ($batch['current_balance'] ?? 0) > 0;
    }) ?? $formattedBatches->first();
    $primaryLocationData = $primaryLocation['location'] ?? null;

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
            'location_name' => $primaryLocationData['name'] ?? null,
            'location_type' => $primaryLocationData['type'] ?? null,
            'location_address' => $primaryLocationData['address'] ?? null,
            'primary_location' => $primaryLocation,
            
            'available' => (float) $available,
            'available_stock' => (float) $available,
            'current_stock' => (float) $onHand,
            'on_hand' => (float) $onHand,
            'reserved' => (float) $reserved,
            'total_value' => $batchValue,
            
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

    /**
     * Get reservation details for a specific inventory item
     */
    public function getReservations($id)
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized reservation details access', [
                'user_id' => $user->id,
                'role' => $user->role,
                'inventory_id' => $id
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions.'
            ], 403);
        }

        try {
            $inventory = Inventory::findOrFail($id);

            Log::info('🔍 Starting reservation query', [
                'inventory_id' => $id,
                'inventory_name' => $inventory->inventory_name ?? $inventory->item_name
            ]);

            $reservationsByBatch = DB::table('program_item_batches as pib')
                ->join('program_beneficiary_items as items', 'pib.program_beneficiary_item_id', '=', 'items.id')
                ->join('program_beneficiaries as pb', 'items.program_beneficiary_id', '=', 'pb.id')
                ->join('subsidy_programs as p', 'pb.subsidy_program_id', '=', 'p.id')
                ->join('inventory_batches as ib', 'pib.inventory_batch_id', '=', 'ib.id')
                ->join('inventory_locations as loc', 'ib.inventory_location_id', '=', 'loc.id')
                ->leftJoin('beneficiary_details as bd', 'pb.beneficiary_id', '=', 'bd.id')
                ->leftJoin('users as u', 'bd.user_id', '=', 'u.id')
                ->where('items.inventory_id', $id)
                ->where('items.status', '!=', 'distributed')
                ->where('items.status', '!=', 'cancelled')
                ->whereIn('p.approval_status', ['pending', 'approved'])
                ->whereIn('p.status', ['pending', 'ongoing'])
                ->whereNull('pib.deleted_at')
                ->select(
                    DB::raw('CAST(ib.id AS UNSIGNED) as batch_id'),
                    'ib.batch_number',
                    DB::raw('CAST(ib.current_balance AS DECIMAL(12,2)) as current_balance'),
                    'loc.name as location_name',
                    DB::raw('CAST(p.id AS UNSIGNED) as program_id'),
                    'p.title as program_title',
                    'p.barangay as program_barangay',
                    'p.status as program_status',
                    'p.approval_status as program_approval_status',
                    DB::raw('CAST(pb.beneficiary_id AS UNSIGNED) as beneficiary_id'),
                    DB::raw("COALESCE(CONCAT(COALESCE(u.fname, ''), ' ', COALESCE(u.mname, ''), ' ', COALESCE(u.lname, '')), 'Unknown Beneficiary') as beneficiary_name"),
                    DB::raw("COALESCE(bd.rsbsa_number, 'N/A') as rsbsa_number"),
                    DB::raw("COALESCE(bd.barangay, 'Unknown') as beneficiary_barangay"),
                    DB::raw("COALESCE(bd.contact_number, 'N/A') as contact_number"),
                    DB::raw('CAST(items.id AS UNSIGNED) as item_id'),
                    'items.status as item_status',
                    'items.distributed_at',
                    DB::raw('CAST(items.attempt_count AS UNSIGNED) as attempt_count'),
                    DB::raw('CAST(pib.quantity AS DECIMAL(12,2)) as quantity'),
                    'pib.created_at as allocated_at'
                )
                ->orderBy('ib.batch_number')
                ->orderBy('p.title')
                ->orderBy('beneficiary_name')
                ->get();

            $grouped = $reservationsByBatch->groupBy('batch_id')->map(function ($allocations, $batchId) {
                $firstAlloc = $allocations->first();

                return [
                    'batch_id' => (int) $batchId,
                    'batch_number' => $firstAlloc->batch_number,
                    'location' => $firstAlloc->location_name,
                    'current_balance' => (float) $firstAlloc->current_balance,
                    'total_reserved' => (float) $allocations->sum('quantity'),
                    'programs' => $allocations->groupBy('program_id')->map(function ($programAllocs, $programId) {
                        $firstProg = $programAllocs->first();

                        return [
                            'program_id' => (int) $programId,
                            'program_title' => $firstProg->program_title,
                            'program_barangay' => $firstProg->program_barangay,
                            'program_status' => $firstProg->program_status,
                            'total_quantity' => (float) $programAllocs->sum('quantity'),
                            'beneficiaries' => $programAllocs->map(function ($alloc) {
                                return [
                                    'item_id' => (int) $alloc->item_id,
                                    'beneficiary_id' => (int) $alloc->beneficiary_id,
                                    'beneficiary_name' => $alloc->beneficiary_name,
                                    'rsbsa_number' => $alloc->rsbsa_number ?? 'N/A',
                                    'barangay' => $alloc->beneficiary_barangay,
                                    'contact_number' => $alloc->contact_number,
                                    'quantity' => (float) $alloc->quantity,
                                    'status' => $alloc->item_status,
                                    'attempt_count' => (int) ($alloc->attempt_count ?? 0),
                                    'distributed_at' => $alloc->distributed_at,
                                    'allocated_at' => $alloc->allocated_at,
                                ];
                            })->values()
                        ];
                    })->values()
                ];
            })->values();

            $totalReserved = $reservationsByBatch->sum('quantity');
            $totalBeneficiaries = $reservationsByBatch->unique('beneficiary_id')->count();
            $totalPrograms = $reservationsByBatch->unique('program_id')->count();
            $totalBatches = $grouped->count();

            $statusBreakdown = [
                'allocated' => (float) $reservationsByBatch->where('item_status', 'allocated')->sum('quantity'),
                'pending' => (float) $reservationsByBatch->where('item_status', 'pending')->sum('quantity'),
                'out_for_delivery' => (float) $reservationsByBatch->where('item_status', 'out_for_delivery')->sum('quantity'),
                'delivered' => (float) $reservationsByBatch->where('item_status', 'distributed')->sum('quantity'),
                'unclaimed' => (float) $reservationsByBatch->where('item_status', 'unclaimed')->sum('quantity'),
            ];

            return response()->json([
                'success' => true,
                'data' => $grouped,
                'summary' => [
                    'item_name' => $inventory->item_name,
                    'item_code' => $inventory->item_code,
                    'unit_of_measure' => $inventory->unit_of_measure,
                    'total_reserved' => (float) $totalReserved,
                    'total_beneficiaries' => $totalBeneficiaries,
                    'total_programs' => $totalPrograms,
                    'total_batches' => $totalBatches,
                    'status_breakdown' => $statusBreakdown,
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching reservation details', [
                'inventory_id' => $id,
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch reservation details: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get list of recently used inventory sources/suppliers
     */
    public function recentSources()
    {
        try {
            $sources = InventoryBatch::query()
                ->select('source')
                ->whereNotNull('source')
                ->where('source', '!=', '')
                ->orderByDesc('created_at')
                ->limit(25)
                ->pluck('source')
                ->filter()
                ->unique()
                ->values()
                ->take(10);

            return response()->json([
                'success' => true,
                'data' => $sources,
                'message' => 'Recent inventory sources retrieved successfully.'
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to fetch recent inventory sources', [
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Unable to fetch recent sources.'
            ], 500);
        }
    }
}