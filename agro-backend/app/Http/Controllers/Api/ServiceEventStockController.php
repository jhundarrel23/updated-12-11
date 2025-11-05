<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceEvent;
use App\Models\InventoryStock;
use App\Models\Inventory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class ServiceEventStockController extends Controller
{
    /**
     * Link inventory item to service event (stock out movement)
     */
    public function store(Request $request, $event)
    {
        $user = Auth::user();
        $eventModel = ServiceEvent::with('catalog')->findOrFail($event);

        // ✅ Authorization check
        if ($user->role !== 'admin' && $eventModel->coordinator_id !== $user->id) {
            Log::warning('Unauthorized stock creation attempt', [
                'user_id' => $user->id,
                'event_id' => $event,
                'coordinator_id' => $eventModel->coordinator_id
            ]);
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ Validation
        $validator = Validator::make($request->all(), [
            'inventory_id'  => 'required|exists:inventories,id',
            'quantity_used' => 'required|numeric|min:0.01',
            'remarks'       => 'nullable|string',
        ]);

        if ($validator->fails()) {
            Log::warning('ServiceEventStock validation failed', [
                'errors' => $validator->errors(),
                'request' => $request->all(),
                'event_id' => $event
            ]);
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $inventoryId = $request->inventory_id;
        $quantityUsed = (float)$request->quantity_used;

        // ✅ Get inventory item
        $inventory = Inventory::findOrFail($inventoryId);
        
        Log::info('Creating stock movement for service event', [
            'event_id' => $event,
            'inventory_id' => $inventoryId,
            'quantity_requested' => $quantityUsed,
            'item_name' => $inventory->item_name,
            'user_id' => $user->id
        ]);

        // ✅ Calculate current balance
        $currentBalance = InventoryStock::where('inventory_id', $inventoryId)
            ->where('status', 'approved')
            ->where('is_verified', true)
            ->orderByDesc('id')
            ->value('running_balance') ?? 0.0;

        Log::info('Current balance checked', [
            'inventory_id' => $inventoryId,
            'item_name' => $inventory->item_name,
            'current_balance' => $currentBalance
        ]);

        // ✅ Calculate reserved stock
        $reservedPrograms = DB::table('program_beneficiary_items as items')
            ->join('program_beneficiaries as b', 'items.program_beneficiary_id', '=', 'b.id')
            ->join('subsidy_programs as p', 'b.subsidy_program_id', '=', 'p.id')
            ->where('items.inventory_id', $inventoryId)
            ->whereIn('p.approval_status', ['pending', 'approved'])
            ->whereIn('p.status', ['pending', 'ongoing'])
            ->sum('items.quantity');

        $reservedEvents = 0;
        
        $totalReserved = ($reservedPrograms ?? 0) + ($reservedEvents ?? 0);
        $available = max(0, $currentBalance - $totalReserved);

        Log::info('Stock availability calculated', [
            'inventory_id' => $inventoryId,
            'item_name' => $inventory->item_name,
            'current_balance' => $currentBalance,
            'reserved_programs' => $reservedPrograms,
            'reserved_events' => $reservedEvents,
            'total_reserved' => $totalReserved,
            'available' => $available,
            'requested' => $quantityUsed
        ]);

        // ✅ Check if sufficient stock is available
        if ($quantityUsed > $available) {
            Log::warning('Insufficient stock for service event', [
                'inventory_id' => $inventoryId,
                'item_name' => $inventory->item_name,
                'available' => $available,
                'requested' => $quantityUsed,
                'shortage' => $quantityUsed - $available
            ]);

            return response()->json([
                'error' => 'Insufficient stock available',
                'details' => [
                    'item_name' => $inventory->item_name,
                    'unit' => $inventory->unit,
                    'on_hand' => $currentBalance,
                    'reserved_in_programs' => $reservedPrograms,
                    'reserved_in_events' => $reservedEvents,
                    'total_reserved' => $totalReserved,
                    'available' => $available,
                    'requested' => $quantityUsed,
                    'shortage' => $quantityUsed - $available
                ]
            ], 422);
        }

        DB::beginTransaction();
        try {
            $newBalance = $currentBalance - $quantityUsed;

            // ✅ FIXED: Changed 'reference' to 'reference_number'
            $movement = InventoryStock::create([
                'inventory_id'     => $inventoryId,
                'quantity'         => -$quantityUsed,
                'movement_type'    => 'stock_out',
                'transaction_type' => 'distribution',
                'unit_cost'        => $inventory->unit_value ?? 0,
                'total_value'      => ($inventory->unit_value ?? 0) * $quantityUsed,
                'running_balance'  => $newBalance,
                'destination'      => 'Service Event #' . $eventModel->id,
                'reference_number' => 'SE-' . $event . '-' . time(), // ✅ FIXED
                'transaction_date' => now()->toDateString(),
                'remarks'          => $request->remarks ?? "Distribution for {$eventModel->catalog->name}",
                'status'           => 'approved',
                'is_verified'      => true,
                'verified_by'      => $user->id,
                'transacted_by'    => $user->id,
                'approved_by'      => $user->id,
                'approved_at'      => now(),
                'verified_at'      => now(),
            ]);

            Log::info('Stock movement created', [
                'movement_id' => $movement->id,
                'inventory_id' => $inventoryId,
                'quantity' => -$quantityUsed,
                'previous_balance' => $currentBalance,
                'new_balance' => $newBalance,
                'reference_number' => $movement->reference_number // ✅ FIXED
            ]);

            // ✅ Attach movement to service event
            $eventModel->stocks()->attach($movement->id, [
                'quantity_used' => $quantityUsed,
                'remarks'       => $request->remarks,
            ]);

            Log::info('Stock linked to service event', [
                'event_id' => $event,
                'movement_id' => $movement->id,
                'quantity_used' => $quantityUsed
            ]);

            DB::commit();

           return response()->json([
                'message' => 'Stock linked to event and inventory updated.',
                'data' => [
                    'movement' => $movement->load('inventory:id,item_name,unit,unit_value'),
                    'event' => $eventModel->load('catalog:id,name'),
                    'inventory' => [
                        'id' => $inventory->id,
                        'item_name' => $inventory->item_name,
                        'unit' => $inventory->unit,
                        'previous_balance' => $currentBalance,
                        'new_balance' => $newBalance,
                        'quantity_used' => $quantityUsed,
                        'reserved_programs' => $reservedPrograms ?? 0,
                        'reserved_events' => $reservedEvents ?? 0,
                        'total_reserved' => $totalReserved ?? 0,
                        'available' => $available ?? 0,
                    ],
                ]
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            
            Log::error('Failed to create stock movement for service event', [
                'event_id' => $event,
                'inventory_id' => $inventoryId,
                'quantity_used' => $quantityUsed,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'error' => 'Failed to link stock',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Detach stock and restore inventory
     */
    public function destroy($event, $movement)
    {
        $eventModel = ServiceEvent::findOrFail($event);
        $user = Auth::user();

        // ✅ Authorization check
        if ($user->role !== 'admin' && $eventModel->coordinator_id !== $user->id) {
            Log::warning('Unauthorized stock deletion attempt', [
                'user_id' => $user->id,
                'event_id' => $event,
                'movement_id' => $movement
            ]);
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ Check event status
        if ($eventModel->status === 'completed') {
            Log::warning('Attempt to remove stock from completed event', [
                'event_id' => $event,
                'movement_id' => $movement,
                'event_status' => $eventModel->status
            ]);
            return response()->json(['error' => 'Cannot remove stock from completed events'], 422);
        }

        DB::beginTransaction();
        try {
            $movementModel = InventoryStock::findOrFail($movement);
            
            Log::info('Detaching stock from service event', [
                'event_id' => $event,
                'movement_id' => $movement,
                'inventory_id' => $movementModel->inventory_id,
                'quantity' => abs($movementModel->quantity)
            ]);

            // ✅ Detach from event
            $eventModel->stocks()->detach($movement);

            // ✅ Cancel original movement
            $movementModel->update([
                'status' => 'cancelled',
                'cancellation_reason' => 'Removed from Service Event #' . $event,
                'cancelled_at' => now(),
            ]);

            Log::info('Stock movement cancelled', [
                'movement_id' => $movement,
                'inventory_id' => $movementModel->inventory_id
            ]);

            // ✅ Get current balance after cancellation
            $currentBalance = InventoryStock::where('inventory_id', $movementModel->inventory_id)
                ->where('status', 'approved')
                ->where('is_verified', true)
                ->orderByDesc('id')
                ->value('running_balance') ?? 0;

            // ✅ FIXED: Changed 'reference' to 'reference_number'
            $reversal = InventoryStock::create([
                'inventory_id'     => $movementModel->inventory_id,
                'quantity'         => abs($movementModel->quantity),
                'movement_type'    => 'adjustment',
                'transaction_type' => 'return',
                'unit_cost'        => $movementModel->unit_cost,
                'total_value'      => abs($movementModel->total_value),
                'running_balance'  => $currentBalance + abs($movementModel->quantity),
                'source'           => 'Service Event #' . $event . ' (Returned)',
                'reference_number' => 'RETURN-SE-' . $event . '-' . $movement, // ✅ FIXED
                'transaction_date' => now()->toDateString(),
                'remarks'          => 'Stock returned from cancelled service event link. Original reference: ' . $movementModel->reference_number, // ✅ FIXED
                'status'           => 'approved',
                'is_verified'      => true,
                'verified_by'      => $user->id,
                'transacted_by'    => $user->id,
                'approved_by'      => $user->id,
                'approved_at'      => now(),
                'verified_at'      => now(),
            ]);

            Log::info('Stock reversal movement created', [
                'reversal_id' => $reversal->id,
                'inventory_id' => $movementModel->inventory_id,
                'quantity_returned' => abs($movementModel->quantity),
                'previous_balance' => $currentBalance,
                'new_balance' => $reversal->running_balance
            ]);

            DB::commit();

            return response()->json([
                'message' => 'Stock detached and inventory restored successfully.',
                'data' => [
                    'cancelled_movement' => $movementModel->load('inventory:id,item_name,unit'),
                    'reversal_movement' => $reversal,
                    'inventory' => [
                        'id' => $movementModel->inventory_id,
                        'previous_balance' => $currentBalance,
                        'restored_balance' => $reversal->running_balance,
                        'quantity_restored' => abs($movementModel->quantity)
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            
            Log::error('Failed to detach stock from service event', [
                'event_id' => $event,
                'movement_id' => $movement,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'error' => 'Failed to detach stock',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * List stocks for a service event
     */
    public function index($event)
    {
        try {
            $eventModel = ServiceEvent::with(['stocks' => function($query) {
                $query->with('inventory:id,item_name,unit,unit_value,assistance_category,item_type')
                      ->withPivot('id', 'quantity_used', 'remarks', 'created_at');
            }])->findOrFail($event);

            Log::info('Fetching stocks for service event', [
                'event_id' => $event,
                'stocks_count' => $eventModel->stocks->count()
            ]);

            $stocks = $eventModel->stocks->map(function($movement) {
                // ✅ Get current balance for this inventory item
                $currentBalance = InventoryStock::where('inventory_id', $movement->inventory_id)
                    ->where('status', 'approved')
                    ->where('is_verified', true)
                    ->orderByDesc('id')
                    ->value('running_balance') ?? 0.0;

                return [
                    'pivot_id' => $movement->pivot->id,
                    'movement_id' => $movement->id,
                    'inventory_id' => $movement->inventory_id,
                    'quantity_used' => (float)$movement->pivot->quantity_used,
                    'remarks' => $movement->pivot->remarks,
                    'created_at' => $movement->pivot->created_at,
                    'movement' => [
                        'reference_number' => $movement->reference_number, // ✅ FIXED
                        'transaction_date' => $movement->transaction_date,
                        'balance_at_time' => (float)$movement->running_balance,
                        'current_balance' => $currentBalance,
                        'status' => $movement->status,
                        'movement_type' => $movement->movement_type,
                        'transaction_type' => $movement->transaction_type,
                    ],
                    'inventory' => [
                        'id' => $movement->inventory->id,
                        'item_name' => $movement->inventory->item_name,
                        'unit' => $movement->inventory->unit,
                        'unit_value' => (float)($movement->inventory->unit_value ?? 0),
                        'category' => $movement->inventory->assistance_category,
                        'item_type' => $movement->inventory->item_type,
                        'current_stock' => $currentBalance,
                    ],
                    'cost_calculation' => [
                        'unit_cost' => (float)($movement->inventory->unit_value ?? 0),
                        'quantity_used' => (float)$movement->pivot->quantity_used,
                        'total_cost' => (float)($movement->inventory->unit_value ?? 0) * (float)$movement->pivot->quantity_used,
                    ]
                ];
            });

            $totalCost = $stocks->sum(function($stock) {
                return $stock['cost_calculation']['total_cost'];
            });

            return response()->json([
                'service_event_id' => $event,
                'event' => [
                    'id' => $eventModel->id,
                    'status' => $eventModel->status,
                    'service_date' => $eventModel->service_date,
                    'barangay' => $eventModel->barangay,
                ],
                'stocks' => $stocks,
                'summary' => [
                    'total_items' => $stocks->count(),
                    'total_cost' => $totalCost,
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch stocks for service event', [
                'event_id' => $event,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'error' => 'Failed to fetch stocks',
                'message' => $e->getMessage()
            ], 500);
        }
    }
}