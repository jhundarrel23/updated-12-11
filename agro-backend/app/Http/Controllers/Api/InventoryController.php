<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Inventory;
use App\Models\InventoryStock;
use App\Models\InventoryBatch;
use Illuminate\Support\Facades\DB;

class InventoryController extends Controller
{
    public function index()
    {
        $inventories = Inventory::all();
        
        // Calculate stock for each inventory item
        $inventoriesWithStock = $inventories->map(function ($inventory) {
            // Method 1: Try to get running_balance from latest inventory_stocks record
            $lastStock = InventoryStock::where('inventory_id', $inventory->id)
                ->where('status', 'approved')
                ->where('is_verified', true)
                ->latest('id')
                ->first();
            
            $onHand = 0;
            
            if ($lastStock && isset($lastStock->running_balance) && $lastStock->running_balance !== null) {
                // Use running_balance if it exists
                $onHand = (float) $lastStock->running_balance;
            } else {
                // Calculate from inventory_stocks quantities (sum stock_in, subtract stock_out/distribution)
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
                
                // Fallback: If no stock records, use batches
                if ($onHand == 0) {
                    $batchSum = InventoryBatch::where('inventory_id', $inventory->id)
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
                ->selectRaw('SUM(current_balance * unit_cost) as total')
                ->value('total') ?? 0;
            
            // Add stock information to inventory item
            $inventory->available = (float) $available;
            $inventory->available_stock = (float) $available;
            $inventory->current_stock = (float) $available;
            $inventory->on_hand = (float) $onHand;
            $inventory->reserved = (float) $reserved;
            $inventory->total_value = $batchValue > 0 ? (float) $batchValue : ($inventory->total_value ?? 0);
            
            return $inventory;
        });
        
        return response()->json([
            'data' => $inventoriesWithStock
        ]);
    }

    public function show($id)
    {
        $inventory = Inventory::findOrFail($id);
        
        // Calculate stock for this inventory item
        $lastStock = InventoryStock::where('inventory_id', $inventory->id)
            ->where('status', 'approved')
            ->where('is_verified', true)
            ->latest('id')
            ->first();
        
        $onHand = 0;
        if ($lastStock && isset($lastStock->running_balance) && $lastStock->running_balance !== null) {
            $onHand = (float) $lastStock->running_balance;
        } else {
            // Calculate from inventory_stocks quantities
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
            
            // Fallback: If no stock records, use batches
            if ($onHand == 0) {
                $batchSum = InventoryBatch::where('inventory_id', $inventory->id)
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
            ->selectRaw('SUM(current_balance * unit_cost) as total')
            ->value('total') ?? 0;
        
        $inventory->available = (float) $available;
        $inventory->available_stock = (float) $available;
        $inventory->current_stock = (float) $available;
        $inventory->on_hand = (float) $onHand;
        $inventory->reserved = (float) $reserved;
        $inventory->total_value = $batchValue > 0 ? (float) $batchValue : ($inventory->total_value ?? 0);
        
        return response()->json([
            'data' => $inventory
        ]);
    }

    public function store(Request $request)
    {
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
        return response()->json([
            'message' => 'Inventory item created successfully',
            'data' => $inventory
        ], 201);
    }

    public function update(Request $request, $id)
    {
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
        return response()->json([
            'message' => 'Inventory item updated successfully',
            'data' => $inventory
        ]);
    }

    public function destroy($id)
    {
        $inventory = Inventory::findOrFail($id);
        $inventory->delete();
        return response()->json(['message' => 'Deleted']);
    }
}