<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Inventory;
use App\Models\InventoryBatch;
use App\Models\InventoryStock;
use App\Models\InventoryLocation;
use App\Models\ProgramItemBatch;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class InventoryMovementAnalyticsController extends Controller
{
    /**
     * Display comprehensive stock levels grouped by item with batch details
     */
    public function getStockLevelsWithLocations(Request $request)
    {
        try {
            $user = Auth::user();

            // Security check
            if (!in_array($user->role, ['admin', 'coordinator'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied. Insufficient permissions.'
                ], 403);
            }

            // Get all inventory items with their batches and locations
            $inventoryData = Inventory::with([
                'batches' => function($query) {
                    $query->with(['location'])
                          ->where('is_expired', false)
                          ->orderBy('expiry_date', 'asc')
                          ->orderBy('date_received', 'asc');
                }
            ])->get();

            $stockLevels = [];
            $graphData = [
                'location_distribution' => [],
                'value_by_batch' => [],
                'expiry_data' => [],
                'stock_status' => [
                    'in_stock' => 0,
                    'low_stock' => 0,
                    'out_of_stock' => 0
                ]
            ];

            foreach ($inventoryData as $item) {
                // Skip items with no batches
                if ($item->batches->count() === 0) continue;

                // Add main item row (header)
                $stockLevels[] = [
                    'item_name' => $item->item_name,
                    'item_code' => $item->item_code,
                    'category' => $item->category,
                    'unit' => $item->unit_of_measure,
                    'batch_count' => $item->batches->count(),
                    'is_item_header' => true,
                    'has_actions' => false
                ];

                $itemTotals = [
                    'total_stock_in' => 0,
                    'total_stock_out' => 0,
                    'total_balance' => 0,
                    'total_value' => 0,
                    'total_damage' => 0
                ];

                // Add batch rows under the item
                foreach ($item->batches as $batch) {
                    $batchBalance = $batch->current_balance ?? 0;
                    
                    // Calculate stock in from initial_quantity (if exists) or from stock movements
                    $initialQty = $batch->initial_quantity ?? $this->getInitialQuantity($batch->id);
                    
                    // Calculate stock out from actual distribution and stock_out movements
                    $stockOut = $this->getStockOutQuantity($batch->id);
                    
                    // Calculate damage quantity for this batch
                    $damageQuantity = $this->getBatchDamageQuantity($batch->id);
                    
                    $batchValue = $batchBalance * $batch->unit_cost;

                    // Determine stock status
                    $minStockLevel = $item->min_stock_level ?? 10;
                    $status = $this->getStockStatus($batchBalance, $minStockLevel);
                    $this->updateStockStatusCount($graphData['stock_status'], $batchBalance, $minStockLevel);

                    $stockLevels[] = [
                        'batch_number' => $batch->batch_number,
                        'location' => $batch->location->name ?? 'Unknown Location',
                        'source' => $batch->source ?? '-',
                        'date_received' => $batch->date_received ? Carbon::parse($batch->date_received)->format('M d, Y') : 'N/A',
                        'expiry_date' => $batch->expiry_date ? Carbon::parse($batch->expiry_date)->format('M d, Y') : 'N/A',
                        'stock_in' => number_format($initialQty, 2),
                        'stock_out' => number_format($stockOut, 2),
                        'current_balance' => number_format($batchBalance, 2),
                        'damage_quantity' => number_format($damageQuantity, 2),
                        'unit' => $item->unit_of_measure,
                        'unit_cost' => $batch->unit_cost,
                        'total_value' => $batchValue,
                        'status' => $status,
                        'is_batch_row' => true,
                        'has_actions' => true,
                        'batch_id' => $batch->id
                    ];

                    // Accumulate totals
                    $itemTotals['total_stock_in'] += $initialQty;
                    $itemTotals['total_stock_out'] += $stockOut;
                    $itemTotals['total_balance'] += $batchBalance;
                    $itemTotals['total_value'] += $batchValue;
                    $itemTotals['total_damage'] = ($itemTotals['total_damage'] ?? 0) + $damageQuantity;

                    // Prepare graph data
                    $this->prepareGraphData($graphData, $item, $batch, $batchBalance, $batchValue);
                }

                // Add item total row
                $stockLevels[] = [
                    'batch_number' => "TOTAL ({$item->batches->count()} batches)",
                    'location' => '',
                    'source' => '',
                    'date_received' => '',
                    'expiry_date' => '',
                    'stock_in' => number_format($itemTotals['total_stock_in'], 2),
                    'stock_out' => number_format($itemTotals['total_stock_out'], 2),
                    'current_balance' => number_format($itemTotals['total_balance'], 2),
                    'damage_quantity' => number_format($itemTotals['total_damage'] ?? 0, 2),
                    'unit' => $item->unit_of_measure,
                    'unit_cost' => 0,
                    'total_value' => $itemTotals['total_value'],
                    'status' => '-',
                    'is_item_total_row' => true,
                    'has_actions' => false
                ];
            }

            // Get recent stock movements
            $recentMovements = $this->getRecentStockMovements();

            return response()->json([
                'success' => true,
                'data' => [
                    'stock_levels' => $stockLevels,
                    'recent_movements' => $recentMovements,
                    'graph_data' => $graphData,
                    'summary' => [
                        'total_items' => $inventoryData->count(),
                        'total_batches' => $inventoryData->sum(function($item) {
                            return $item->batches->count();
                        }),
                        'total_value' => array_sum(array_column($graphData['value_by_batch'], 'value'))
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching stock levels', [
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
                'file' => $e->getFile(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch stock levels: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get initial quantity for a batch from stock_in records
     */
    private function getInitialQuantity($batchId)
    {
        $stockIn = InventoryStock::where('inventory_batch_id', $batchId)
            ->where('movement_type', 'stock_in')
            ->where('status', 'approved')
            ->sum('quantity');
        
        return $stockIn ?? 0;
    }

    /**
     * Get stock out quantity from distribution and stock_out movements
     */
    private function getStockOutQuantity($batchId)
    {
        // Sum all distribution movements (these are the actual stock out transactions)
        // Distribution movements have negative quantities, so we use ABS to get the positive value
        $distributionOut = InventoryStock::where('inventory_batch_id', $batchId)
            ->where('movement_type', 'distribution')
            ->where('status', 'approved')
            ->where('transaction_type', '!=', 'damage') // Exclude damage records (they have quantity=0)
            ->where('movement_status', '!=', 'returning_to_stock_room') // Exclude pending returns
            ->sum(DB::raw('ABS(quantity)'));
        
        // Also include regular stock_out movements (also negative quantities)
        $stockOut = InventoryStock::where('inventory_batch_id', $batchId)
            ->where('movement_type', 'stock_out')
            ->where('status', 'approved')
            ->sum(DB::raw('ABS(quantity)'));
        
        // Include other outbound movements (transfer_out, expired)
        $otherOut = InventoryStock::where('inventory_batch_id', $batchId)
            ->whereIn('movement_type', ['transfer_out', 'expired'])
            ->where('status', 'approved')
            ->sum(DB::raw('ABS(quantity)'));
        
        return ($distributionOut ?? 0) + ($stockOut ?? 0) + ($otherOut ?? 0);
    }

    /**
     * Get damage quantity for a batch from damage records
     */
    private function getBatchDamageQuantity($batchId)
    {
        // Get all damage records for this batch
        $damageRecords = InventoryStock::where('inventory_batch_id', $batchId)
            ->where('transaction_type', 'damage')
            ->where('movement_status', 'stock_room_verified')
            ->get();

        $totalDamage = 0;

        foreach ($damageRecords as $record) {
            // Try to extract quantity from remarks if available
            if ($record->remarks) {
                // Look for "Quantity Damaged: X" pattern in remarks
                if (preg_match('/Quantity Damaged:\s*([\d.,]+)/i', $record->remarks, $matches)) {
                    $damageQty = (float) str_replace(',', '', $matches[1]);
                    $totalDamage += $damageQty;
                    continue;
                }
            }

            // If no quantity in remarks, check if there's a related program_item_batch
            // The actual damaged quantity is stored in the program_item_batch or can be calculated
            if ($record->program_item_batch_id) {
                // Try to get quantity from program_item_batch
                $programItemBatch = ProgramItemBatch::find($record->program_item_batch_id);
                if ($programItemBatch && $programItemBatch->quantity) {
                    // For verified damage records, the quantity represents damaged items
                    $totalDamage += $programItemBatch->quantity;
                }
            }
        }

        return $totalDamage;
    }

    /**
     * Get batch movement history
     */
    public function getBatchMovementHistory($batchId)
    {
        try {
            $user = Auth::user();

            if (!in_array($user->role, ['admin', 'coordinator'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied.'
                ], 403);
            }

            $batch = InventoryBatch::with(['inventory', 'location'])->findOrFail($batchId);
            
            // Get all stock movements for this batch
            $movementHistory = InventoryStock::where('inventory_batch_id', $batchId)
                ->with(['batch.location', 'transactor'])
                ->orderBy('transaction_date', 'desc')
                ->orderBy('created_at', 'desc')
                ->get()
                ->map(function($movement) use ($batch) {
                    return [
                        'date' => Carbon::parse($movement->transaction_date)->format('M d, Y'),
                        'type' => $movement->movement_type,
                        'transaction_type' => $movement->transaction_type,
                        'quantity' => abs($movement->quantity) . ' ' . $batch->inventory->unit_of_measure,
                        'unit_cost' => 'P' . number_format($movement->unit_cost, 2),
                        'total_value' => 'P' . number_format(abs($movement->total_value), 2),
                        'reference' => $movement->reference_number ?? '-',
                        'destination' => $movement->destination ?? ($movement->batch->location->name ?? '-'),
                        'source' => $movement->source ?? '-',
                        'status' => $movement->status,
                        'transacted_by' => $movement->transactor ? $this->getFullName($movement->transactor) : 'System',
                        'remarks' => $movement->remarks ?? '-'
                    ];
                });

            return response()->json([
                'success' => true,
                'data' => [
                    'batch' => [
                        'id' => $batch->id,
                        'batch_number' => $batch->batch_number,
                        'item_name' => $batch->inventory->item_name,
                        'item_code' => $batch->inventory->item_code,
                        'current_balance' => $batch->current_balance,
                        'unit' => $batch->inventory->unit_of_measure,
                        'location' => $batch->location->name ?? 'Unknown'
                    ],
                    'movement_history' => $movementHistory
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching movement history', [
                'batch_id' => $batchId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch movement history: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get recent stock movements with proper destination display
     */
    private function getRecentStockMovements($limit = 10)
    {
        return InventoryStock::with(['batch.inventory', 'batch.location', 'transactor'])
            ->where('status', 'approved')
            ->whereRaw('ABS(quantity) >= 0.01')
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get()
            ->map(function($movement) {
                // For stock_in, destination should be the inventory location
                // For stock_out/distribution, use the destination field
                $destination = '-';
                if ($movement->movement_type === 'stock_in') {
                    $destination = $movement->batch->location->name ?? 'Unknown Location';
                } else {
                    $destination = $movement->destination ?? '-';
                }

                $itemName = $movement->batch->inventory->item_name ?? 'Unknown';
                $itemCode = $movement->batch->inventory->item_code ?? 'N/A';
                $unit = $movement->batch->inventory->unit_of_measure ?? '';

                return [
                    'date' => Carbon::parse($movement->transaction_date)->format('M d, Y'),
                    'item' => "{$itemName} ({$itemCode})",
                    'batch' => $movement->batch->batch_number ?? 'N/A',
                    'transaction_type' => $movement->movement_type,
                    'quantity' => abs($movement->quantity) . ' ' . $unit,
                    'value' => 'P' . number_format(abs($movement->total_value), 2),
                    'destination' => $destination,
                    'status' => $movement->status
                ];
            });
    }

    /**
     * Get graph data for analytics
     */
    public function getAnalyticsGraphData(Request $request)
    {
        try {
            $user = Auth::user();

            if (!in_array($user->role, ['admin', 'coordinator'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied.'
                ], 403);
            }

            $type = $request->get('type', 'overview');
            $id = $request->get('id');

            switch ($type) {
                case 'batch':
                    return $this->getBatchGraphData($id);
                case 'item':
                    return $this->getItemGraphData($id);
                case 'overview':
                default:
                    return $this->getOverviewGraphData();
            }
        } catch (\Exception $e) {
            Log::error('Error fetching graph data', [
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch graph data: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Record stock movement
     */
    public function recordStockMovement(Request $request)
    {
        try {
            $user = Auth::user();

            if (!in_array($user->role, ['admin', 'coordinator'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied.'
                ], 403);
            }

            $request->validate([
                'batch_id' => 'required|exists:inventory_batches,id',
                'movement_type' => 'required|in:stock_in,stock_out',
                'quantity' => 'required|numeric|min:0.01',
                'unit_cost' => 'required|numeric|min:0',
                'transaction_date' => 'required|date',
                'destination' => 'nullable|string|max:255',
                'source' => 'nullable|string|max:255',
                'reference_number' => 'nullable|string|max:255',
                'remarks' => 'nullable|string'
            ]);

            DB::transaction(function() use ($request, $user) {
                $batch = InventoryBatch::with('location')->lockForUpdate()->findOrFail($request->batch_id);
                
                $quantity = $request->movement_type === 'stock_out' 
                    ? -abs($request->quantity) 
                    : abs($request->quantity);

                // For stock_in, destination should be the batch's location
                $destination = $request->destination;
                if ($request->movement_type === 'stock_in' && !$destination) {
                    $destination = $batch->location->name ?? 'Stock Room';
                }

                // Calculate new running balance for this inventory
                $runningBalance = InventoryBatch::where('inventory_id', $batch->inventory_id)
                    ->sum('current_balance') + $quantity;

                InventoryStock::create([
                    'inventory_id' => $batch->inventory_id,
                    'inventory_batch_id' => $request->batch_id,
                    'movement_type' => $request->movement_type,
                    'transaction_type' => $request->transaction_type ?? 'manual_adjustment',
                    'quantity' => $quantity,
                    'unit_cost' => $request->unit_cost,
                    'total_value' => $quantity * $request->unit_cost,
                    'running_balance' => $runningBalance,
                    'transaction_date' => $request->transaction_date,
                    'destination' => $destination,
                    'source' => $request->source,
                    'reference_number' => $request->reference_number,
                    'remarks' => $request->remarks,
                    'status' => 'approved',
                    'is_verified' => true,
                    'transacted_by' => $user->id,
                    'recorded_by' => $user->id,
                    'occurred_at' => now()
                ]);

                // Update batch current balance
                if ($request->movement_type === 'stock_out') {
                    $batch->current_balance -= abs($request->quantity);
                } else {
                    $batch->current_balance += abs($request->quantity);
                }
                $batch->save();

                Log::info('Stock movement recorded', [
                    'batch_id' => $batch->id,
                    'movement_type' => $request->movement_type,
                    'quantity' => $request->quantity,
                    'user_id' => $user->id
                ]);
            });

            return response()->json([
                'success' => true,
                'message' => 'Stock movement recorded successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Error recording stock movement', [
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to record stock movement: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get batch-specific graph data
     */
    private function getBatchGraphData($batchId)
    {
        $batch = InventoryBatch::with(['inventory'])->findOrFail($batchId);
        
        $timelineData = [];
        $runningBalance = $this->getInitialQuantity($batchId);
        
        $timelineData[] = [
            'date' => Carbon::parse($batch->date_received)->format('M d, Y'),
            'stock_in' => $runningBalance,
            'stock_out' => 0,
            'balance' => $runningBalance
        ];
        
        $movements = InventoryStock::where('inventory_batch_id', $batchId)
            ->where('status', 'approved')
            ->orderBy('transaction_date')
            ->orderBy('id')
            ->get();
        
        foreach ($movements as $movement) {
            if ($movement->movement_type === 'stock_in' && $movement->quantity > 0) {
                $runningBalance += abs($movement->quantity);
                $stockIn = abs($movement->quantity);
                $stockOut = 0;
            } else {
                $runningBalance -= abs($movement->quantity);
                $stockIn = 0;
                $stockOut = abs($movement->quantity);
            }
            
            $timelineData[] = [
                'date' => Carbon::parse($movement->transaction_date)->format('M d, Y'),
                'stock_in' => $stockIn,
                'stock_out' => $stockOut,
                'balance' => max(0, $runningBalance)
            ];
        }

        return response()->json([
            'success' => true,
            'data' => [
                'timeline' => $timelineData,
                'batch_info' => [
                    'batch_number' => $batch->batch_number,
                    'item_name' => $batch->inventory->item_name,
                    'current_balance' => $batch->current_balance
                ]
            ]
        ]);
    }

    /**
     * Get item-specific graph data
     */
    private function getItemGraphData($itemId)
    {
        $item = Inventory::with(['batches.location'])->findOrFail($itemId);
        
        $batchData = $item->batches->map(function($batch) {
            return [
                'batch_number' => $batch->batch_number,
                'balance' => $batch->current_balance,
                'value' => $batch->current_balance * $batch->unit_cost,
                'location' => $batch->location->name ?? 'Unknown'
            ];
        });

        return response()->json([
            'success' => true,
            'data' => [
                'batches' => $batchData,
                'item_info' => [
                    'item_name' => $item->item_name,
                    'item_code' => $item->item_code,
                    'total_balance' => $item->batches->sum('current_balance')
                ]
            ]
        ]);
    }

    /**
     * Get overview graph data
     */
    private function getOverviewGraphData()
    {
        $locations = InventoryLocation::with(['batches'])->get();
        
        $locationData = $locations->map(function($location) {
            $totalQuantity = $location->batches->where('is_expired', false)->sum('current_balance');
            $totalValue = $location->batches->where('is_expired', false)->sum(function($batch) {
                return $batch->current_balance * $batch->unit_cost;
            });
            
            return [
                'location' => $location->name,
                'quantity' => $totalQuantity,
                'value' => $totalValue,
                'batches_count' => $location->batches->where('is_expired', false)->count()
            ];
        });

        return response()->json([
            'success' => true,
            'data' => [
                'locations' => $locationData,
                'summary' => [
                    'total_locations' => $locations->count(),
                    'total_value' => $locationData->sum('value'),
                    'total_quantity' => $locationData->sum('quantity')
                ]
            ]
        ]);
    }

    private function getStockStatus($balance, $minLevel)
    {
        if ($balance <= 0) return 'out_of_stock';
        if ($balance <= $minLevel) return 'low_stock';
        return 'in_stock';
    }

    private function updateStockStatusCount(&$stockStatus, $balance, $minLevel)
    {
        $status = $this->getStockStatus($balance, $minLevel);
        $stockStatus[$status]++;
    }

    private function prepareGraphData(&$graphData, $item, $batch, $balance, $value)
    {
        $locationName = $batch->location->name ?? 'Unknown';
        
        if (!isset($graphData['location_distribution'][$locationName])) {
            $graphData['location_distribution'][$locationName] = [
                'location' => $locationName,
                'quantity' => 0,
                'value' => 0
            ];
        }
        $graphData['location_distribution'][$locationName]['quantity'] += $balance;
        $graphData['location_distribution'][$locationName]['value'] += $value;
        
        $graphData['value_by_batch'][] = [
            'batch' => $batch->batch_number,
            'item' => $item->item_name,
            'value' => $value,
            'quantity' => $balance
        ];
        
        if ($batch->expiry_date) {
            $daysUntilExpiry = Carbon::now()->diffInDays(Carbon::parse($batch->expiry_date), false);
            $graphData['expiry_data'][] = [
                'batch' => $batch->batch_number,
                'item' => $item->item_name,
                'expiry_date' => Carbon::parse($batch->expiry_date)->format('M d, Y'),
                'days_until_expiry' => $daysUntilExpiry,
                'quantity' => $balance,
                'is_expired' => $daysUntilExpiry < 0
            ];
        }
    }

    private function getFullName($user)
    {
        if (!$user) return 'Unknown';
        $parts = array_filter([
            $user->fname,
            $user->mname,
            $user->lname,
            $user->extension_name
        ]);
        return implode(' ', $parts);
    }
}