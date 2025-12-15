<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ProgramBeneficiary;
use App\Models\ProgramBeneficiaryItem;
use App\Models\InventoryBatch;
use App\Models\ProgramItemBatch;
use App\Models\InventoryStock;
use App\Models\Inventory;
use App\Models\BeneficiaryDetail;
use App\Models\SubsidyProgram;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class SubsidyProgramController extends Controller
{
    public function __construct(
        private readonly NotificationService $notificationService
    ) {
    }
    // ═══════════════════════════════════════════════════════════
    //  INDEX - List all subsidy programs
    // ═══════════════════════════════════════════════════════════
  public function index(Request $request)
{
    $user = Auth::user();
    
    // Check if user is authenticated
    if (!$user) {
        return response()->json([
            'success' => false,
            'message' => 'Unauthenticated'
        ], 401);
    }

    // Check if user has required role
    if (!in_array($user->role, ['coordinator', 'admin'])) {
        return response()->json([
            'success' => false,
            'message' => 'Access denied. Coordinator or Admin role required.'
        ], 403);
    }

    $query = SubsidyProgram::with([
        'creator' => function($query) {
            $query->select('id', 'fname', 'lname', 'mname', 'extension_name', 'role', 'sector_id')
                  ->with('sector:id,sector_name');
        },
        'approver:id,fname,lname,mname,extension_name',
    ])->select([
        'id', 'title', 'description', 'start_date', 'end_date',
        'status', 'barangay', 'approval_status', 'created_by',
        'approved_by', 'approved_at', 'created_at'
    ]);

    // Coordinators can only see their own programs
    // Admins can see all programs
    if ($user->role === 'coordinator') {
        $query->where('created_by', $user->id);
    }

    if ($request->filled('status')) {
        $query->whereIn('status', explode(',', $request->status));
    }

    if ($request->filled('approval_status')) {
        $query->where('approval_status', $request->approval_status);
    }

    if ($request->filled('barangay')) {
        $query->where('barangay', $request->barangay);
    }

    $programs = $query->orderByDesc('id')->get();

    $programs->each(function ($program) {
        $program->total_beneficiaries = $program->total_beneficiaries;
        $program->total_items = $program->total_items;
        $program->distributed_items = $program->distributed_items;
        $program->progress_percentage = $program->progress_percentage;
    });

    return response()->json([
        'success' => true,
        'data' => $programs
    ]);
}

    // ═══════════════════════════════════════════════════════════
    //  STORE - Create new program WITH FIXED batch allocation
    // ═══════════════════════════════════════════════════════════
    public function store(Request $request)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'barangay' => 'nullable|string|max:100',

            'beneficiaries' => 'required|array|min:1',
            'beneficiaries.*.beneficiary_id' => 'required|exists:beneficiary_details,id',
            'beneficiaries.*.items' => 'required|array|min:1',
            'beneficiaries.*.items.*.item_name' => 'required|string',
            'beneficiaries.*.items.*.quantity' => 'required|numeric|min:0.01',
            'beneficiaries.*.items.*.unit' => 'required|string',
            'beneficiaries.*.items.*.inventory_id' => 'required|exists:inventories,id',
            'beneficiaries.*.items.*.unit_value' => 'nullable|numeric|min:0',
            'beneficiaries.*.items.*.total_value' => 'nullable|numeric|min:0',
            'beneficiaries.*.items.*.assistance_type' => 'nullable|string',
            
            // ✅ NEW: Accept manual batch allocations from frontend
            'beneficiaries.*.items.*.batch_allocations' => 'required|array|min:1',
            'beneficiaries.*.items.*.batch_allocations.*.batch_id' => 'required|exists:inventory_batches,id',
            'beneficiaries.*.items.*.batch_allocations.*.quantity' => 'required|numeric|min:0.01',
        ]);

        try {
            $programId = null;
            
            $response = DB::transaction(function () use ($request, &$programId) {
                // ✅ Validate stock first
                $this->validateInventoryAvailability($request->beneficiaries);

                // Create new program
                $program = SubsidyProgram::create([
                    'title' => $request->title,
                    'description' => $request->description,
                    'start_date' => $request->start_date,
                    'end_date' => $request->end_date,
                    'barangay' => $request->barangay,
                    'status' => 'pending',
                    'approval_status' => 'pending',
                    'created_by' => Auth::id(),
                ]);

                $programId = $program->id;
                Log::info('Program created', ['program_id' => $program->id]);

                // Add beneficiaries and allocate batches MANUALLY
                foreach ($request->beneficiaries as $beneficiaryData) {
                    $programBeneficiary = ProgramBeneficiary::create([
                        'subsidy_program_id' => $program->id,
                        'beneficiary_id' => $beneficiaryData['beneficiary_id'],
                    ]);

                    foreach ($beneficiaryData['items'] as $itemData) {
                        // Use total_value from request if provided, otherwise calculate it
                        $totalValue = isset($itemData['total_value']) && $itemData['total_value'] > 0
                            ? $itemData['total_value']
                            : ($itemData['quantity'] * ($itemData['unit_value'] ?? 0));
                        
                        $item = ProgramBeneficiaryItem::create([
                            'program_beneficiary_id' => $programBeneficiary->id,
                            'inventory_id' => $itemData['inventory_id'],
                            'item_name' => $itemData['item_name'],
                            'assistance_type' => $itemData['assistance_type'] ?? 'aid',
                            'quantity' => $itemData['quantity'],
                            'unit' => $itemData['unit'],
                            'unit_value' => $itemData['unit_value'] ?? 0,
                            'total_value' => $totalValue,
                            'status' => 'pending',
                        ]);

                        // ✅ FIX: Use MANUAL batch allocations from frontend
                        $this->allocateManualBatchesToItem($item, $itemData, $program);
                    }
                }

                $program->load([
                    'beneficiaries.beneficiary.user:id,fname,lname,mname,extension_name',
                    'beneficiaries.items.inventory:id,item_name,unit_of_measure',
                    'beneficiaries.items.itemBatches.inventoryBatch.location'
                ]);

                return response()->json([
                    'success' => true,
                    'message' => 'Subsidy program created successfully with manual batch allocations',
                    'program' => $program
                ], 201);
            });
            
            // ✅ Notify admins AFTER transaction commits successfully
            // Use try-catch so notification failure doesn't affect the response
            if ($programId) {
                try {
                    $program = SubsidyProgram::with('creator')->find($programId);
                    if ($program) {
                        $this->notifyAdminsAboutProgram($program);
                    }
                } catch (\Throwable $e) {
                    // Log but don't fail the request if notification fails
                    Log::error('Failed to notify admins about subsidy program creation', [
                        'program_id' => $programId,
                        'error' => $e->getMessage(),
                        'trace' => $e->getTraceAsString(),
                    ]);
                }
            }
            
            return $response;
        } catch (\Throwable $e) {
            Log::error('Error creating program', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    private function allocateManualBatchesToItem($item, $itemData, $program)
    {
        $inventoryId = $itemData['inventory_id'];
        $batchAllocations = $itemData['batch_allocations'];

        Log::info('Starting MANUAL batch allocation', [
            'item_id' => $item->id,
            'inventory_id' => $inventoryId,
            'program_id' => $program->id,
            'batch_count' => count($batchAllocations),
            'allocations' => $batchAllocations
        ]);

        foreach ($batchAllocations as $allocation) {
            $batchId = $allocation['batch_id'];
            $quantity = $allocation['quantity'];

            // ✅ GET BATCH WITH LOCK
            $batch = InventoryBatch::where('id', $batchId)
                ->where('inventory_id', $inventoryId)
                ->lockForUpdate()
                ->first();

            if (!$batch) {
                throw new \Exception("Batch #{$batchId} not found or doesn't belong to inventory #{$inventoryId}");
            }

            // ✅ CRITICAL FIX: Use current_balance directly (simplest & most accurate)
            // Within transaction with lock, current_balance reflects TRUE available quantity
            // It already accounts for:
            // - All previous allocations in this transaction
            // - All allocations from other programs
            // - No need for complex reserved calculations!
            $availableQty = max(0, $batch->current_balance);

            Log::info('Batch availability check', [
                'batch_id' => $batch->id,
                'batch_number' => $batch->batch_number,
                'source' => $batch->source,
                'current_balance' => $batch->current_balance,
                'available' => $availableQty,
                'requesting' => $quantity,
                'note' => 'Using current_balance with transaction lock'
            ]);

            // ✅ VALIDATE AGAINST AVAILABLE QUANTITY
            if ($availableQty < $quantity) {
                throw new \Exception(
                    "⚠️ INSUFFICIENT STOCK IN BATCH '{$batch->batch_number}'\n\n" .
                    "Stock Breakdown:\n" .
                    "├─ Available in Warehouse: {$availableQty} bags\n" .
                    "└─ You tried to allocate: {$quantity} bags\n\n" .
                    "❌ Shortage: " . ($quantity - $availableQty) . " bags"
                );
            }

            if ($batch->is_expired) {
                throw new \Exception("Cannot allocate from expired batch '{$batch->batch_number}'");
            }

            // ✅ CREATE PROGRAM-BATCH LINK
            $programBatch = ProgramItemBatch::create([
                'program_beneficiary_item_id' => $item->id,
                'inventory_batch_id' => $batch->id,
                'quantity' => $quantity
            ]);

            // ✅ UPDATE BATCH BALANCE
            $newBatchBalance = $batch->current_balance - $quantity;
            $batch->update(['current_balance' => $newBatchBalance]);

            Log::info('Batch balance updated', [
                'batch_id' => $batch->id,
                'batch_number' => $batch->batch_number,
                'old_balance' => $batch->current_balance + $quantity,
                'allocated' => $quantity,
                'new_balance' => $newBatchBalance
            ]);

            // ✅ CALCULATE TOTAL INVENTORY BALANCE (across all batches)
            $totalInventoryBalance = InventoryBatch::where('inventory_id', $inventoryId)
                ->sum('current_balance');

            // ✅ RECORD STOCK MOVEMENT
            InventoryStock::create([
                'inventory_id' => $inventoryId,
                'inventory_batch_id' => $batch->id,
                'program_item_batch_id' => $programBatch->id,
                'quantity' => -$quantity,
                'movement_type' => 'distribution',
                'transaction_type' => 'distribution',
                'unit_cost' => $batch->unit_cost,
                'total_value' => -($quantity * $batch->unit_cost),
                'running_balance' => $totalInventoryBalance,
                'reference_number' => 'DIST-' . $program->id,
                'source' => $batch->location->name ?? 'Warehouse',
                'destination' => 'Barangay ' . ($program->barangay ?? 'Unknown'),
                'transaction_date' => now()->toDateString(),
                'occurred_at' => now(),
                'remarks' => "Stock allocated for distribution via {$program->title}",
                'status' => 'pending',
                'movement_status' => 'allocated',
                'current_location' => $batch->location->name ?? 'Warehouse',
                'transacted_by' => Auth::id(),
                'recorded_by' => Auth::id(),
            ]);

            Log::info('Stock movement recorded', [
                'inventory_id' => $inventoryId,
                'batch_id' => $batch->id,
                'batch_source' => $batch->source,
                'allocated' => $quantity,
                'batch_new_balance' => $newBatchBalance,
                'total_inventory_balance' => $totalInventoryBalance
            ]);
        }

        // ✅ VERIFY TOTAL ALLOCATION MATCHES ITEM QUANTITY
        $totalAllocated = collect($batchAllocations)->sum('quantity');
        if ($totalAllocated != $itemData['quantity']) {
            throw new \Exception(
                "Batch allocation mismatch. " .
                "Item quantity: {$itemData['quantity']}, Total allocated: {$totalAllocated}"
            );
        }

        Log::info('Manual allocation complete', [
            'item_id' => $item->id,
            'item_name' => $itemData['item_name'],
            'total_allocated' => $totalAllocated,
            'batch_count' => count($batchAllocations),
            'batches' => collect($batchAllocations)->pluck('batch_id')->toArray()
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ FIXED: VALIDATE INVENTORY AVAILABILITY
    // ═══════════════════════════════════════════════════════════
    private function validateInventoryAvailability($beneficiaries)
    {
        Log::info('Validating inventory availability with manual batch selections');

        foreach ($beneficiaries as $beneficiary) {
            foreach ($beneficiary['items'] as $item) {
                $inventoryId = $item['inventory_id'];
                $batchAllocations = $item['batch_allocations'];
                $totalRequested = $item['quantity'];

                // ✅ Validate each batch allocation
                foreach ($batchAllocations as $allocation) {
                    $batch = InventoryBatch::find($allocation['batch_id']);

                    if (!$batch) {
                        throw new \Exception("Batch #{$allocation['batch_id']} not found");
                    }

                    if ($batch->inventory_id != $inventoryId) {
                        throw new \Exception(
                            "Batch '{$batch->batch_number}' does not belong to inventory #{$inventoryId}"
                        );
                    }

                    if ($batch->is_expired) {
                        throw new \Exception("Batch '{$batch->batch_number}' is expired");
                    }

                    if ($batch->current_balance < $allocation['quantity']) {
                        throw new \Exception(
                            "Insufficient stock in batch '{$batch->batch_number}'. " .
                            "Available: {$batch->current_balance}, Requested: {$allocation['quantity']}"
                        );
                    }
                }

                // ✅ Verify total allocation matches item quantity
                $totalAllocated = collect($batchAllocations)->sum('quantity');
                if ($totalAllocated != $totalRequested) {
                    throw new \Exception(
                        "Batch allocation mismatch for '{$item['item_name']}'. " .
                        "Item quantity: {$totalRequested}, Total allocated: {$totalAllocated}"
                    );
                }

                Log::info('Batch allocation validated', [
                    'inventory_id' => $inventoryId,
                    'item_name' => $item['item_name'],
                    'total_quantity' => $totalRequested,
                    'batch_count' => count($batchAllocations)
                ]);
            }
        }

        Log::info('All batch allocations validated successfully');
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ FIXED: RESTORE INVENTORY (used by reject/cancel/destroy)
    // ═══════════════════════════════════════════════════════════
   private function restoreProgramInventory($program)
{
    Log::info('🔄 Restoring program inventory', ['program_id' => $program->id]);

    // ✅ Track which program_item_batch records we've already processed
    $processedBatches = [];
    $restoredBatches = []; // For logging summary

    foreach ($program->beneficiaries as $pb) {
        foreach ($pb->items as $item) {
            // ✅ Skip already distributed items (can't be returned)
            if ($item->status === 'distributed') {
                Log::info('⏭️ Skipping distributed item', [
                    'item_id' => $item->id,
                    'beneficiary' => $pb->beneficiary_id
                ]);
                continue;
            }
            
            foreach ($item->itemBatches as $ib) {
                // ✅ CRITICAL FIX: Skip if we've already processed this batch allocation
                if (isset($processedBatches[$ib->id])) {
                    Log::warning('⚠️ Skipping duplicate batch processing', [
                        'program_item_batch_id' => $ib->id,
                        'item_id' => $item->id,
                        'batch_id' => $ib->inventory_batch_id
                    ]);
                    continue;
                }

                // ✅ Mark this batch allocation as processed
                $processedBatches[$ib->id] = true;

                $batch = $ib->inventoryBatch;
                $inventoryId = $batch->inventory_id;

                Log::info('♻️ Restoring batch allocation', [
                    'program_item_batch_id' => $ib->id,
                    'batch_id' => $batch->id,
                    'batch_number' => $batch->batch_number,
                    'quantity' => $ib->quantity,
                    'old_balance' => $batch->current_balance
                ]);

                // ✅ 1. Update batch balance
                $oldBalance = $batch->current_balance;
                $batch->increment('current_balance', $ib->quantity);
                $batch->refresh(); // Get updated balance

                // ✅ 2. Calculate new total inventory balance
                $totalInventoryBalance = InventoryBatch::where('inventory_id', $inventoryId)
                    ->sum('current_balance');

                // ✅ 3. Cancel original allocation transactions
                $stocksToCancel = InventoryStock::where('program_item_batch_id', $ib->id)
                    ->where('movement_type', 'distribution')
                    ->where('movement_status', 'allocated')
                    ->whereNull('cancelled_at') // ✅ Only cancel non-cancelled records
                    ->get();
                    
                foreach ($stocksToCancel as $stock) {
                    $stock->update([
                        'status' => 'cancelled',
                        'movement_status' => 'cancelled',
                        'cancelled_at' => now(),
                        'cancellation_reason' => "Program #{$program->id} deleted - stock returned to warehouse",
                    ]);

                    Log::info('❌ Cancelled allocation stock', [
                        'stock_id' => $stock->id,
                        'reference' => $stock->reference_number
                    ]);
                }

                // ✅ 4. CREATE RETURN TRANSACTION (ONCE PER BATCH ALLOCATION!)
                $returnStock = InventoryStock::create([
                    'inventory_id' => $inventoryId,
                    'inventory_batch_id' => $batch->id,
                    'program_item_batch_id' => $ib->id,
                    
                    // ✅ Positive quantity for stock_in
                    'quantity' => $ib->quantity,
                    'movement_type' => 'stock_in',
                    'transaction_type' => 'return',
                    
                    'unit_cost' => $batch->unit_cost,
                    'total_value' => $ib->quantity * $batch->unit_cost,
                    'running_balance' => $totalInventoryBalance,
                    
                    'reference_number' => 'RETURN-PROG-' . $program->id . '-PIB-' . $ib->id, // ✅ Unique reference
                    'source' => 'Program Cancellation',
                    'destination' => $batch->location->name ?? 'Warehouse',
                    
                    'transaction_date' => now()->toDateString(),
                    'occurred_at' => now(),
                    
                    'remarks' => "Stock returned from deleted program: {$program->title} (PIB #{$ib->id})",
                    
                    // ✅ Mark as approved (automatic system return)
                    'status' => 'approved',
                    'movement_status' => 'returned',
                    
                    'current_location' => $batch->location->name ?? 'Warehouse',
                    'transacted_by' => Auth::id(),
                    'recorded_by' => Auth::id(),
                ]);

                // ✅ Track for summary
                $restoredBatches[] = [
                    'batch_number' => $batch->batch_number,
                    'quantity' => $ib->quantity,
                    'old_balance' => $oldBalance,
                    'new_balance' => $batch->current_balance,
                    'stock_id' => $returnStock->id,
                ];

                Log::info('✅ Batch restored successfully', [
                    'program_item_batch_id' => $ib->id,
                    'batch_id' => $batch->id,
                    'batch_number' => $batch->batch_number,
                    'quantity_returned' => $ib->quantity,
                    'balance_change' => "{$oldBalance} → {$batch->current_balance}",
                    'stock_record_id' => $returnStock->id,
                ]);
            }
        }
    }

    Log::info('✅ Inventory restoration complete', [
        'program_id' => $program->id,
        'total_batches_processed' => count($processedBatches),
        'total_return_transactions_created' => count($restoredBatches),
        'restored_batches_summary' => $restoredBatches
    ]);
}

    // ═══════════════════════════════════════════════════════════
    //  UPDATE PROGRAM
    // ═══════════════════════════════════════════════════════════
    public function update(Request $request, $id)
    {
        $program = SubsidyProgram::findOrFail($id);

        if ($program->approval_status === 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot edit approved programs'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'start_date' => 'sometimes|required|date',
            'end_date' => 'sometimes|required|date|after_or_equal:start_date',
            'barangay' => 'sometimes|required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $program->update($request->only([
            'title', 'description', 'start_date', 'end_date', 'barangay'
        ]));

        Log::info('Program updated', [
            'program_id' => $program->id,
            'updated_by' => Auth::id()
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Program updated successfully',
            'program' => $program->load('creator:id,fname,lname,mname,extension_name')
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  DESTROY PROGRAM (with inventory restore)
    // ═══════════════════════════════════════════════════════════
    public function destroy($id)
    {
        $program = SubsidyProgram::findOrFail($id);

        if ($program->approval_status === 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete approved programs'
            ], 403);
        }

        return DB::transaction(function () use ($program) {
            // ✅ Restore inventory first
            $this->restoreProgramInventory($program);

            // Delete related records
            $program->beneficiaries()->each(function ($pb) {
                $pb->items()->each(function ($item) {
                    $item->itemBatches()->delete();
                });
                $pb->items()->delete();
            });

            $program->beneficiaries()->delete();
            $program->delete();

            Log::info('Program deleted and inventory restored', [
                'program_id' => $program->id,
                'deleted_by' => Auth::id()
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Program deleted successfully and inventory restored'
            ]);
        });
    }

    // ═══════════════════════════════════════════════════════════
    //  APPROVE PROGRAM
    // ═══════════════════════════════════════════════════════════
    public function approve($id)
    {
        $program = SubsidyProgram::findOrFail($id);

        if ($program->approval_status === 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Program already approved'
            ], 400);
        }

        // ✅ Determine status based on start_date
        $status = Carbon::parse($program->start_date)->isToday() || Carbon::parse($program->start_date)->isPast()
            ? 'ongoing'
            : 'pending';

        $program->update([
            'approval_status' => 'approved',
            'approved_by' => Auth::id(),
            'approved_at' => now(),
            'status' => $status, // ✅ Smart status based on start date
        ]);

        Log::info('Program approved', [
            'program_id' => $program->id,
            'approved_by' => Auth::id(),
            'status' => $status
        ]);

        $this->notifyCreatorAboutProgramStatus($program, 'approved');

        return response()->json([
            'success' => true,
            'message' => 'Program approved successfully',
            'program' => $program->load('approver:id,fname,lname,mname,extension_name')
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  REJECT PROGRAM (with inventory restore)
    // ═══════════════════════════════════════════════════════════
    public function reject(Request $request, $id)
    {
        $request->validate(['reason' => 'required|string|max:500']);

        $program = SubsidyProgram::findOrFail($id);

        if ($program->approval_status !== 'pending') {
            return response()->json([
                'success' => false,
                'message' => 'Only pending programs can be rejected'
            ], 400);
        }

        return DB::transaction(function () use ($program, $request) {
            // ✅ Restore inventory
            $this->restoreProgramInventory($program);

            $program->update([
                'approval_status' => 'rejected',
                'status' => 'cancelled',
                'description' => $program->description .
                    "\n\nRejection Reason: " . $request->reason
            ]);

            Log::info('Program rejected', [
                'program_id' => $program->id,
                'rejected_by' => Auth::id(),
                'reason' => $request->reason
            ]);

            $this->notifyCreatorAboutProgramStatus($program, 'rejected');

            return response()->json([
                'success' => true,
                'message' => 'Program rejected and inventory restored'
            ]);
        });
    }

    // ═══════════════════════════════════════════════════════════
    //  CANCEL PROGRAM (with inventory restore)
    // ═══════════════════════════════════════════════════════════
    public function cancel(Request $request, $id)
    {
        $request->validate(['reason' => 'nullable|string|max:500']);
        $program = SubsidyProgram::findOrFail($id);

        return DB::transaction(function () use ($program, $request) {
            // ✅ Restore inventory
            $this->restoreProgramInventory($program);

            $program->update([
                'status' => 'cancelled',
                'description' => $program->description .
                    ($request->reason ? "\n\nCancellation Reason: " . $request->reason : '')
            ]);

            Log::info('Program cancelled', [
                'program_id' => $program->id,
                'cancelled_by' => Auth::id()
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Program cancelled successfully'
            ]);
        });
    }

    // ═══════════════════════════════════════════════════════════
    //  COMPLETE PROGRAM
    // ═══════════════════════════════════════════════════════════
    public function complete($id)
    {
        $program = SubsidyProgram::findOrFail($id);

        if ($program->status !== 'ongoing') {
            return response()->json([
                'success' => false,
                'message' => 'Only ongoing programs can be completed'
            ], 400);
        }

        $program->update(['status' => 'completed']);

        Log::info('Program completed', [
            'program_id' => $program->id,
            'completed_by' => Auth::id()
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Program marked as completed'
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  SHOW PROGRAM DETAILS
    // ═══════════════════════════════════════════════════════════
    public function show($id)
    {
        try {
            $program = SubsidyProgram::with([
                'creator:id,fname,lname,mname,extension_name,role',
                'creator.sector:id,sector_name',
                'beneficiaries.beneficiary.user',
                'beneficiaries.items.inventory',
                'beneficiaries.items.itemBatches.inventoryBatch.location',
                'beneficiaries.items.distributor',
            ])->findOrFail($id);

            $response = [
                'program' => [
                    'id' => $program->id,
                    'title' => $program->title,
                    'description' => $program->description,
                    'status' => $program->status,
                    'approval_status' => $program->approval_status,
                    'start_date' => $program->start_date?->toDateString(),
                    'end_date' => $program->end_date?->toDateString(),
                    'barangay' => $program->barangay, // ✅ Program location
                    'created_at' => $program->created_at?->toDateTimeString(),
                    'creator' => $program->creator ? [
                        'id' => $program->creator->id,
                        'fname' => $program->creator->fname,
                        'mname' => $program->creator->mname,
                        'lname' => $program->creator->lname,
                        'extension_name' => $program->creator->extension_name,
                        'role' => $program->creator->role,
                        'sector' => $program->creator->sector ? [
                            'id' => $program->creator->sector->id,
                            'sector_name' => $program->creator->sector->sector_name,
                        ] : null,
                    ] : null,
                    'beneficiaries' => $program->beneficiaries->map(function ($beneficiary) {
                        $user = $beneficiary->beneficiary?->user;
                        return [
                            'id' => $beneficiary->id,
                            'full_name' => $user?->full_name 
                                ?? trim(implode(' ', array_filter([
                                    $user?->fname ?? null,
                                    $user?->lname ?? null
                                ]))) 
                                ?? 'Unknown Beneficiary',
                            'rsbsa_number' => $beneficiary->beneficiary?->rsbsa_number ?? 'N/A',
                            
                            // ✅ ADDED: Contact information
                            'contact_number' => $beneficiary->beneficiary?->contact_number ?? null,
                            
                            // ✅ ADDED: Address information
                            'barangay' => $beneficiary->beneficiary?->barangay ?? null,
                            'municipality' => $beneficiary->beneficiary?->municipality ?? null,
                            
                            'progress_percentage' => $beneficiary->progress_percentage,
                            'is_fully_distributed' => $beneficiary->is_fully_distributed,
                            'items' => $beneficiary->items->map(function ($item) {
                                return [
                                    'id' => $item->id,
                                    'item_name' => $item->display_item_name,
                                    'unit' => $item->display_unit,
                                    'quantity' => $item->quantity,
                                    'allocated_quantity' => $item->allocated_quantity,
                                    'remaining_quantity' => $item->remaining_quantity,
                                    'status' => $item->status,
                                    'total_value' => $item->total_value ?? null,
                                    'distributed_at' => $item->distributed_at?->toDateTimeString(),
                                    'distributed_by' => $item->distributor?->full_name ?? null,
                                    
                                    // ✅ Distribution proof
                                    'photo_proof' => $item->photo_proof,
                                    'photo_proof_url' => $item->photo_proof ? asset('distribution/' . $item->photo_proof) : null,
                                    'signature' => $item->signature,
                                    'signature_url' => $item->signature ? asset('distribution/' . $item->signature) : null,
                                    
                                    'batches' => $item->itemBatches->map(function ($batch) {
                                        return [
                                            'id' => $batch->id,
                                            'batch_number' => $batch->inventoryBatch->batch_number,
                                            'location' => $batch->inventoryBatch->location->name ?? 'Unknown',
                                            'quantity' => $batch->quantity,
                                            'is_expired' => $batch->inventoryBatch->is_expired,
                                            'expiry_date' => $batch->inventoryBatch->expiry_date,
                                        ];
                                    }),
                                ];
                            }),
                        ];
                    }),
                ],
            ];

            return response()->json($response);
        } catch (\Throwable $e) {
            Log::error('Error loading SubsidyProgram', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to load subsidy program details',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  HISTORY - Get completed/cancelled programs (Admin/Coordinator)
    // ═══════════════════════════════════════════════════════════
    public function history()
    {
        $programs = SubsidyProgram::with([
            'creator:id,fname,lname,mname,extension_name',
            'approver:id,fname,lname,mname,extension_name',
            'beneficiaries.items', // ✅ Load beneficiaries and their items
        ])
        ->whereIn('status', ['completed', 'cancelled'])
        ->orderByDesc('id')
        ->get();
        
        // ✅ Manually append calculated fields
        $programs->each(function ($program) {
            $program->total_beneficiaries = $program->beneficiaries->count();
            $program->total_items = $program->beneficiaries->sum(function($b) {
                return $b->items->count();
            });
            $program->distributed_items = $program->beneficiaries->sum(function($b) {
                return $b->items->where('status', 'distributed')->count();
            });
        });

        return response()->json(['success' => true, 'data' => $programs]);
    }

    // ═══════════════════════════════════════════════════════════
    //  BENEFICIARY SUBSIDY HISTORY - Get beneficiary's program history
    // ═══════════════════════════════════════════════════════════
    public function myBeneficiarySubsidyHistory(Request $request)
    {
        try {
            $user = Auth::user();
            Log::info('🔍 Fetching beneficiary subsidy history', ['user_id' => $user->id]);
            
            $beneficiary = BeneficiaryDetail::where('user_id', $user->id)->first();

            if (!$beneficiary) {
                Log::warning('⚠️ No beneficiary record found', ['user_id' => $user->id]);
                return response()->json([
                    'success' => false,
                    'message' => 'You are not registered as a beneficiary.',
                    'history' => [],
                    'data' => []
                ], 404);
            }

            Log::info('✅ Beneficiary found', ['beneficiary_id' => $beneficiary->id]);

            // Get pagination parameters
            $perPage = (int) ($request->input('per_page', 10));
            $page = (int) ($request->input('page', 1));
            $status = $request->input('status');
            $search = $request->input('search');

            // Build query for beneficiary's programs
            $query = ProgramBeneficiary::where('beneficiary_id', $beneficiary->id)
                ->with([
                    'subsidyProgram:id,title,description,start_date,end_date,status,approval_status,barangay,created_by',
                    'subsidyProgram.creator:id,fname,lname,mname,extension_name',
                    'items:id,program_beneficiary_id,item_name,quantity,unit,unit_value,total_value,status,distributed_at'
                ])
                ->whereHas('subsidyProgram', function($q) {
                    // Only get completed or cancelled programs for history
                    $q->whereIn('status', ['completed', 'cancelled'])
                      ->where('approval_status', 'approved');
                });

            // Apply status filter
            if ($status) {
                $query->whereHas('subsidyProgram', function($q) use ($status) {
                    $q->where('status', $status);
                });
            }

            // Apply search filter
            if ($search) {
                $query->whereHas('subsidyProgram', function($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")
                      ->orWhere('description', 'like', "%{$search}%");
                });
            }

            // Get total count before pagination
            $total = $query->count();

            // Apply pagination
            $programBeneficiaries = $query->orderByDesc('id')
                ->skip(($page - 1) * $perPage)
                ->take($perPage)
                ->get();

            // Transform data to match frontend expectations
            $history = $programBeneficiaries->map(function ($pb) {
                $items = $pb->items ?? collect();
                $subsidyProgram = $pb->subsidyProgram;
                
                if (!$subsidyProgram) {
                    return null;
                }

                $totalValue = $items->sum('total_value');
                $distributedItems = $items->where('status', 'distributed');
                $distributedValue = $distributedItems->sum('total_value');

                return [
                    'id' => $pb->id,
                    'program_id' => $subsidyProgram->id,
                    'title' => $subsidyProgram->title ?? 'Untitled Program',
                    'description' => $subsidyProgram->description,
                    'start_date' => $subsidyProgram->start_date?->toDateString(),
                    'end_date' => $subsidyProgram->end_date?->toDateString(),
                    'status' => $subsidyProgram->status, // completed or cancelled
                    'approval_status' => $subsidyProgram->approval_status,
                    'barangay' => $subsidyProgram->barangay,
                    'created_at' => $pb->created_at?->toDateTimeString(),
                    'creator' => $subsidyProgram->creator ? [
                        'id' => $subsidyProgram->creator->id,
                        'full_name' => trim(($subsidyProgram->creator->fname ?? '') . ' ' . 
                                        ($subsidyProgram->creator->mname ? $subsidyProgram->creator->mname[0] . '. ' : '') . 
                                        ($subsidyProgram->creator->lname ?? '') . ' ' . 
                                        ($subsidyProgram->creator->extension_name ?? ''))
                    ] : null,
                    'items_summary' => [
                        'total_items' => $items->count(),
                        'distributed_items' => $distributedItems->count(),
                        'pending_items' => $items->where('status', 'pending')->count(),
                        'total_value' => $totalValue,
                        'distributed_value' => $distributedValue,
                    ],
                    'items' => $items->map(function ($item) {
                        return [
                            'id' => $item->id,
                            'item_name' => $item->item_name,
                            'quantity' => $item->quantity,
                            'unit' => $item->unit,
                            'unit_value' => $item->unit_value ?? 0,
                            'total_value' => $item->total_value ?? 0,
                            'status' => $item->status,
                            'distributed_at' => $item->distributed_at?->toDateTimeString(),
                        ];
                    })->values()->all(),
                ];
            })->filter()->values();

            $lastPage = (int) ceil($total / $perPage);

            Log::info('📊 Beneficiary history fetched', [
                'beneficiary_id' => $beneficiary->id,
                'total' => $total,
                'page' => $page,
                'per_page' => $perPage,
                'count' => $history->count()
            ]);

            return response()->json([
                'success' => true,
                'history' => $history,
                'data' => $history, // Also provide as 'data' for compatibility
                'current_page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'last_page' => $lastPage,
                'from' => ($page - 1) * $perPage + 1,
                'to' => min($page * $perPage, $total),
            ]);

        } catch (\Exception $e) {
            Log::error('❌ Error fetching beneficiary subsidy history', [
                'user_id' => Auth::id(),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch subsidy history: ' . $e->getMessage(),
                'history' => [],
                'data' => []
            ], 500);
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  GET AVAILABLE BATCHES FOR INVENTORY ITEM
    // ═══════════════════════════════════════════════════════════
    public function getAvailableBatches($inventoryId)
    {
        try {
            Log::info('🔍 Fetching available batches', ['inventory_id' => $inventoryId]);

            $batches = InventoryBatch::where('inventory_id', $inventoryId)
                ->where('is_expired', false)
                ->with(['location:id,name'])
                ->orderBy('expiry_date', 'asc')
                ->orderBy('date_received', 'asc')
                ->get()
                ->map(function ($batch) {
                    
                    // ✅ CRITICAL FIX: Available = current_balance (simple!)
                    // The batch balance already reflects all allocations
                    // No need for complex reserved calculations!
                    $availableQty = max(0, $batch->current_balance);

                    // ℹ️ OPTIONAL: Calculate reserved for DISPLAY purposes only
                    // This shows users which batches are being used by active programs
                    // But it does NOT affect availability calculations!
                    $reservedQty = DB::table('program_item_batches as pib')
                        ->join('program_beneficiary_items as items', 'pib.program_beneficiary_item_id', '=', 'items.id')
                        ->join('program_beneficiaries as pb', 'items.program_beneficiary_id', '=', 'pb.id')
                        ->join('subsidy_programs as p', 'pb.subsidy_program_id', '=', 'p.id')
                        ->where('pib.inventory_batch_id', $batch->id)
                        ->whereIn('p.approval_status', ['pending', 'approved'])
                        ->whereIn('p.status', ['pending', 'ongoing'])
                        ->where('items.status', '!=', 'distributed')
                        ->where('items.status', '!=', 'cancelled')
                        ->whereNull('pib.deleted_at')
                        ->sum('pib.quantity') ?? 0;

                    // ℹ️ OPTIONAL: Calculate locked for DISPLAY purposes only
                    // Shows items pending MAO verification (physically with coordinator)
                    $lockedQty = DB::table('program_item_batches as pib')
                        ->join('program_beneficiary_items as items', 'pib.program_beneficiary_item_id', '=', 'items.id')
                        ->where('pib.inventory_batch_id', $batch->id)
                        ->where('items.status', 'cancelled')
                        ->whereNull('pib.deleted_at')
                        ->whereExists(function($q) {
                            $q->select(DB::raw(1))
                              ->from('inventory_stocks as stock')
                              ->whereColumn('stock.program_item_batch_id', 'pib.id')
                              ->where('stock.movement_status', 'returning_to_stock_room')
                              ->where('stock.status', 'pending');
                        })
                        ->sum('pib.quantity') ?? 0;

                    Log::info("📊 Batch {$batch->batch_number} calculation", [
                        'batch_id' => $batch->id,
                        'current_balance' => $batch->current_balance,
                        'available' => $availableQty,
                        'reserved_info' => $reservedQty,
                        'locked_info' => $lockedQty,
                        'note' => 'available = current_balance (simple & accurate!)'
                    ]);

                    return [
                        'id' => $batch->id,
                        'batch_number' => $batch->batch_number,
                        
                        // ✅ Core data - current_balance is the source of truth
                        'current_balance' => (float) $batch->current_balance,
                        'available_quantity' => (float) $availableQty,
                        
                        // ℹ️ Informational fields (for display only, not used in calculations)
                        'reserved_quantity' => (float) $reservedQty,
                        'locked_quantity' => (float) $lockedQty,
                        
                        // Other batch details
                        'unit_cost' => (float) $batch->unit_cost,
                        'expiry_date' => $batch->expiry_date,
                        'date_received' => $batch->date_received,
                        'is_expired' => $batch->is_expired,
                        'source' => $batch->source,
                        'inventory_location_id' => $batch->inventory_location_id,
                        'inventory_id' => $batch->inventory_id,
                        'location' => [
                            'id' => $batch->location?->id,
                            'name' => $batch->location?->name ?? 'Unknown'
                        ],
                        'days_until_expiry' => $batch->expiry_date 
                            ? Carbon::parse($batch->expiry_date)->diffInDays(now(), false)
                            : null,
                        
                        // ℹ️ Status indicators (informational)
                        'is_locked' => $lockedQty > 0,
                        'is_reserved' => $reservedQty > 0,
                        
                        // ℹ️ Help text for frontend
                        'reserved_info' => $reservedQty > 0 
                            ? "{$reservedQty} bags allocated to active programs" 
                            : null,
                        'locked_info' => $lockedQty > 0 
                            ? "{$lockedQty} bags pending MAO verification (separate physical stock)" 
                            : null,
                    ];
                })
                ->filter(function($batch) {
                    // ✅ Only show batches with available stock
                    // (Or batches with locked/reserved for info purposes)
                    return $batch['available_quantity'] > 0 || 
                           $batch['locked_quantity'] > 0 ||
                           $batch['reserved_quantity'] > 0;
                })
                ->values();

            // ✅ Calculate summary based on current_balance
            $summary = [
                'total_batches' => $batches->count(),
                'total_current_balance' => $batches->sum('current_balance'),
                'total_available' => $batches->sum('available_quantity'),
                
                // ℹ️ Informational totals
                'total_reserved' => $batches->sum('reserved_quantity'),
                'total_locked' => $batches->sum('locked_quantity'),
                'batches_with_pending_returns' => $batches->filter(fn($b) => $b['is_locked'])->count(),
            ];

            Log::info('✅ Batch summary', [
                'inventory_id' => $inventoryId,
                'summary' => $summary,
                'note' => 'All availability based on current_balance (already accounts for allocations)'
            ]);

            return response()->json([
                'success' => true,
                'batches' => $batches,
                'summary' => $summary,
                'message' => 'Availability calculated from current batch balance (simple & accurate)'
            ]);

        } catch (\Exception $e) {
            Log::error('❌ Error fetching batches', [
                'inventory_id' => $inventoryId, 
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch available batches',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // ══════════════════════════════════════════════════════════════════════════════
    //  GET AVAILABLE INVENTORIES (WITH LOCKED STOCK HANDLING)
    // ══════════════════════════════════════════════════════════════════════════════
    public function getAvailableInventories()
    {
        try {
            $inventories = Inventory::select([
                'id', 'item_name', 'item_code', 'unit_of_measure',
                'item_type', 'category', 'is_trackable_stock', 'description'
            ])
            ->whereHas('batches', fn($q) => $q->where('current_balance', '>', 0)->where('is_expired', false))
            ->orderBy('item_name', 'asc')
            ->get()
            ->map(function($inventory) {
                
                // ✅ RESERVED: Active allocations
                $reserved = DB::table('program_item_batches as pib')
                    ->join('program_beneficiary_items as items', 'pib.program_beneficiary_item_id', '=', 'items.id')
                    ->join('program_beneficiaries as pb', 'items.program_beneficiary_id', '=', 'pb.id')
                    ->join('subsidy_programs as p', 'pb.subsidy_program_id', '=', 'p.id')
                    ->join('inventory_batches as batch', 'pib.inventory_batch_id', '=', 'batch.id')
                    ->where('batch.inventory_id', $inventory->id)
                    ->whereIn('p.approval_status', ['pending', 'approved'])
                    ->whereIn('p.status', ['pending', 'ongoing'])
                    ->where('items.status', '!=', 'distributed')
                    ->where('items.status', '!=', 'cancelled')
                    ->whereNull('pib.deleted_at')
                    ->sum('pib.quantity');

                // ✅ LOCKED: Pending returns (INFO ONLY)
                $locked = DB::table('program_item_batches as pib')
                    ->join('program_beneficiary_items as items', 'pib.program_beneficiary_item_id', '=', 'items.id')
                    ->join('inventory_batches as batch', 'pib.inventory_batch_id', '=', 'batch.id')
                    ->where('batch.inventory_id', $inventory->id)
                    ->where('items.status', 'cancelled')
                    ->whereNull('pib.deleted_at')
                    ->whereExists(function($q) {
                        $q->select(DB::raw(1))
                          ->from('inventory_stocks as stock')
                          ->whereColumn('stock.program_item_batch_id', 'pib.id')
                          ->where('stock.movement_status', 'returning_to_stock_room')
                          ->where('stock.status', 'pending');
                    })
                    ->sum('pib.quantity');

                $totalCurrentBalance = InventoryBatch::where('inventory_id', $inventory->id)
                    ->where('current_balance', '>', 0)
                    ->where('is_expired', false)
                    ->sum('current_balance');

                // ✅ AVAILABLE = current_balance - reserved ONLY
                // Locked is NOT subtracted (separate physical stock)
                $available = max(0, $totalCurrentBalance - ($reserved ?? 0));

                return [
                    'id' => $inventory->id,
                    'item_name' => $inventory->item_name,
                    'item_code' => $inventory->item_code,
                    'unit_of_measure' => $inventory->unit_of_measure,
                    'item_type' => $inventory->item_type,
                    'category' => $inventory->category,
                    'is_trackable_stock' => $inventory->is_trackable_stock,
                    'description' => $inventory->description,
                    'current_balance' => (float) $totalCurrentBalance,
                    'reserved' => (float) ($reserved ?? 0),
                    'locked' => (float) ($locked ?? 0),
                    'available' => (float) $available,
                    
                    // ✅ Expected balance after returns verified (informational)
                    'expected_balance_after_verification' => $locked > 0 
                        ? $totalCurrentBalance + $locked 
                        : $totalCurrentBalance,
                    
                    'batch_count' => InventoryBatch::where('inventory_id', $inventory->id)
                        ->where('current_balance', '>', 0)
                        ->where('is_expired', false)
                        ->count(),
                    
                    // ✅ Help text
                    'locked_info' => $locked > 0 
                        ? "{$locked} pending MAO verification (separate stock)"
                        : null,
                ];
            });

            return response()->json(['success' => true, 'data' => $inventories]);
            
        } catch (\Exception $e) {
            Log::error('❌ Error fetching inventories', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false, 
                'message' => 'Failed to fetch inventories', 
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // ═══════════════════════════════════════════════════════════════
    //  📊 PROGRAM-WIDE DISTRIBUTION HISTORY WITH TIMELINE
    // ═══════════════════════════════════════════════════════════════
    public function getDistributionHistory($programId)
    {
        try {
            $program = SubsidyProgram::with([
                'creator:id,fname,lname,mname,extension_name',
                'approver:id,fname,lname,mname,extension_name',
                'beneficiaries.beneficiary.user:id,fname,lname,mname,extension_name',
                'beneficiaries.items.inventory:id,item_name,unit_of_measure',
                'beneficiaries.items.distributor:id,fname,lname,mname,extension_name',
                'beneficiaries.items.itemBatches.inventoryBatch.location:id,name',
                'beneficiaries.items.itemBatches.inventoryStocks' => function($q) {
                    $q->orderBy('occurred_at', 'asc');
                },
                'beneficiaries.items.itemBatches.inventoryStocks.transactor:id,fname,lname,mname,extension_name'
            ])->findOrFail($programId);

            // Calculate overall statistics
            $totalBeneficiaries = $program->beneficiaries->count();
            $totalItems = $program->beneficiaries->sum(fn($b) => $b->items->count());
            $distributedItems = $program->beneficiaries->sum(
                fn($b) => $b->items->where('status', 'distributed')->count()
            );
            $pendingItems = $program->beneficiaries->sum(
                fn($b) => $b->items->where('status', 'pending')->count()
            );
            $unclaimedItems = $program->beneficiaries->sum(
                fn($b) => $b->items->where('status', 'unclaimed')->count()
            );
            $cancelledItems = $program->beneficiaries->sum(
                fn($b) => $b->items->where('status', 'cancelled')->count()
            );

            // Build detailed beneficiary history
            $beneficiariesHistory = $program->beneficiaries->map(function ($pb) {
                $user = $pb->beneficiary?->user;
                
                $items = $pb->items->map(function ($item) {
                    // Build complete timeline from inventory stocks
                    $timeline = $item->itemBatches->flatMap(function ($ib) {
                        return $ib->inventoryStocks->map(function ($stock) {
                            return [
                                'id' => $stock->id,
                                'movement_status' => $stock->movement_status,
                                'current_location' => $stock->current_location,
                                'remarks' => $stock->remarks,
                                'occurred_at' => $stock->occurred_at->toDateTimeString(),
                                'transacted_by' => $stock->transactor?->full_name ?? 'System',
                                'photo_url' => $stock->photo_url ? asset('distribution/' . $stock->photo_url) : null,
                                'movement_type' => $stock->movement_type,
                                'transaction_type' => $stock->transaction_type,
                            ];
                        });
                    })->sortBy('occurred_at')->values();

                    // Calculate attempt statistics
                    $attemptCount = $timeline->where('movement_status', 'out_for_delivery')->count();
                    $unclaimedCount = $timeline->where('movement_status', 'returned')->count();

                    return [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'quantity' => $item->quantity,
                        'unit' => $item->unit,
                        'status' => $item->status,
                        'total_value' => $item->total_value,
                        'attempt_count' => $item->attempt_count,
                        'distributed_at' => $item->distributed_at?->toDateTimeString(),
                        'distributed_by' => $item->distributor?->full_name,
                        'last_attempt_at' => $item->last_attempt_at?->toDateTimeString(),
                        
                        // Distribution proof
                        'photo_proof' => $item->photo_proof,
                        'photo_proof_url' => $item->photo_proof 
                            ? asset('distribution/' . $item->photo_proof) 
                            : null,
                        'signature' => $item->signature,
                        'signature_url' => $item->signature 
                            ? asset('distribution/' . $item->signature) 
                            : null,
                        
                        // Batch information
                        'batches' => $item->itemBatches->map(fn($b) => [
                            'batch_number' => $b->inventoryBatch->batch_number,
                            'location' => $b->inventoryBatch->location->name ?? 'Unknown',
                            'quantity' => $b->quantity,
                        ]),
                        
                        // Complete movement timeline
                        'timeline' => $timeline,
                        
                        // Statistics
                        'stats' => [
                            'total_attempts' => $attemptCount,
                            'unclaimed_attempts' => $unclaimedCount,
                            'has_successful_delivery' => $item->status === 'distributed',
                            'timeline_events' => $timeline->count(),
                        ]
                    ];
                });

                return [
                    'id' => $pb->id,
                    'beneficiary_id' => $pb->beneficiary_id,
                    'full_name' => $user?->full_name ?? 'Unknown',
                    'rsbsa_number' => $pb->beneficiary?->rsbsa_number ?? 'N/A',
                    'barangay' => $pb->beneficiary?->barangay,
                    'municipality' => $pb->beneficiary?->municipality,
                    'contact_number' => $pb->beneficiary?->contact_number,
                    
                    'items' => $items,
                    
                    // Beneficiary statistics
                    'stats' => [
                        'total_items' => $items->count(),
                        'distributed_items' => $items->where('status', 'distributed')->count(),
                        'pending_items' => $items->where('status', 'pending')->count(),
                        'unclaimed_items' => $items->where('status', 'unclaimed')->count(),
                        'cancelled_items' => $items->where('status', 'cancelled')->count(),
                        'total_value' => $items->sum('total_value'),
                        'progress_percentage' => $items->count() > 0 
                            ? round(($items->where('status', 'distributed')->count() / $items->count()) * 100, 2)
                            : 0,
                    ]
                ];
            });

            // Build program-wide timeline (all events chronologically)
            $programTimeline = $program->beneficiaries->flatMap(function ($pb) {
                return $pb->items->flatMap(function ($item) use ($pb) {
                    return $item->itemBatches->flatMap(function ($ib) use ($item, $pb) {
                        return $ib->inventoryStocks->map(function ($stock) use ($item, $pb) {
                            $user = $pb->beneficiary?->user;
                            return [
                                'occurred_at' => $stock->occurred_at,
                                'beneficiary_name' => $user?->full_name ?? 'Unknown',
                                'item_name' => $item->item_name,
                                'movement_status' => $stock->movement_status,
                                'current_location' => $stock->current_location,
                                'remarks' => $stock->remarks,
                                'transacted_by' => $stock->transactor?->full_name ?? 'System',
                                'photo_url' => $stock->photo_url ? asset('distribution/' . $stock->photo_url) : null,
                            ];
                        });
                    });
                });
            })->sortByDesc('occurred_at')->values();

            Log::info('Distribution history fetched', [
                'program_id' => $programId,
                'beneficiaries' => $totalBeneficiaries,
                'total_items' => $totalItems,
                'timeline_events' => $programTimeline->count()
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'program' => [
                        'id' => $program->id,
                        'title' => $program->title,
                        'description' => $program->description,
                        'status' => $program->status,
                        'approval_status' => $program->approval_status,
                        'start_date' => $program->start_date?->toDateString(),
                        'end_date' => $program->end_date?->toDateString(),
                        'barangay' => $program->barangay,
                        'created_by' => $program->creator?->full_name,
                        'approved_by' => $program->approver?->full_name,
                        'approved_at' => $program->approved_at?->toDateTimeString(),
                        'created_at' => $program->created_at?->toDateTimeString(),
                    ],
                    
                    'statistics' => [
                        'total_beneficiaries' => $totalBeneficiaries,
                        'total_items' => $totalItems,
                        'distributed_items' => $distributedItems,
                        'pending_items' => $pendingItems,
                        'unclaimed_items' => $unclaimedItems,
                        'cancelled_items' => $cancelledItems,
                        'progress_percentage' => $totalItems > 0 
                            ? round(($distributedItems / $totalItems) * 100, 2) 
                            : 0,
                        'total_timeline_events' => $programTimeline->count(),
                    ],
                    
                    'beneficiaries' => $beneficiariesHistory,
                    
                    'program_timeline' => $programTimeline,
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching distribution history', [
                'program_id' => $programId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch distribution history',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get distribution statistics summary across all programs
     */
    public function getDistributionStatistics()
    {
        try {
            $programs = SubsidyProgram::with(['beneficiaries.items'])
                ->where('approval_status', 'approved')
                ->get();

            $totalPrograms = $programs->count();
            $activePrograms = $programs->where('status', 'ongoing')->count();
            $completedPrograms = $programs->where('status', 'completed')->count();

            $totalBeneficiaries = $programs->sum(fn($p) => $p->beneficiaries->count());
            $totalItems = $programs->sum(function($p) {
                return $p->beneficiaries->sum(fn($b) => $b->items->count());
            });
            $distributedItems = $programs->sum(function($p) {
                return $p->beneficiaries->sum(
                    fn($b) => $b->items->where('status', 'distributed')->count()
                );
            });

            // Recent activity (last 7 days)
            $recentDistributions = ProgramBeneficiaryItem::where('status', 'distributed')
                ->where('distributed_at', '>=', now()->subDays(7))
                ->count();

            // Get monthly distribution trend (last 6 months)
            $monthlyTrend = ProgramBeneficiaryItem::where('status', 'distributed')
                ->where('distributed_at', '>=', now()->subMonths(6))
                ->selectRaw('DATE_FORMAT(distributed_at, "%Y-%m") as month, COUNT(*) as count')
                ->groupBy('month')
                ->orderBy('month', 'asc')
                ->get();

            return response()->json([
                'success' => true,
                'statistics' => [
                    'programs' => [
                        'total' => $totalPrograms,
                        'active' => $activePrograms,
                        'completed' => $completedPrograms,
                    ],
                    'distribution' => [
                        'total_beneficiaries' => $totalBeneficiaries,
                        'total_items' => $totalItems,
                        'distributed_items' => $distributedItems,
                        'pending_items' => $totalItems - $distributedItems,
                        'progress_percentage' => $totalItems > 0 
                            ? round(($distributedItems / $totalItems) * 100, 2) 
                            : 0,
                    ],
                    'recent_activity' => [
                        'distributions_last_7_days' => $recentDistributions,
                    ],
                    'trends' => [
                        'monthly_distributions' => $monthlyTrend,
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching distribution statistics', [
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch statistics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    private function notifyAdminsAboutProgram(SubsidyProgram $program): void
    {
        try {
            $program->loadMissing('creator');

            Log::info('Attempting to notify admins about new subsidy program', [
                'program_id' => $program->id,
                'program_title' => $program->title,
                'created_by' => $program->created_by,
                'creator_name' => $this->formatUserName($program->creator?->fname, $program->creator?->lname),
            ]);

            $this->notificationService->notifyAdmins(
                'subsidy_pending',
                'New subsidy program awaiting approval',
                sprintf(
                    '%s submitted %s for approval.',
                    $this->formatUserName($program->creator?->fname, $program->creator?->lname),
                    $program->title
                ),
                [
                    'program_id' => $program->id,
                    'barangay' => $program->barangay,
                    'created_by' => $program->created_by,
                ],
                '/management/Program'
            );

            Log::info('Successfully notified admins about subsidy program', [
                'program_id' => $program->id,
            ]);
        } catch (\Throwable $e) {
            Log::error('Failed to notify admins about subsidy program', [
                'program_id' => $program->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            // Don't throw - we don't want notification failures to break program creation
        }
    }

    private function notifyCreatorAboutProgramStatus(SubsidyProgram $program, string $status): void
    {
        $program->loadMissing('creator');

        if (!$program->creator) {
            return;
        }

        $title = $status === 'approved'
            ? 'Subsidy program approved'
            : 'Subsidy program rejected';

        $message = $status === 'approved'
            ? sprintf('Admin approved your program "%s".', $program->title)
            : sprintf('Admin rejected your program "%s".', $program->title);

        $type = 'subsidy_' . $status;

        try {   
            $this->notificationService->create(
                $program->creator,
                $type,
                $title,
                $message,
                [
                    'program_id' => $program->id,
                    'approval_status' => $program->approval_status,
                    'status' => $program->status,
                ],
                '/coordinator/program-management'
            );
        } catch (\Throwable $e) {
            Log::error('Failed to notify coordinator about subsidy decision', [
                'program_id' => $program->id,
                'status' => $status,
                'error' => $e->getMessage(),
            ]);
        }
    }

    private function formatUserName(?string $firstName, ?string $lastName): string
    {
        return trim(sprintf('%s %s', $firstName ?? '', $lastName ?? '')) ?: 'Coordinator';
    }
}