<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ProgramBeneficiaryItem;
use App\Models\InventoryBatch;
use App\Models\InventoryStock;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

/**
 * Stock Room Verification Controller
 * Handles verification of items returned to MAO stock room
 */
class StockRoomVerificationController extends Controller
{
    /**
     * Get list of pending stock room returns
     */
    public function getPendingReturns()
    {
        try {
            $user = Auth::user();
            
            // Only admin/coordinator can access
            if (!in_array($user->role, ['admin', 'coordinator'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied. Only admin or coordinator can verify returns.'
                ], 403);
            }

            // Get items that have pending stock-room return records
            // (covers both cancelled and damaged flows)
            $pendingReturns = ProgramBeneficiaryItem::with([
                'programBeneficiary.beneficiary.user',
                'programBeneficiary.subsidyProgram',
                'itemBatches.inventoryBatch.location',
                'itemBatches.inventoryStocks' => function($q) {
                    $q->where('movement_status', 'returning_to_stock_room')
                      ->where('status', 'pending')
                      ->orderBy('occurred_at', 'desc');
                }
            ])
            ->whereHas('itemBatches.inventoryStocks', function($q) {
                $q->where('movement_status', 'returning_to_stock_room')
                  ->where('status', 'pending');
            })
            ->get();

            $formattedReturns = $pendingReturns->map(function($item) {
                $beneficiary = $item->programBeneficiary->beneficiary;
                $program = $item->programBeneficiary->subsidyProgram;
                
                // Get the return initiation record
                $returnStock = $item->itemBatches->flatMap->inventoryStocks
                    ->where('movement_status', 'returning_to_stock_room')
                    ->where('status', 'pending')
                    ->first();

                return [
                    'item_id' => $item->id,
                    'item_name' => $item->item_name,
                    'quantity' => $item->quantity,
                    'unit' => $item->unit,
                    'item_status' => $item->status,
                    'is_damage' => $item->status === 'damaged',
                    'beneficiary' => [
                        'name' => $beneficiary->user->full_name ?? 'Unknown',
                        'rsbsa_number' => $beneficiary->rsbsa_number,
                        'barangay' => $beneficiary->barangay,
                    ],
                    'program' => [
                        'id' => $program->id,
                        'title' => $program->title,
                        'barangay' => $program->barangay,
                    ],
                    'cancellation' => [
                        'type' => $item->status === 'damaged' ? 'damage_inspection' : 'cancellation',
                        'reason' => $item->remarks,
                        'cancelled_at' => $returnStock->occurred_at ?? $item->updated_at,
                        'cancelled_by' => $returnStock->transactor->full_name ?? 'Unknown',
                        'photo_url' => $item->photo_proof ? 
                            asset('distribution/' . $item->photo_proof) : null,
                    ],
                    'batches' => $item->itemBatches->map(fn($b) => [
                        'batch_id' => $b->inventory_batch_id,
                        'batch_number' => $b->inventoryBatch->batch_number,
                        'quantity' => $b->quantity,
                        'location' => $b->inventoryBatch->location->name ?? 'Unknown',
                    ]),
                    'status' => 'pending_verification',
                ];
            });

            return response()->json([
                'success' => true,
                'data' => $formattedReturns,
                'count' => $formattedReturns->count()
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching pending returns', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch pending returns',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Verify stock room return and restore inventory
     */
    public function verifyReturn(Request $request, $itemId)
{
    $request->validate([
        'photo' => 'required|string',
        'received_quantity' => 'required|numeric|min:0',    
        'damaged_quantity' => 'nullable|numeric|min:0', // Explicit damaged count for partial verification
        'condition' => 'required|in:good,damaged,partial',
        'remarks' => 'nullable|string|max:500',
    ]);

    return DB::transaction(function () use ($request, $itemId) {
        try {
            $user = Auth::user();
            
            // Only admin/coordinator can verify
            if (!in_array($user->role, ['admin', 'coordinator'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied. Only admin or coordinator can verify returns.'
                ], 403);
            }

            $item = ProgramBeneficiaryItem::with([
                'programBeneficiary.subsidyProgram',
                'itemBatches.inventoryBatch.location',
                'itemBatches.inventoryStocks' => function($q) {
                    $q->where('movement_status', 'returning_to_stock_room')
                      ->where('status', 'pending');
                }
            ])->findOrFail($itemId);

            if (!in_array($item->status, ['cancelled', 'damaged'])) {
                return response()->json([
                    'success' => false,
                    'error' => 'Item is not pending warehouse verification'
                ], 400);
            }

            $hasPendingReturn = $item->itemBatches->flatMap->inventoryStocks
                ->where('movement_status', 'returning_to_stock_room')
                ->where('status', 'pending')
                ->isNotEmpty();

            if (!$hasPendingReturn) {
                // Check if item was already verified (has verified stock records)
                // Check if any itemBatches for this item have verified stock records
                $itemBatchIds = $item->itemBatches()->withTrashed()->pluck('id');
                $hasVerifiedReturn = InventoryStock::whereIn('program_item_batch_id', $itemBatchIds)
                    ->where('movement_status', 'stock_room_verified')
                    ->where('is_verified', true)
                    ->exists();

                if ($hasVerifiedReturn) {
                    return response()->json([
                        'success' => false,
                        'error' => 'This item has already been verified. Cannot verify again.'
                    ], 400);
                }

                return response()->json([
                    'success' => false,
                    'error' => 'No pending return found for this item'
                ], 400);
            }

            if ($request->received_quantity > $item->quantity) {
                return response()->json([
                    'success' => false,
                    'error' => 'Received quantity cannot exceed original quantity'
                ], 400);
            }

            // Calculate damaged quantity for partial verification
            $damagedQuantity = 0;
            if ($request->condition === 'partial') {
                // For partial: received_quantity = good items, damaged_quantity = damaged items
                if ($request->filled('damaged_quantity')) {
                    $damagedQuantity = $request->damaged_quantity;
                    // Validate: received_quantity + damaged_quantity should equal original quantity
                    if (abs(($request->received_quantity + $damagedQuantity) - $item->quantity) > 0.01) {
                        return response()->json([
                            'success' => false,
                            'error' => sprintf(
                                'For partial verification, received quantity (%s) + damaged quantity (%s) must equal original quantity (%s)',
                                $request->received_quantity,
                                $damagedQuantity,
                                $item->quantity
                            )
                        ], 400);
                    }
                } else {
                    // If damaged_quantity not provided, calculate it: damaged = original - received (good items)
                    $damagedQuantity = $item->quantity - $request->received_quantity;
                }
            } elseif ($request->condition === 'damaged') {
                // All items are damaged
                $damagedQuantity = $item->quantity;
            }
            // For 'good' condition, damagedQuantity remains 0

            // Store stock room receipt photo
            $stockRoomPhotoPath = null;
            if ($request->filled('photo')) {
                try {
                    $stockRoomPhotoPath = $this->storeBase64Image(
                        $request->photo,
                        'stock_room_verified',
                        "stock_room_return_{$itemId}_" . time()
                    );
                } catch (\Exception $e) {
                    Log::error("Failed to store stock room photo", [
                        'error' => $e->getMessage()
                    ]);
                    return response()->json([
                        'success' => false,
                        'error' => 'Failed to store verification photo: ' . $e->getMessage()
                    ], 500);
                }
            }

            $program = $item->programBeneficiary->subsidyProgram;
            $verifiedAt = now();

            foreach ($item->itemBatches as $itemBatch) {
                $batch = $itemBatch->inventoryBatch;
                $inventoryId = $batch->inventory_id;

                $batchQuantity = $itemBatch->quantity;

                // 🔎 Determine how much (if any) should be restored to inventory
                if ($request->condition === 'damaged') {
                    // 💡 All items are damaged - NOT restored to inventory
                    $restoreQuantity = 0;
                } elseif ($request->condition === 'partial') {
                    // ✅ PARTIAL: received_quantity = GOOD items that should be restored
                    // Example: 5 items marked damage, 2 verified damaged, 3 good → restore 3
                    // Calculate proportional restore based on batch quantity
                    $restoreQuantity = round($batchQuantity * ($request->received_quantity / $item->quantity), 2);
                } else { // good
                    // ✅ All items are good - restore full batch quantity
                    $restoreQuantity = $batchQuantity;
                }

                // Current total balance BEFORE any optional restore
                $totalBalance = (float) InventoryBatch::where('inventory_id', $inventoryId)
                    ->sum('current_balance');

                // ✅ Only restore inventory for good/partial returns
                if ($restoreQuantity > 0) {
                    $batch->increment('current_balance', $restoreQuantity);
                    $totalBalance = (float) InventoryBatch::where('inventory_id', $inventoryId)
                        ->sum('current_balance');
                }
                
                // Ensure totalBalance is always a valid numeric value
                $totalBalance = is_numeric($totalBalance) && $totalBalance >= 0 ? (float) $totalBalance : 0.0;

                // Update pending return records
                $pendingStocks = InventoryStock::where('program_item_batch_id', $itemBatch->id)
                    ->where('movement_status', 'returning_to_stock_room')
                    ->where('status', 'pending')
                    ->get();

                foreach ($pendingStocks as $stock) {
                    $stock->update([
                        'status' => 'approved',
                        'is_verified' => true,
                        'movement_status' => 'stock_room_verified',
                        'running_balance' => $totalBalance,
                        'current_location' => $batch->location->name ?? 'Stock Room',
                        'approved_by' => $user->id,
                        'approved_at' => $verifiedAt,
                        'remarks' => $stock->remarks . sprintf(
                            "\nVERIFIED: %s - Condition: %s - By: %s",
                            $verifiedAt->format('Y-m-d H:i:s'),
                            $request->condition,
                            $user->full_name
                        )
                    ]);
                }

                // IMPORTANT: Do NOT update original cancelled allocation records
                // They must remain as historical audit trail showing the cancellation
                // The original cancelled transactions should stay with:
                // - movement_status = 'cancelled'
                // - status = 'rejected' or 'cancelled'
                // This preserves the complete transaction history

                // Calculate damaged quantity for this batch
                $batchDamagedQuantity = 0;
                if ($request->condition === 'damaged') {
                    // All items in this batch are damaged
                    $batchDamagedQuantity = $batchQuantity;
                } elseif ($request->condition === 'partial' && $damagedQuantity > 0) {
                    // Calculate proportional damaged quantity for this batch
                    $batchDamagedQuantity = round($batchQuantity * ($damagedQuantity / $item->quantity), 2);
                }

                // Create audit record for GOOD ITEMS RESTORED (if any)
                if ($restoreQuantity > 0) {
                    $goodItemsRemarks = sprintf(
                        "Stock Room Verification - Good Items Restored\nCondition: %s | Quantity Restored: %s %s\nVerified by: %s (%s) | Batch: %s",
                        $request->condition,
                        $restoreQuantity,
                        $item->unit,
                        $user->full_name,
                        $user->role,
                        $batch->batch_number
                    );
                    
                    if ($request->remarks) {
                        $goodItemsRemarks .= "\nNotes: " . $request->remarks;
                    }

                    InventoryStock::create([
                        'inventory_id' => $inventoryId,
                        'inventory_batch_id' => $batch->id,
                        'program_item_batch_id' => $itemBatch->id,
                        'quantity' => $restoreQuantity,
                        'movement_type' => 'stock_in',
                        'transaction_type' => 'return',
                        'unit_cost' => $batch->unit_cost,
                        'total_value' => $restoreQuantity * $batch->unit_cost,
                        'running_balance' => $totalBalance,
                        'reference_number' => 'STOCKROOM-VERIFY-GOOD-' . $itemId . '-' . $batch->id . '-' . str_replace('.', '', microtime(true)),
                        'source' => 'Field Return Verification',
                        'destination' => $batch->location->name ?? 'Stock Room',
                        'transaction_date' => $verifiedAt->toDateString(),
                        'occurred_at' => $verifiedAt,
                        'remarks' => $goodItemsRemarks,
                        'photo_url' => $stockRoomPhotoPath,
                        'status' => 'approved',
                        'is_verified' => true,
                        'movement_status' => 'stock_room_verified',
                        'current_location' => $batch->location->name ?? 'Stock Room',
                        'transacted_by' => $user->id,
                        'recorded_by' => $user->id,
                        'approved_by' => $user->id,
                        'approved_at' => $verifiedAt,
                    ]);
                }

                // Create separate audit record for DAMAGED ITEMS (even if not restored)
                // CRITICAL: Always create this record if condition is 'damaged' or if there are damaged items
                if ($request->condition === 'damaged' || ($request->condition === 'partial' && $damagedQuantity > 0)) {
                    // Determine the damaged quantity for this batch
                    $finalBatchDamagedQty = $batchDamagedQuantity;
                    
                    // Ensure we have a valid quantity - use explicit fallbacks
                    if ($request->condition === 'damaged') {
                        // For "all damaged", always use batch quantity
                        $finalBatchDamagedQty = $batchQuantity;
                    } elseif ($finalBatchDamagedQty <= 0 && $damagedQuantity > 0) {
                        // Fallback for partial: if batch calculation failed, use proportional or total
                        if ($item->itemBatches->count() == 1) {
                            // Single batch - use total damaged quantity
                            $finalBatchDamagedQty = $damagedQuantity;
                        } else {
                            // Multiple batches - recalculate proportionally
                            $finalBatchDamagedQty = round($batchQuantity * ($damagedQuantity / $item->quantity), 2);
                            // Ensure at least 1 if we have damaged items
                            if ($finalBatchDamagedQty <= 0) {
                                $finalBatchDamagedQty = 1;
                            }
                        }
                    }
                    
                    // Always create the audit record - this ensures damaged items are always audited
                    if ($finalBatchDamagedQty > 0) {
                        $damagedItemsRemarks = sprintf(
                            "Stock Room Verification - Damaged Items\nCondition: %s | Quantity Damaged: %s %s\nStatus: Not restored to inventory\nVerified by: %s (%s) | Batch: %s",
                            $request->condition,
                            $finalBatchDamagedQty,
                            $item->unit,
                            $user->full_name,
                            $user->role,
                            $batch->batch_number
                        );
                        
                        // Always include original damage report if available (for damaged or partial)
                        if ($item->remarks) {
                            $damagedItemsRemarks .= "\n\nOriginal Damage Report:\n" . $item->remarks;
                        }
                        
                        if ($request->remarks) {
                            $damagedItemsRemarks .= "\nNotes: " . $request->remarks;
                        }

                        InventoryStock::create([
                            'inventory_id' => $inventoryId,
                            'inventory_batch_id' => $batch->id,
                            'program_item_batch_id' => $itemBatch->id,
                            'quantity' => 0, // No stock movement for damaged items
                            'movement_type' => 'distribution',
                            'transaction_type' => 'damage',
                            'unit_cost' => $batch->unit_cost,
                            'total_value' => 0, // No value restored
                            'running_balance' => $totalBalance, // Balance unchanged
                            'reference_number' => 'STOCKROOM-VERIFY-DAMAGE-' . $itemId . '-' . $batch->id . '-' . str_replace('.', '', microtime(true)),
                            'source' => 'Field Return Verification',
                            'destination' => 'Damaged Items - Not Restored',
                            'transaction_date' => $verifiedAt->toDateString(),
                            'occurred_at' => $verifiedAt,
                            'remarks' => $damagedItemsRemarks,
                            'photo_url' => $stockRoomPhotoPath,
                            'status' => 'approved',
                            'is_verified' => true,
                            'movement_status' => 'stock_room_verified',
                            'current_location' => 'Damaged Items - Not Restored',
                            'transacted_by' => $user->id,
                            'recorded_by' => $user->id,
                            'approved_by' => $user->id,
                            'approved_at' => $verifiedAt,
                        ]);
                    }
                }

            }

            // Delete batch allocations (safe after verification)
            $item->itemBatches()->delete();

            // Build verification note with clear breakdown (professional format, no emojis)
            $verificationNote = sprintf(
                "\n\nVERIFIED: %s\nCondition: %s | Received: %s %s",
                $verifiedAt->format('Y-m-d H:i:s'),
                $request->condition,
                $request->received_quantity,
                $item->unit
            );

            if ($request->condition === 'partial' && $damagedQuantity > 0) {
                $verificationNote .= sprintf(
                    "\nRestored to Stock: %s %s | Damaged (Not Restored): %s %s",
                    $request->received_quantity,
                    $item->unit,
                    $damagedQuantity,
                    $item->unit
                );
            } elseif ($request->condition === 'damaged') {
                $verificationNote .= sprintf(
                    "\nAll %s %s confirmed damaged - NOT restored to stock",
                    $item->quantity,
                    $item->unit
                );
            } else {
                $verificationNote .= sprintf(
                    "\nAll %s %s restored to stock",
                    $request->received_quantity,
                    $item->unit
                );
            }

            $verificationNote .= sprintf(
                "\nVerified by: %s (%s)%s",
                $user->full_name,
                $user->role,
                $request->remarks ? "\nNotes: {$request->remarks}" : ''
            );
            
            $item->update([
                'remarks' => $item->remarks . $verificationNote
            ]);

            // Calculate total restored quantity across all batches
            $totalRestoredQuantity = 0;
            foreach ($item->itemBatches()->withTrashed()->get() as $ib) {
                $batchQty = $ib->quantity;
                if ($request->condition === 'damaged') {
                    $totalRestoredQuantity += 0;
                } elseif ($request->condition === 'partial') {
                    $totalRestoredQuantity += round($batchQty * ($request->received_quantity / $item->quantity), 2);
                } else {
                    $totalRestoredQuantity += $batchQty;
                }
            }

            $responseMessage = 'Stock verified successfully.';
            if ($request->condition === 'partial' && $damagedQuantity > 0) {
                $responseMessage = sprintf(
                    'Stock verified successfully. %s %s restored to inventory, %s %s damaged (audited but not restored).',
                    $request->received_quantity,
                    $item->unit,
                    $damagedQuantity,
                    $item->unit
                );
            } elseif ($request->condition === 'damaged') {
                $responseMessage = sprintf(
                    'Stock verified successfully. All %s %s confirmed damaged - audited but NOT restored to inventory.',
                    $item->quantity,
                    $item->unit
                );
            } else {
                $responseMessage = sprintf(
                    'Stock verified successfully. All %s %s restored to inventory.',
                    $request->received_quantity,
                    $item->unit
                );
            }

            return response()->json([
                'success' => true,
                'message' => $responseMessage,
                'data' => [
                    'item_id' => $item->id,
                    'original_quantity' => $item->quantity,
                    'received_quantity' => $request->received_quantity,
                    'damaged_quantity' => $damagedQuantity,
                    'restored_quantity' => $totalRestoredQuantity,
                    'condition' => $request->condition,
                    'verified_by' => $user->full_name,
                    'verified_by_role' => $user->role,
                    'verified_at' => $verifiedAt->toDateTimeString(),
                    'stock_room_photo_url' => $stockRoomPhotoPath 
                        ? asset('distribution/' . $stockRoomPhotoPath)
                        : null,
                    'batches_restored' => $item->itemBatches()->withTrashed()->count(),
                    'inventory_restored' => $totalRestoredQuantity > 0,
                    'available_for_reassignment' => $totalRestoredQuantity > 0
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error verifying stock room return', [
                'item_id' => $itemId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to verify return: ' . $e->getMessage()
            ], 500);
        }
    });
}

    /**
     * Get damaged items for a specific program (optionally filtered by beneficiary)
     */
    public function getProgramDamagedItems(Request $request, $programId)
    {
        try {
            $user = Auth::user();

            // Only admin/coordinator can access
            if (!in_array($user->role, ['admin', 'coordinator'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied. Only admin or coordinator can view damaged items.'
                ], 403);
            }

            $onlyPendingReturn = $request->boolean('only_pending_return', false);
            $beneficiaryName = $request->input('beneficiary_name');
            $rsbsaNumber = $request->input('rsbsa_number');

            $query = ProgramBeneficiaryItem::with([
                    'programBeneficiary.beneficiary.user',
                    'programBeneficiary.subsidyProgram',
                    'itemBatches.inventoryBatch.location',
                    'itemBatches.inventoryStocks' => function ($q) {
                        $q->orderByRaw('COALESCE(occurred_at, created_at) DESC');
                    }
                ])
                ->where('status', 'damaged')
                ->whereHas('programBeneficiary.subsidyProgram', function ($q) use ($programId) {
                    $q->where('id', $programId);
                });

            if ($onlyPendingReturn) {
                $query->whereHas('itemBatches.inventoryStocks', function ($q) {
                    $q->where('movement_status', 'returning_to_stock_room')
                      ->where('status', 'pending');
                });
            }

            if ($beneficiaryName) {
                $name = strtolower($beneficiaryName);
                $query->whereHas('programBeneficiary.beneficiary.user', function ($q) use ($name) {
                    $q->whereRaw('LOWER(CONCAT_WS(" ", fname, mname, lname, extension_name)) LIKE ?', ["%{$name}%"]);
                });
            }

            if ($rsbsaNumber) {
                $query->whereHas('programBeneficiary.beneficiary', function ($q) use ($rsbsaNumber) {
                    $q->where('rsbsa_number', 'like', '%' . $rsbsaNumber . '%');
                });
            }

            $damagedItems = $query->get();

            $formatted = $damagedItems->map(function ($item) {
                $beneficiary = $item->programBeneficiary->beneficiary;
                $program = $item->programBeneficiary->subsidyProgram;

                $pendingReturn = $item->itemBatches->flatMap->inventoryStocks
                    ->where('movement_status', 'returning_to_stock_room')
                    ->where('status', 'pending')
                    ->first();

                return [
                    'item_id' => $item->id,
                    'item_name' => $item->item_name,
                    'quantity' => $item->quantity,
                    'unit' => $item->unit,
                    'item_status' => $item->status,
                    'is_damage' => true,
                    'beneficiary' => [
                        'name' => $beneficiary->user->full_name ?? 'Unknown',
                        'rsbsa_number' => $beneficiary->rsbsa_number,
                        'barangay' => $beneficiary->barangay,
                    ],
                    'program' => [
                        'id' => $program->id,
                        'title' => $program->title,
                        'barangay' => $program->barangay,
                    ],
                    'damage' => [
                        'reason' => $item->remarks,
                        'reported_at' => optional($item->updated_at)->toDateTimeString(),
                        'photo_url' => $item->photo_proof
                            ? asset('distribution/' . $item->photo_proof)
                            : null,
                    ],
                    'has_pending_return' => (bool) $pendingReturn,
                    'pending_return' => $pendingReturn ? [
                        'occurred_at' => optional($pendingReturn->occurred_at)->toDateTimeString(),
                        'reference_number' => $pendingReturn->reference_number,
                        'current_location' => $pendingReturn->current_location,
                        'status' => $pendingReturn->status,
                    ] : null,
                    'batches' => $item->itemBatches->map(fn ($b) => [
                        'batch_id' => $b->inventory_batch_id,
                        'batch_number' => $b->inventoryBatch->batch_number,
                        'quantity' => $b->quantity,
                        'location' => $b->inventoryBatch->location->name ?? 'Unknown',
                    ]),
                ];
            });

            return response()->json([
                'success' => true,
                'data' => $formatted,
                'count' => $formatted->count(),
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching program damaged items', [
                'program_id' => $programId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch program damaged items',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get verification history
     */
    public function getVerificationHistory($itemId)
    {
        try {
            $user = Auth::user();
            
            // Only admin/coordinator can access
            if (!in_array($user->role, ['admin', 'coordinator'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access denied.'
                ], 403);
            }

            $item = ProgramBeneficiaryItem::with([
                'programBeneficiary.beneficiary.user',
                'itemBatches.inventoryBatch.location',
                'itemBatches.inventoryStocks' => function($q) {
                    $q->whereIn('movement_status', ['returning_to_stock_room', 'stock_room_verified'])
                      ->orderBy('occurred_at', 'asc');
                },
                'itemBatches.inventoryStocks.transactor',
                'itemBatches.inventoryStocks.approver'
            ])->findOrFail($itemId);

            $timeline = $item->itemBatches->flatMap(function($ib) {
                return $ib->inventoryStocks->map(function($stock) {
                    return [
                        'id' => $stock->id,
                        'timestamp' => $stock->occurred_at->toDateTimeString(),
                        'action' => $this->getActionLabel($stock->movement_status),
                        'person' => $stock->transactor->full_name ?? 'System',
                        'person_role' => $stock->transactor->role ?? null,
                        'approver' => $stock->approver->full_name ?? null,
                        'approver_role' => $stock->approver->role ?? null,
                        'location' => $stock->current_location,
                        'status' => $stock->status,
                        'movement_status' => $stock->movement_status,
                        'remarks' => $stock->remarks,
                        'photo_url' => $stock->photo_url 
                            ? asset('distribution/' . $stock->photo_url)
                            : null,
                    ];
                });
            })->sortBy('timestamp')->values();

            return response()->json([
                'success' => true,
                'data' => [
                    'item' => [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'quantity' => $item->quantity,
                        'unit' => $item->unit,
                        'status' => $item->status,
                    ],
                    'beneficiary' => [
                        'name' => $item->programBeneficiary->beneficiary->user->full_name ?? 'Unknown',
                        'rsbsa_number' => $item->programBeneficiary->beneficiary->rsbsa_number,
                    ],
                    'timeline' => $timeline
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching verification history', [
                'item_id' => $itemId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to fetch history: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Store Base64 Image
     */
    private function storeBase64Image($base64String, $directory, $filename)
    {
        try {
            if (preg_match('/^data:image\/(\w+);base64,/', $base64String, $matches)) {
                $imageData = substr($base64String, strpos($base64String, ',') + 1);
                $extension = strtolower($matches[1]);
            } else {
                $imageData = $base64String;
                $extension = 'jpg';
            }

            $decodedImage = base64_decode($imageData);

            if ($decodedImage === false) {
                throw new \Exception('Invalid base64 string');
            }

            $fullFilename = $filename . '.' . $extension;
            $filePath = $directory . '/' . $fullFilename;

            $fullPath = public_path('distribution/' . $directory);
            if (!file_exists($fullPath)) {
                mkdir($fullPath, 0775, true);
            }

            Storage::disk('distribution')->put($filePath, $decodedImage);

            return $filePath;

        } catch (\Exception $e) {
            Log::error('Error storing image', [
                'directory' => $directory,
                'filename' => $filename,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * Get Action Label for Movement Status
     */
    private function getActionLabel($movementStatus)
    {
        return match($movementStatus) {
            'returning_to_stock_room' => 'Return Initiated by Coordinator',
            'stock_room_verified' => 'Stock Room Verified Receipt',
            'out_for_delivery' => 'Out for Delivery',
            'delivered' => 'Successfully Delivered',
            default => ucwords(str_replace('_', ' ', $movementStatus))
        };
    }
}