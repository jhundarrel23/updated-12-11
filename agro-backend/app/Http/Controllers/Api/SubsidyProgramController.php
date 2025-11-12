<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SubsidyProgram;
use App\Models\ProgramBeneficiary;
use App\Models\ProgramBeneficiaryItem;
use App\Models\InventoryBatch;
use App\Models\ProgramItemBatch;
use App\Models\InventoryStock;
use App\Models\Inventory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class SubsidyProgramController extends Controller
{
    // ═══════════════════════════════════════════════════════════
    //  INDEX - List all subsidy programs
    // ═══════════════════════════════════════════════════════════
    public function index(Request $request)
    {
        $query = SubsidyProgram::with([
            'creator:id,fname,lname,mname,extension_name',
            'approver:id,fname,lname,mname,extension_name',
        ])->select([
            'id', 'title', 'description', 'start_date', 'end_date',
            'status', 'barangay', 'approval_status', 'created_by',
            'approved_by', 'approved_at', 'created_at'
        ]);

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
            'beneficiaries.*.items.*.assistance_type' => 'nullable|string',
            
            // ✅ NEW: Accept manual batch allocations from frontend
            'beneficiaries.*.items.*.batch_allocations' => 'required|array|min:1',
            'beneficiaries.*.items.*.batch_allocations.*.batch_id' => 'required|exists:inventory_batches,id',
            'beneficiaries.*.items.*.batch_allocations.*.quantity' => 'required|numeric|min:0.01',
        ]);

        try {
            return DB::transaction(function () use ($request) {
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

                Log::info('Program created', ['program_id' => $program->id]);

                // Add beneficiaries and allocate batches MANUALLY
                foreach ($request->beneficiaries as $beneficiaryData) {
                    $programBeneficiary = ProgramBeneficiary::create([
                        'subsidy_program_id' => $program->id,
                        'beneficiary_id' => $beneficiaryData['beneficiary_id'],
                    ]);

                    foreach ($beneficiaryData['items'] as $itemData) {
                        $item = ProgramBeneficiaryItem::create([
                            'program_beneficiary_id' => $programBeneficiary->id,
                            'inventory_id' => $itemData['inventory_id'],
                            'item_name' => $itemData['item_name'],
                            'assistance_type' => $itemData['assistance_type'] ?? 'aid',
                            'quantity' => $itemData['quantity'],
                            'unit' => $itemData['unit'],
                            'unit_value' => $itemData['unit_value'] ?? 0,
                            'total_value' => $itemData['quantity'] * ($itemData['unit_value'] ?? 0),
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
            'batch_count' => count($batchAllocations),
            'allocations' => $batchAllocations
        ]);

        foreach ($batchAllocations as $allocation) {
            $batchId = $allocation['batch_id'];
            $quantity = $allocation['quantity'];

            // ✅ Get specific batch (with lock)
            $batch = InventoryBatch::where('id', $batchId)
                ->where('inventory_id', $inventoryId)
                ->lockForUpdate()
                ->first();

            if (!$batch) {
                throw new \Exception("Batch #{$batchId} not found or doesn't belong to inventory #{$inventoryId}");
            }

            // ✅ Validate batch has enough stock
            if ($batch->current_balance < $quantity) {
                throw new \Exception(
                    "Insufficient stock in batch '{$batch->batch_number}'. " .
                    "Available: {$batch->current_balance}, Requested: {$quantity}"
                );
            }

            // ✅ Validate batch is not expired
            if ($batch->is_expired) {
                throw new \Exception("Cannot allocate from expired batch '{$batch->batch_number}'");
            }

            Log::info('Allocating from batch', [
                'batch_id' => $batch->id,
                'batch_number' => $batch->batch_number,
                'batch_balance' => $batch->current_balance,
                'allocating' => $quantity
            ]);

            // ✅ Create program-batch link
            $programBatch = ProgramItemBatch::create([
                'program_beneficiary_item_id' => $item->id,
                'inventory_batch_id' => $batch->id,
                'quantity' => $quantity
            ]);

            // ✅ Update batch balance
            $newBatchBalance = $batch->current_balance - $quantity;
            $batch->update(['current_balance' => $newBatchBalance]);

            // ✅ Calculate TOTAL inventory balance across ALL batches
            $totalInventoryBalance = InventoryBatch::where('inventory_id', $inventoryId)
                ->sum('current_balance');

            // ✅ Record stock movement with CORRECT running balance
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
                'remarks' => "Allocated to beneficiary via {$program->title} (Batch: {$batch->batch_number})",
                'status' => 'pending',
                'movement_status' => 'allocated',
                'current_location' => $batch->location->name ?? 'Warehouse',
                'transacted_by' => Auth::id(),
                'recorded_by' => Auth::id(),
            ]);

            Log::info('Stock movement recorded', [
                'inventory_id' => $inventoryId,
                'batch_id' => $batch->id,
                'allocated' => $quantity,
                'batch_new_balance' => $newBatchBalance,
                'total_inventory_balance' => $totalInventoryBalance
            ]);
        }

        // ✅ Verify total allocation matches item quantity
        $totalAllocated = collect($batchAllocations)->sum('quantity');
        if ($totalAllocated != $itemData['quantity']) {
            throw new \Exception(
                "Batch allocation mismatch. " .
                "Item quantity: {$itemData['quantity']}, Total allocated: {$totalAllocated}"
            );
        }

        Log::info('Manual allocation complete', [
            'item_id' => $item->id,
            'total_allocated' => $totalAllocated,
            'batch_count' => count($batchAllocations)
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
    //  ✅ FIXED: ALLOCATE BATCHES WITH CORRECT RUNNING BALANCE
    // ═══════════════════════════════════════════════════════════
    private function allocateBatchesToItem($item, $itemData, $program)
    {
        $inventoryId = $itemData['inventory_id'];
        $remaining = $itemData['quantity'];

        Log::info('Starting batch allocation', [
            'item_id' => $item->id,
            'inventory_id' => $inventoryId,
            'quantity_needed' => $remaining
        ]);

        // ✅ Get batches with FEFO (First Expire First Out)
        $batches = InventoryBatch::where('inventory_id', $inventoryId)
            ->where('current_balance', '>', 0)
            ->where('is_expired', false)
            ->orderBy('expiry_date', 'asc')
            ->orderBy('date_received', 'asc')
            ->lockForUpdate()
            ->get();

        if ($batches->isEmpty()) {
            throw new \Exception("No available batches for '{$itemData['item_name']}'");
        }

        foreach ($batches as $batch) {
            if ($remaining <= 0) break;

            // ✅ Calculate allocation
            $allocate = min($remaining, $batch->current_balance);

            Log::info('Allocating from batch', [
                'batch_id' => $batch->id,
                'batch_number' => $batch->batch_number,
                'batch_balance' => $batch->current_balance,
                'allocating' => $allocate
            ]);

            // ✅ Create program-batch link
            $programBatch = ProgramItemBatch::create([
                'program_beneficiary_item_id' => $item->id,
                'inventory_batch_id' => $batch->id,
                'quantity' => $allocate
            ]);

            // ✅ Update batch balance
            $newBatchBalance = $batch->current_balance - $allocate;
            $batch->update(['current_balance' => $newBatchBalance]);

            // ✅ FIX: Calculate TOTAL inventory balance across ALL batches
            $totalInventoryBalance = InventoryBatch::where('inventory_id', $inventoryId)
                ->sum('current_balance');

            // ✅ Record stock movement with CORRECT running balance
            InventoryStock::create([
                'inventory_id' => $inventoryId,
                'inventory_batch_id' => $batch->id,
                'program_item_batch_id' => $programBatch->id,
                'quantity' => -$allocate,
                'movement_type' => 'distribution',
                'transaction_type' => 'distribution',
                'unit_cost' => $batch->unit_cost,
                'total_value' => -($allocate * $batch->unit_cost),
                'running_balance' => $totalInventoryBalance, 
                'reference_number' => 'DIST-' . $program->id,
                'source' => $batch->location->name ?? 'Warehouse',
                'destination' => 'Barangay ' . ($program->barangay ?? 'Unknown'),
                'transaction_date' => now()->toDateString(),
                 'occurred_at' => now(), 
                'remarks' => "Allocated to beneficiary via {$program->title}",
                'status' => 'pending',
                'movement_status' => 'allocated', 
                'current_location' => $batch->location->name ?? 'Warehouse',
                'transacted_by' => Auth::id(),
                'recorded_by' => Auth::id(),
            ]);

            Log::info('Stock movement recorded', [
                'inventory_id' => $inventoryId,
                'allocated' => $allocate,
                'running_balance' => $totalInventoryBalance
            ]);

            $remaining -= $allocate;
        }

        if ($remaining > 0) {
            throw new \Exception(
                "Failed to fully allocate '{$itemData['item_name']}'. " .
                "Remaining unallocated: {$remaining}"
            );
        }

        Log::info('Allocation complete', [
            'item_id' => $item->id,
            'total_allocated' => $itemData['quantity']
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ FIXED: RESTORE INVENTORY (used by reject/cancel/destroy)
    // ═══════════════════════════════════════════════════════════
   private function restoreProgramInventory($program)
{
    Log::info('Restoring program inventory', ['program_id' => $program->id]);

    foreach ($program->beneficiaries as $pb) {
        foreach ($pb->items as $item) {
            if ($item->status !== 'distributed') {
                foreach ($item->itemBatches as $ib) {
                    $batch = $ib->inventoryBatch;
                    $inventoryId = $batch->inventory_id;

                    Log::info('Restoring batch', [
                        'batch_id' => $batch->id,
                        'quantity' => $ib->quantity,
                        'old_balance' => $batch->current_balance
                    ]);

                    $batch->increment('current_balance', $ib->quantity);

                    $totalInventoryBalance = InventoryBatch::where('inventory_id', $inventoryId)
                        ->sum('current_balance');

                    $stocksToCancel = InventoryStock::where('program_item_batch_id', $ib->id)->get();
                    foreach ($stocksToCancel as $stock) {
                        $stock->status = 'rejected';
                        $stock->cancelled_at = now();
                        $stock->cancellation_reason = 'Program cancelled - stock restored to inventory';
                        $stock->movement_status = 'returned';
                        $stock->save();
                    }

                    InventoryStock::create([
                        'inventory_id' => $inventoryId,
                        'inventory_batch_id' => $batch->id,
                        'program_item_batch_id' => $ib->id,
                        'quantity' => $ib->quantity,
                        'movement_type' => 'stock_in',
                        'transaction_type' => 'return',
                        'unit_cost' => $batch->unit_cost,
                        'total_value' => $ib->quantity * $batch->unit_cost,
                        'running_balance' => $totalInventoryBalance,
                        'reference_number' => 'RESTORE-PROG-' . $program->id,
                        'source' => 'Program Cancellation',
                        'destination' => $batch->location->name ?? 'Warehouse',
                        'transaction_date' => now()->toDateString(),
                        'occurred_at' => now(),
                        'remarks' => 'Stock restored from cancelled program',
                        'status' => 'approved',
                        'movement_status' => 'returned',
                        'current_location' => $batch->location->name ?? 'Warehouse',
                        'transacted_by' => Auth::id(),
                        'recorded_by' => Auth::id(),
                    ]);

                    Log::info('Batch restored', [
                        'batch_id' => $batch->id,
                        'new_balance' => $batch->current_balance,
                        'total_inventory_balance' => $totalInventoryBalance
                    ]);
                }
            }
        }
    }

    Log::info('Inventory restoration complete', ['program_id' => $program->id]);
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
   // ═══════════════════════════════════════════════════════════
public function show($id)
{
    try {
        $program = SubsidyProgram::with([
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
    //  HISTORY - Get completed/cancelled programs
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
//  GET AVAILABLE BATCHES FOR INVENTORY ITEM
// ═══════════════════════════════════════════════════════════
public function getAvailableBatches($inventoryId)
{
    try {
        Log::info('Fetching available batches', ['inventory_id' => $inventoryId]);

        // Get all non-expired batches with available balance
        $batches = InventoryBatch::where('inventory_id', $inventoryId)
            ->where('current_balance', '>', 0)
            ->where('is_expired', false)
            ->with(['location:id,name'])
            ->orderBy('expiry_date', 'asc') // FEFO: First Expire First Out
            ->orderBy('date_received', 'asc')
            ->get()
            ->map(function ($batch) {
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
                    'inventory_id' => $batch->inventory_id,
                    'location' => [
                        'id' => $batch->location?->id,
                        'name' => $batch->location?->name ?? 'Unknown'
                    ],
                    'days_until_expiry' => $batch->expiry_date 
                        ? Carbon::parse($batch->expiry_date)->diffInDays(now(), false)
                        : null,
                ];
            });

        Log::info('Available batches fetched', [
            'inventory_id' => $inventoryId,
            'batch_count' => $batches->count(),
            'total_available' => $batches->sum('current_balance')
        ]);

        return response()->json([
            'success' => true,
            'batches' => $batches,
            'summary' => [
                'total_batches' => $batches->count(),
                'total_available' => $batches->sum('current_balance'),
                'expiring_soon' => $batches->filter(function ($batch) {
                    return $batch['days_until_expiry'] !== null && $batch['days_until_expiry'] <= 30;
                })->count()
            ]
        ]);

    } catch (\Exception $e) {
        Log::error('Error fetching available batches', [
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

public function getAvailableInventories()
{
    try {
        Log::info('Fetching available inventories for program creation');

        // Get inventories that have available batches
        $inventories = Inventory::select([
            'id', 
            'item_name', 
            'item_code',
            'unit_of_measure',
            'item_type',
            'category',
            'is_trackable_stock',
            'description'
        ])
        ->whereHas('batches', function($query) {
            $query->where('current_balance', '>', 0)
                  ->where('is_expired', false);
        })
        ->orderBy('item_name', 'asc')
        ->get();

        // Calculate reserved stock for each inventory
        $inventoriesWithStock = $inventories->map(function($inventory) {
            // Calculate reserved from active programs
            $reserved = DB::table('program_beneficiary_items as items')
                ->join('program_beneficiaries as b', 'items.program_beneficiary_id', '=', 'b.id')
                ->join('subsidy_programs as p', 'b.subsidy_program_id', '=', 'p.id')
                ->where('items.inventory_id', $inventory->id)
                ->whereIn('p.approval_status', ['pending', 'approved'])
                ->whereIn('p.status', ['pending', 'ongoing'])
                ->where('items.status', '!=', 'distributed')
                ->sum('items.quantity');

            // Get total available from batches
            $totalAvailable = InventoryBatch::where('inventory_id', $inventory->id)
                ->where('current_balance', '>', 0)
                ->where('is_expired', false)
                ->sum('current_balance');

            return [
                'id' => $inventory->id,
                'item_name' => $inventory->item_name,
                'item_code' => $inventory->item_code,
                'unit_of_measure' => $inventory->unit_of_measure,
                'item_type' => $inventory->item_type,
                'category' => $inventory->category,
                'is_trackable_stock' => $inventory->is_trackable_stock,
                'description' => $inventory->description,
                'reserved' => (float) ($reserved ?? 0),
                'total_available' => (float) $totalAvailable,
                'available' => max(0, (float) $totalAvailable - (float) ($reserved ?? 0)),
            ];
        });

        Log::info('Available inventories fetched', [
            'count' => $inventoriesWithStock->count(),
            'with_stock' => $inventoriesWithStock->filter(fn($i) => $i['available'] > 0)->count()
        ]);

        return response()->json([
            'success' => true,
            'data' => $inventoriesWithStock
        ]);
    } catch (\Exception $e) {
        Log::error('Error fetching available inventories', [
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);

        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch available inventories',
            'error' => $e->getMessage()
        ], 500);
    }
}


// ═══════════════════════════════════════════════════════════════
//  📊 PROGRAM-WIDE DISTRIBUTION HISTORY WITH TIMELINE
//  Add this to SubsidyProgramController.php
// ═══════════════════════════════════════════════════════════════

/**
 * Get complete distribution history for a program
 * Including all movements, attempts, and timeline
 */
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

}