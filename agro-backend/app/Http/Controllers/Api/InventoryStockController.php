<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\InventoryStock;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class InventoryStockController extends Controller
{
    // ═══════════════════════════════════════════════════════════
    //  ✅ LIST ALL STOCK MOVEMENTS
    //  Admin: sees ALL transactions
    //  Coordinator: sees only THEIR OWN transactions
    // ═══════════════════════════════════════════════════════════
    public function index()
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized stock list access attempt', [
                'user_id' => $user->id,
                'role' => $user->role
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions to view inventory stocks.'
            ], 403);
        }

        // ✅ Admin sees ALL, coordinator sees only their own transactions
        $query = InventoryStock::with(['inventory', 'batch', 'attachments'])->latest();

        if ($user->role === 'coordinator') {
            $query->where('transacted_by', $user->id);
        }

        $stocks = $query->get();

        // Include URL for attachments
        $stocks->transform(function ($stock) use ($user) {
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

            // ✅ Add modification permission
            $stock->can_modify = ($user->role === 'admin');

            return $stock;
        });

        Log::info('Inventory stocks fetched', [
            'user_id' => $user->id,
            'role' => $user->role,
            'count' => $stocks->count()
        ]);

        return response()->json([
            'success' => true,
            'data' => $stocks
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ SHOW SINGLE STOCK MOVEMENT
    // ═══════════════════════════════════════════════════════════
    public function show($id)
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin', 'coordinator'])) {
            Log::warning('Unauthorized stock view attempt', [
                'user_id' => $user->id,
                'role' => $user->role,
                'stock_id' => $id
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Access denied.'
            ], 403);
        }

        $stock = InventoryStock::with(['inventory', 'batch', 'attachments'])->findOrFail($id);

        // ✅ Coordinators can only see their own transactions
        if ($user->role === 'coordinator' && $stock->transacted_by !== $user->id) {
            Log::warning('Coordinator attempted to view another coordinator transaction', [
                'user_id' => $user->id,
                'stock_id' => $id,
                'stock_transacted_by' => $stock->transacted_by
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Access denied. You can only view your own transactions.'
            ], 403);
        }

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

        // ✅ Add modification permission
        $stock->can_modify = ($user->role === 'admin');

        Log::info('Stock movement viewed', [
            'user_id' => $user->id,
            'stock_id' => $id
        ]);

        return response()->json([
            'success' => true,
            'data' => $stock
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ CREATE STOCK MOVEMENT
    //  Both admin and coordinator can create
    // ═══════════════════════════════════════════════════════════
    public function store(Request $request)
    {
        try {
            $user = Auth::user();

            if (!in_array($user->role, ['admin', 'coordinator'])) {
                Log::warning('Unauthorized stock creation attempt', [
                    'user_id' => $user->id,
                    'role' => $user->role
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Access denied.'
                ], 403);
            }

            $data = $request->validate([
                'inventory_id' => 'required|exists:inventories,id',
                'inventory_batch_id' => 'nullable|exists:inventory_batches,id',
                'quantity' => 'required|numeric',
                'movement_type' => 'required|in:stock_in,stock_out,distribution',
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
            ]);

            // ✅ Auto-assign the transaction to current user
            $data['transacted_by'] = $user->id;

            // Calculate running balance
            $lastTransaction = InventoryStock::where('inventory_id', $data['inventory_id'])
                ->latest('id')
                ->first();
            $lastBalance = $lastTransaction->running_balance ?? 0;
            $quantity = (float) $data['quantity'];
            
            if (in_array($data['movement_type'], ['stock_out', 'distribution'])) {
                $quantity = -$quantity;
            }
            
            $data['running_balance'] = $lastBalance + $quantity;

            $stock = InventoryStock::create($data);

            Log::info('Stock movement created', [
                'user_id' => $user->id,
                'stock_id' => $stock->id,
                'inventory_id' => $data['inventory_id'],
                'movement_type' => $data['movement_type']
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Stock movement created successfully',
                'data' => $stock->fresh(['inventory', 'batch'])
            ], 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to create stock movement', [
                'user_id' => $user->id ?? null,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to create stock: ' . $e->getMessage()
            ], 500);
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ UPDATE STOCK MOVEMENT (Admin only)
    // ═══════════════════════════════════════════════════════════
    public function update(Request $request, $id)
    {
        $user = Auth::user();

        if ($user->role !== 'admin') {
            Log::warning('Unauthorized stock update attempt', [
                'user_id' => $user->id,
                'role' => $user->role,
                'stock_id' => $id
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Access denied. Only admin can update stock movements.'
            ], 403);
        }

        $stock = InventoryStock::findOrFail($id);

        $data = $request->validate([
            'quantity' => 'sometimes|numeric',
            'movement_type' => 'sometimes|in:stock_in,stock_out,distribution',
            'transaction_type' => 'sometimes|in:purchase,grant,return,distribution,damage,expired,initial_stock,transfer_in,transfer_out',
            'unit_cost' => 'nullable|numeric',
            'total_value' => 'nullable|numeric',
            'reference_number' => 'nullable|string|max:255',
            'remarks' => 'nullable|string',
            'status' => 'in:pending,approved,rejected,completed',
        ]);

        $stock->update($data);

        Log::info('Stock movement updated', [
            'user_id' => $user->id,
            'stock_id' => $id
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Stock movement updated successfully',
            'data' => $stock->fresh(['inventory', 'batch'])
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ DELETE STOCK MOVEMENT (Admin only)
    // ═══════════════════════════════════════════════════════════
    public function destroy($id)
    {
        $user = Auth::user();

        if ($user->role !== 'admin') {
            Log::warning('Unauthorized stock deletion attempt', [
                'user_id' => $user->id,
                'role' => $user->role,
                'stock_id' => $id
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Access denied. Only admin can delete stock movements.'
            ], 403);
        }

        $stock = InventoryStock::findOrFail($id);
        $stock->delete();

        Log::info('Stock movement deleted', [
            'user_id' => $user->id,
            'stock_id' => $id
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Stock movement deleted successfully'
        ]);
    }
}