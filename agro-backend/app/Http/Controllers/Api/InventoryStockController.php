<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\InventoryStock;

class InventoryStockController extends Controller
{
    public function index()
    {
        $stocks = InventoryStock::with(['inventory', 'batch', 'attachments'])->latest()->get();
        
        // Transform attachments to include URLs
        $stocks->transform(function ($stock) {
            if ($stock->attachments) {
                $stock->attachments->transform(function ($attachment) {
                    return [
                        'id' => $attachment->id,
                        'file_name' => $attachment->file_name,
                        'file_path' => $attachment->file_path,
                        'file_type' => $attachment->file_type,
                        'url' => $attachment->url,
                    ];
                });
            }
            return $stock;
        });
        
        return response()->json($stocks);
    }

    public function show($id)
    {
        $stock = InventoryStock::with(['inventory', 'batch', 'attachments'])->findOrFail($id);
        
        // Transform attachments to include URLs
        if ($stock->attachments) {
            $stock->attachments->transform(function ($attachment) {
                return [
                    'id' => $attachment->id,
                    'file_name' => $attachment->file_name,
                    'file_path' => $attachment->file_path,
                    'file_type' => $attachment->file_type,
                    'url' => $attachment->url,
                ];
            });
        }
        
        return response()->json($stock);
    }

    public function store(Request $request)
    {
        try {
            \Log::info('Creating inventory stock', ['request_data' => $request->all()]);

            $data = $request->validate([
                'inventory_id' => 'required|exists:inventories,id',
                'inventory_batch_id' => 'nullable|exists:inventory_batches,id',
                'quantity' => 'required|numeric',
                'movement_type' => 'required|in:stock_in,stock_out,distribution',
                // Accept frontend types, then map to database enum
                'transaction_type' => 'required|in:purchase,grant,return,distribution,damage,expired,initial_stock,transfer_in,transfer_out',
                'unit_cost' => 'nullable|numeric',
                'total_value' => 'nullable|numeric',
                'reference_number' => 'nullable|string|max:255',
                'source' => 'nullable|string|max:255',
                'destination' => 'nullable|string|max:255',
                'transaction_date' => 'required|date',
                'expiry_date' => 'nullable|date',
                'remarks' => 'nullable|string',
                'status' => 'in:pending,approved,rejected,completed',
                'is_verified' => 'boolean',
                'transacted_by' => 'required|exists:users,id',
                'approved_by' => 'nullable|exists:users,id',
                'approved_at' => 'nullable|date',
                'cancelled_at' => 'nullable|date',
                'cancellation_reason' => 'nullable|string',
            ]);
            
            // Map transaction_type to valid enum value if needed
            $transactionTypeMapping = [
                'initial_stock' => 'grant',
                'transfer_in' => 'grant',
                'transfer_out' => 'distribution',
            ];
            if (isset($transactionTypeMapping[$data['transaction_type']])) {
                $data['transaction_type'] = $transactionTypeMapping[$data['transaction_type']];
            }
            
            // Remove fields that don't exist in inventory_stocks table
            unset($data['date_received']);
            unset($data['batch_number']);
            unset($data['verified_by']);
            unset($data['verified_at']);

            // Calculate running_balance
            $lastTransaction = InventoryStock::where('inventory_id', $request->inventory_id)
                ->latest('id')
                ->first();
            $lastBalance = $lastTransaction && isset($lastTransaction->running_balance) 
                ? (float) $lastTransaction->running_balance 
                : 0;

            $quantity = (float) $request->quantity;
            if (in_array($request->movement_type, ['stock_out', 'distribution'])) {
                $quantity = -$quantity;
            }

            $newBalance = $lastBalance + $quantity;
            $data['running_balance'] = $newBalance;

            \Log::info('Creating stock with data', ['data' => $data]);

            $stock = InventoryStock::create($data);
            
            \Log::info('Stock created successfully', ['stock_id' => $stock->id]);
            
            return response()->json($stock->fresh(['inventory', 'batch']), 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::error('Stock creation validation failed', ['errors' => $e->errors()]);
            return response()->json(['errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            \Log::error('Error creating stock', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);
            
            return response()->json([
                'error' => 'Failed to create stock',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function update(Request $request, $id)
    {
        $stock = InventoryStock::findOrFail($id);
        $data = $request->validate([
            'inventory_id' => 'sometimes|exists:inventories,id',
            'inventory_batch_id' => 'nullable|exists:inventory_batches,id',
            'quantity' => 'sometimes|numeric',
            'movement_type' => 'sometimes|in:stock_in,stock_out,distribution',
            'transaction_type' => 'sometimes|in:purchase,grant,return,distribution,damage,expired',
            'unit_cost' => 'nullable|numeric',
            'total_value' => 'nullable|numeric',
            'reference_number' => 'nullable|string|max:255',
            'source' => 'nullable|string|max:255',
            'destination' => 'nullable|string|max:255',
            'transaction_date' => 'sometimes|date',
            'expiry_date' => 'nullable|date',
            'remarks' => 'nullable|string',
            'status' => 'in:pending,approved,rejected,completed',
            'is_verified' => 'boolean',
            'transacted_by' => 'sometimes|exists:users,id',
            'approved_by' => 'nullable|exists:users,id',
            'approved_at' => 'nullable|date',
            'cancelled_at' => 'nullable|date',
            'cancellation_reason' => 'nullable|string',
        ]);

        $stock->update($data);
        return response()->json($stock->fresh(['inventory', 'batch']));
    }

    public function destroy($id)
    {
        $stock = InventoryStock::findOrFail($id);
        $stock->delete();
        return response()->json(['message' => 'Deleted']);
    }
}