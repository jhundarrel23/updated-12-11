<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Http\Controllers\Controller;
use App\Models\ProgramBeneficiary;
use App\Models\ProgramBeneficiaryItem;
use App\Models\BeneficiaryDetail;
use App\Models\SubsidyProgram;
use App\Models\CoordinatorBeneficiary;
use App\Models\InventoryStock;
use App\Models\InventoryBatch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class MobileDistributionController extends Controller
{
    // ═══════════════════════════════════════════════════════════
    //  COORDINATOR - MY DISTRIBUTION PROGRAMS
    // ═══════════════════════════════════════════════════════════
    public function myCoordinatorPrograms()
    {
        $user = Auth::user();
        
        if ($user->role !== 'coordinator') {
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Coordinator role required.'
            ], 403);
        }

        $assignedEnrollmentIds = CoordinatorBeneficiary::where('coordinator_id', $user->id)
            ->pluck('enrollment_id');

        $assignedBeneficiaryIds = DB::table('rsbsa_enrollments')
            ->whereIn('id', $assignedEnrollmentIds)
            ->pluck('beneficiary_id');

        $programs = SubsidyProgram::whereHas('beneficiaries', function($q) use ($assignedBeneficiaryIds) {
                $q->whereIn('beneficiary_id', $assignedBeneficiaryIds);
            })
            ->with([
                'beneficiaries' => function($q) use ($assignedBeneficiaryIds) {
                    $q->whereIn('beneficiary_id', $assignedBeneficiaryIds)
                      ->with([
                          'beneficiary.user:id,fname,lname,mname,extension_name',
                          'beneficiary:id,user_id,rsbsa_number,barangay,municipality,contact_number',
                          'items:id,program_beneficiary_id,item_name,quantity,unit,unit_value,total_value,status,distributed_at'
                      ]);
                },
                'creator:id,fname,lname,mname,extension_name'
            ])
            ->where('approval_status', 'approved')
            ->whereIn('status', ['ongoing', 'pending'])
            ->orderByDesc('id')
            ->get();

        $transformedPrograms = $programs->map(function ($program) {
            $totalItems = 0;
            $distributedItems = 0;
            $pendingItems = 0;

            $beneficiariesData = $program->beneficiaries->map(function ($pb) use (&$totalItems, &$distributedItems, &$pendingItems) {
                $items = $pb->items->map(function ($item) use (&$totalItems, &$distributedItems, &$pendingItems) {
                    $totalItems++;
                    if ($item->status === 'distributed') $distributedItems++;
                    if ($item->status === 'pending') $pendingItems++;

                    return [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'quantity' => $item->quantity,
                        'unit' => $item->unit,
                        'unit_value' => $item->unit_value,
                        'total_value' => $item->total_value,
                        'status' => $item->status,
                        'distributed_at' => $item->distributed_at,
                    ];
                });

                $user = $pb->beneficiary?->user;
                return [
                    'id' => $pb->id,
                    'beneficiary_id' => $pb->beneficiary_id,
                    'name' => $user ? trim("{$user->fname} {$user->mname} {$user->lname}") : 'Unknown',
                    'rsbsa_number' => $pb->beneficiary?->rsbsa_number ?? 'N/A',
                    'barangay' => $pb->beneficiary?->barangay ?? 'Unknown',
                    'municipality' => $pb->beneficiary?->municipality ?? 'Unknown',
                    'contact_number' => $pb->beneficiary?->contact_number ?? 'N/A',
                    'items' => $items,
                    'total_items' => $items->count(),
                    'distributed_items' => $items->where('status', 'distributed')->count(),
                    'pending_items' => $items->where('status', 'pending')->count(),
                ];
            });

            return [
                'id' => $program->id,
                'title' => $program->title,
                'description' => $program->description,
                'start_date' => $program->start_date,
                'end_date' => $program->end_date,
                'status' => $program->status,
                'approval_status' => $program->approval_status,
                'barangay' => $program->barangay,
                'created_by' => $program->creator ? "{$program->creator->fname} {$program->creator->lname}" : 'Unknown',
                'total_beneficiaries' => $beneficiariesData->count(),
                'total_items' => $totalItems,
                'distributed_items' => $distributedItems,
                'pending_items' => $pendingItems,
                'progress_percentage' => $totalItems > 0 ? round(($distributedItems / $totalItems) * 100, 2) : 0,
                'beneficiaries' => $beneficiariesData,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $transformedPrograms
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  COORDINATOR - PROGRAM DETAILS
    // ═══════════════════════════════════════════════════════════
    public function getCoordinatorProgramDetails($programId)
    {
        $user = Auth::user();
        
        if ($user->role !== 'coordinator') {
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Coordinator role role required.'
            ], 403);
        }

        $assignedEnrollmentIds = CoordinatorBeneficiary::where('coordinator_id', $user->id)
            ->pluck('enrollment_id');

        $assignedBeneficiaryIds = DB::table('rsbsa_enrollments')
            ->whereIn('id', $assignedEnrollmentIds)
            ->pluck('beneficiary_id');

        $program = SubsidyProgram::with([
                'beneficiaries' => function($q) use ($assignedBeneficiaryIds) {
                    $q->whereIn('beneficiary_id', $assignedBeneficiaryIds)
                      ->with([
                          'beneficiary.user',
                          'items.inventory',
                          'items.itemBatches.inventoryBatch.location',
                          'items.distributor'
                      ]);
                },
                'creator',
                'approver'
            ])
            ->findOrFail($programId);

        if ($program->beneficiaries->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'You have no assigned beneficiaries in this program.'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'program' => [
                    'id' => $program->id,
                    'title' => $program->title,
                    'description' => $program->description,
                    'start_date' => $program->start_date,
                    'end_date' => $program->end_date,
                    'status' => $program->status,
                    'approval_status' => $program->approval_status,
                    'barangay' => $program->barangay,
                    'created_by' => $program->creator?->full_name,
                ],
                'beneficiaries' => $program->beneficiaries->map(function ($pb) {
                    $user = $pb->beneficiary?->user;
                    return [
                        'id' => $pb->id,
                        'full_name' => $user?->full_name ?? 'Unknown',
                        'rsbsa_number' => $pb->beneficiary?->rsbsa_number ?? 'N/A',
                        'barangay' => $pb->beneficiary?->barangay,
                        'contact_number' => $pb->beneficiary?->contact_number,
                        'items' => $pb->items->map(function ($item) {
                            return [
                                'id' => $item->id,
                                'item_name' => $item->item_name,
                                'quantity' => $item->quantity,
                                'unit' => $item->unit,
                                'status' => $item->status,
                                'distributed_at' => $item->distributed_at,
                                'distributed_by' => $item->distributor?->full_name,
                                'photo_proof' => $item->photo_proof,
                                'photo_proof_url' => $item->photo_proof ? asset('distribution/' . $item->photo_proof) : null,
                                'signature' => $item->signature,
                                'signature_url' => $item->signature ? asset('distribution/' . $item->signature) : null,
                                'batches' => $item->itemBatches->map(function ($batch) {
                                    return [
                                        'batch_number' => $batch->inventoryBatch->batch_number,
                                        'location' => $batch->inventoryBatch->location->name ?? 'Unknown',
                                        'quantity' => $batch->quantity,
                                    ];
                                }),
                            ];
                        }),
                    ];
                }),
            ]
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  COORDINATOR - DASHBOARD STATS
    // ═══════════════════════════════════════════════════════════
    public function getCoordinatorStats()
    {
        $user = Auth::user();
        
        if ($user->role !== 'coordinator') {
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Coordinator role required.'
            ], 403);
        }

        $assignedEnrollmentIds = CoordinatorBeneficiary::where('coordinator_id', $user->id)
            ->pluck('enrollment_id');

        $assignedBeneficiaryIds = DB::table('rsbsa_enrollments')
            ->whereIn('id', $assignedEnrollmentIds)
            ->pluck('beneficiary_id');

        $activePrograms = SubsidyProgram::whereHas('beneficiaries', function($q) use ($assignedBeneficiaryIds) {
                $q->whereIn('beneficiary_id', $assignedBeneficiaryIds);
            })
            ->where('approval_status', 'approved')
            ->whereIn('status', ['ongoing', 'pending'])
            ->count();

        $items = ProgramBeneficiaryItem::whereHas('programBeneficiary', function($q) use ($assignedBeneficiaryIds) {
                $q->whereIn('beneficiary_id', $assignedBeneficiaryIds);
            })
            ->get();

        $pendingDistributions = $items->where('status', 'pending')->count();
        
        $today = now()->toDateString();
        $completedToday = $items->where('status', 'distributed')
            ->filter(function($item) use ($today) {
                return $item->distributed_at && 
                       $item->distributed_at->toDateString() === $today;
            })
            ->count();

        $totalValue = $items->where('status', 'distributed')
            ->sum('total_value');

        return response()->json([
            'success' => true,
            'stats' => [
                'active_programs' => $activePrograms,
                'pending_distributions' => $pendingDistributions,
                'completed_today' => $completedToday,
                'total_value' => round($totalValue, 2),
            ]
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  BENEFICIARY PROGRAMS
    // ═══════════════════════════════════════════════════════════
    public function myBeneficiaryPrograms()
    {
        $user = Auth::user();
        $beneficiary = BeneficiaryDetail::where('user_id', $user->id)->first();

        if (!$beneficiary) {
            return response()->json([
                'success' => false,
                'message' => 'No beneficiary record found',
                'data' => []
            ]);
        }

        $programs = ProgramBeneficiary::where('beneficiary_id', $beneficiary->id)
            ->with([
                'subsidyProgram:id,title,description,start_date,end_date,status,approval_status,barangay',
                'items:id,program_beneficiary_id,item_name,quantity,unit,status,distributed_at'
            ])
            ->get()
            ->map(function ($pb) {
                return [
                    'id' => $pb->id,
                    'program' => [
                        'id' => $pb->subsidyProgram->id,
                        'title' => $pb->subsidyProgram->title,
                        'description' => $pb->subsidyProgram->description,
                        'start_date' => $pb->subsidyProgram->start_date,
                        'end_date' => $pb->subsidyProgram->end_date,
                        'status' => $pb->subsidyProgram->status,
                        'approval_status' => $pb->subsidyProgram->approval_status,
                        'barangay' => $pb->subsidyProgram->barangay,
                    ],
                    'items' => $pb->items->map(function ($item) {
                        return [
                            'id' => $item->id,
                            'item_name' => $item->item_name,
                            'quantity' => $item->quantity,
                            'unit' => $item->unit,
                            'status' => $item->status,
                            'distributed_at' => $item->distributed_at,
                        ];
                    }),
                    'total_items' => $pb->items->count(),
                    'distributed_items' => $pb->items->where('status', 'distributed')->count(),
                    'pending_items' => $pb->items->where('status', 'pending')->count(),
                ];
            });

        return response()->json(['success' => true, 'data' => $programs]);
    }

    public function myBeneficiaryProgramDetails($id)
    {
        $user = Auth::user();
        $beneficiary = BeneficiaryDetail::where('user_id', $user->id)->first();

        if (!$beneficiary) {
            return response()->json([
                'success' => false,
                'message' => 'No beneficiary record found'
            ], 404);
        }

        $programBeneficiary = ProgramBeneficiary::where('beneficiary_id', $beneficiary->id)
            ->where('id', $id)
            ->with([
                'subsidyProgram',
                'items.inventory:id,item_name,unit_of_measure',
                'items.itemBatches.inventoryBatch.location:id,name',
                'items.distributor:id,fname,lname,mname,extension_name'
            ])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $programBeneficiary->id,
                'program' => $programBeneficiary->subsidyProgram,
                'items' => $programBeneficiary->items->map(function ($item) {
                    return [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'quantity' => $item->quantity,
                        'unit' => $item->unit,
                        'status' => $item->status,
                        'distributed_at' => $item->distributed_at,
                        'distributed_by' => $item->distributor?->full_name,
                        'photo_proof' => $item->photo_proof,
                        'photo_proof_url' => $item->photo_proof ? asset('distribution/' . $item->photo_proof) : null,
                        'signature' => $item->signature,
                        'signature_url' => $item->signature ? asset('distribution/' . $item->signature) : null,
                        'batches' => $item->itemBatches->map(function ($batch) {
                            return [
                                'batch_number' => $batch->inventoryBatch->batch_number,
                                'location' => $batch->inventoryBatch->location->name ?? 'Unknown',
                                'quantity' => $batch->quantity,
                                'expiry_date' => $batch->inventoryBatch->expiry_date,
                            ];
                        }),
                    ];
                }),
            ]
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  ✅ DISTRIBUTE ITEM - With proper error handling
    // ═══════════════════════════════════════════════════════════
   /**
 * ✅ FIXED: Distribute item with proper batch tracking
 */
public function distributeItemById(Request $request, $itemId)
{
    $request->validate([
        'photo' => 'required|string',
        'signature' => 'required|string',
        'remarks' => 'nullable|string',
    ]);

    return DB::transaction(function () use ($request, $itemId) {
        try {
            $item = ProgramBeneficiaryItem::with([
                'programBeneficiary.subsidyProgram',
                'itemBatches.inventoryBatch.location'  // ✅ Load all batches
            ])->findOrFail($itemId);

            $program = $item->programBeneficiary->subsidyProgram;

            // Validate program status
            if ($program->approval_status !== 'approved' || $program->status !== 'ongoing') {
                return response()->json([
                    'success' => false, 
                    'error' => 'Program is not in active state.'
                ], 403);
            }

            // ✅ Validate ALL batch allocations exist
            if ($item->itemBatches()->count() === 0) {
                return response()->json([
                    'success' => false, 
                    'error' => 'No batch allocations found.'
                ], 400);
            }

            // Validate item not already distributed
            if ($item->status === 'distributed') {
                return response()->json([
                    'success' => false, 
                    'error' => 'Item already distributed'
                ], 400);
            }

            // ✅ Store photo
            $photoPath = null;
            if ($request->filled('photo')) {
                try {
                    $photoPath = $this->storeBase64Image(
                        $request->photo,
                        'proof',
                        "dist_{$itemId}_" . time()
                    );
                    Log::info("Photo stored successfully", ['path' => $photoPath]);
                } catch (\Exception $e) {
                    Log::error("Failed to store photo", [
                        'error' => $e->getMessage(),
                        'trace' => $e->getTraceAsString()
                    ]);
                    return response()->json([
                        'success' => false,
                        'error' => 'Failed to store photo: ' . $e->getMessage()
                    ], 500);
                }
            }

            // ✅ Store signature
            $signaturePath = null;
            if ($request->filled('signature')) {
                try {
                    $signaturePath = $this->storeBase64Image(
                        $request->signature,
                        'signatures',
                        "sig_{$itemId}_" . time()
                    );
                    Log::info("Signature stored successfully", ['path' => $signaturePath]);
                } catch (\Exception $e) {
                    Log::error("Failed to store signature", [
                        'error' => $e->getMessage(),
                        'trace' => $e->getTraceAsString()
                    ]);
                    return response()->json([
                        'success' => false,
                        'error' => 'Failed to store signature: ' . $e->getMessage()
                    ], 500);
                }
            }

            // Update item status
            $item->update([
                'status' => 'distributed',
                'distributed_at' => now(),
                'distributed_by' => Auth::id(),
                'photo_proof' => $photoPath,
                'signature' => $signaturePath,
                'remarks' => $request->remarks,
            ]);

            // ✅ Record inventory movement for ALL batches
            $this->recordInventoryMovement(
                $item, 
                $program, 
                'delivered', 
                $request->remarks,
                $photoPath  // Photo attached to all batch movements
            );

            Log::info('Item distributed successfully via mobile', [
                'item_id' => $itemId,
                'distributed_by' => Auth::id(),
                'program_id' => $program->id,
                'attempts' => $item->attempt_count,
                'batches_tracked' => $item->itemBatches->count(),  // ✅ Log batch count
                'photo_path' => $photoPath,
                'signature_path' => $signaturePath
            ]);

            // Return fresh data with URLs
            $itemFresh = $item->fresh();
            $responseData = $itemFresh->toArray();
            $responseData['photo_proof_url'] = $photoPath ? asset('distribution/' . $photoPath) : null;
            $responseData['signature_url'] = $signaturePath ? asset('distribution/' . $signaturePath) : null;
            $responseData['batches_distributed'] = $item->itemBatches->count();  // ✅ Include in response

            return response()->json([
                'success' => true, 
                'message' => 'Item distributed successfully', 
                'item' => $responseData
            ]);

        } catch (\Exception $e) {
            Log::error('Error in distributeItemById', [
                'item_id' => $itemId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Distribution failed: ' . $e->getMessage()
            ], 500);
        }
    });
}
/**
 * ✅ FIXED: Mark item as unclaimed with proper batch tracking
 */
public function unclaimItemById(Request $request, $itemId)
{
    $request->validate([
        'reason' => 'required|string|max:500',
        'photo' => 'nullable|string',
    ]);

    return DB::transaction(function () use ($request, $itemId) {
        $item = ProgramBeneficiaryItem::with([
            'programBeneficiary.subsidyProgram',
            'itemBatches.inventoryBatch.location'  // ✅ Load all batches
        ])->findOrFail($itemId);

        $program = $item->programBeneficiary->subsidyProgram;

        // Validations
        if ($program->approval_status !== 'approved' || $program->status !== 'ongoing') {
            return response()->json(['success' => false, 'error' => 'Program is not in active state.'], 403);
        }

        if ($item->status === 'distributed') {
            return response()->json(['success' => false, 'error' => 'Cannot unclaim an already distributed item'], 400);
        }

        if ($item->status !== 'out_for_delivery') {
            return response()->json(['success' => false, 'error' => "Cannot unclaim item with status '{$item->status}'. Item must be out for delivery."], 400);
        }

        // ✅ Validate batch allocations exist
        if ($item->itemBatches()->count() === 0) {
            return response()->json([
                'success' => false,
                'error' => 'No batch allocations found for this item.'
            ], 400);
        }

        // Store photo proof for THIS attempt
        $proofPhotoPath = null;
        if ($request->filled('photo')) {
            try {
                $proofPhotoPath = $this->storeBase64Image(
                    $request->photo, 
                    'unclaimed', 
                    "unclaim_{$itemId}_attempt_{$item->attempt_count}_" . time()
                );
            } catch (\Exception $e) {
                Log::error('Failed to store unclaim photo', [
                    'item_id' => $itemId,
                    'error' => $e->getMessage()
                ]);
            }
        }

        // Update item status
        $item->update([
            'status' => 'unclaimed',
            'remarks' => $request->reason,
            'last_attempt_at' => now(),
            'distributed_at' => null,
            'distributed_by' => null,
        ]);

        // ✅ Record inventory movement for ALL batches (returned status)
        $this->recordInventoryMovement(
            $item, 
            $program, 
            'returned',
            "⏸️ UNCLAIMED - Attempt #{$item->attempt_count}: " . $request->reason,
            $proofPhotoPath  
        );

        Log::info('Item marked as unclaimed', [
            'item_id' => $itemId,
            'program_id' => $program->id,
            'attempt_count' => $item->attempt_count,
            'batches_returned' => $item->itemBatches->count(),  // ✅ Log batch count
            'reason' => $request->reason,
            'photo_stored' => $proofPhotoPath
        ]);

        return response()->json([
            'success' => true, 
            'message' => 'Item marked as unclaimed. Stock returned to warehouse but remains allocated for redelivery.', 
            'item' => $item->fresh()
        ]);
    });
}
    // ═══════════════════════════════════════════════════════════
    //  ✅ FIXED: Store Base64 Image
    // ═══════════════════════════════════════════════════════════
    private function storeBase64Image($base64String, $directory, $filename)
    {
        try {
            // Extract image data and extension
            if (preg_match('/^data:image\/(\w+);base64,/', $base64String, $matches)) {
                $imageData = substr($base64String, strpos($base64String, ',') + 1);
                $extension = strtolower($matches[1]);
            } else {
                $imageData = $base64String;
                $extension = 'jpg';
            }

            // Decode base64
            $decodedImage = base64_decode($imageData);

            if ($decodedImage === false) {
                throw new \Exception('Invalid base64 string');
            }

            // Prepare file path
            $fullFilename = $filename . '.' . $extension;
            $filePath = $directory . '/' . $fullFilename;

            // ✅ Ensure directory exists
            $fullPath = public_path('distribution/' . $directory);
            if (!file_exists($fullPath)) {
                mkdir($fullPath, 0775, true);
                Log::info("Created directory", ['path' => $fullPath]);
            }

            // ✅ Use 'distribution' disk (public/distribution)
            Storage::disk('distribution')->put($filePath, $decodedImage);

            Log::info("File stored successfully", [
                'path' => $filePath,
                'size' => strlen($decodedImage)
            ]);

            return $filePath;

        } catch (\Exception $e) {
            Log::error('Error storing base64 image', [
                'directory' => $directory,
                'filename' => $filename,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  UPDATE ITEM STATUS
    // ═══════════════════════════════════════════════════════════
    public function updateItemStatus(Request $request, $itemId)
{
    $request->validate([
        'status' => 'required|in:pending,out_for_delivery,distributed,unclaimed,failed,damaged,replacement,returned,rescheduled,pickup,cancelled',
        'remarks' => 'nullable|string',
        'photo' => 'nullable|string',
        'signature' => 'nullable|string'
    ]);

    return DB::transaction(function () use ($request, $itemId) {
        $item = ProgramBeneficiaryItem::with([
            'programBeneficiary.subsidyProgram', 
            'itemBatches.inventoryBatch.location'
        ])->findOrFail($itemId);
        
        $program = $item->programBeneficiary->subsidyProgram;

        $photoPath = $item->photo_proof;
        $signaturePath = $item->signature;

        if ($request->filled('photo')) {
            try {
                $photoPath = $this->storeBase64Image($request->photo, 'proof', "dist_{$itemId}_" . time());
            } catch (\Exception $e) {
                Log::error("Failed to store photo", ['error' => $e->getMessage()]);
            }
        }

        if ($request->filled('signature')) {
            try {
                $signaturePath = $this->storeBase64Image($request->signature, 'signatures', "sig_{$itemId}_" . time());
            } catch (\Exception $e) {
                Log::error("Failed to store signature", ['error' => $e->getMessage()]);
            }
        }

        $item->update([
            'status' => $request->status,
            'remarks' => $request->remarks,
            'photo_proof' => $photoPath,
            'signature' => $signaturePath,
            'distributed_by' => in_array($request->status, ['distributed', 'delivered']) ? Auth::id() : null,
            'distributed_at' => in_array($request->status, ['distributed', 'delivered']) ? now() : null,
        ]);

      
        if (in_array($request->status, ['unclaimed', 'rescheduled', 'failed'])) {
            $item->update(['last_attempt_at' => now()]);
        }

        $this->recordInventoryMovement($item, $program, $request->status, $request->remarks);

        Log::info('Item status updated via mobile', [
            'item_id' => $itemId,
            'new_status' => $request->status,
            'updated_by' => Auth::id(),
        ]);

        return response()->json([
            'success' => true, 
            'message' => 'Item status updated successfully', 
            'data' => $item->fresh()
        ]);
    });
}

    // ═══════════════════════════════════════════════════════════
    //  GET ITEM DISTRIBUTION TRAIL
    // ═══════════════════════════════════════════════════════════
  // Update this method in MobileDistributionController.php
public function getItemDistributionTrail($itemId)
{
    $item = ProgramBeneficiaryItem::with([
        'programBeneficiary.beneficiary.user:id,fname,lname,mname,extension_name',
        'itemBatches.inventoryBatch.location',
        'itemBatches.inventoryStocks' => fn($q) => $q->orderBy('occurred_at', 'asc'),
        'distributor:id,fname,lname,mname,extension_name'
    ])->findOrFail($itemId);

    // Build timeline from inventory stocks (movement history)
    $timeline = $item->itemBatches->flatMap(fn($ib) =>
        $ib->inventoryStocks->map(fn($stock) => [
            'movement_status' => $stock->movement_status,
            'current_location' => $stock->current_location,
            'remarks' => $stock->remarks,
            'occurred_at' => $stock->occurred_at,
            'transacted_by' => $stock->transactor?->full_name ?? 'System',
            'photo_url' => $stock->photo_url ? asset('distribution/' . $stock->photo_url) : null,  // ✅ ADD THIS
        ])
    );

    return response()->json([
        'success' => true,
        'item' => [
            'id' => $item->id,
            'item_name' => $item->item_name,
            'quantity' => $item->quantity,
            'unit' => $item->unit,
            'status' => $item->status,
            'photo_proof' => $item->photo_proof,
            'photo_proof_url' => $item->photo_proof ? asset('distribution/' . $item->photo_proof) : null,
            'signature' => $item->signature,
            'signature_url' => $item->signature ? asset('distribution/' . $item->signature) : null,
            'distributed_at' => $item->distributed_at,
            'timeline' => $timeline,
        ]
    ]);
}
    // ═══════════════════════════════════════════════════════════
    //  RESOLVE AUTO LOCATION
    // ═══════════════════════════════════════════════════════════
    private function resolveAutoLocation($program, $status, $batchLocation = 'Warehouse')
    {
        return match ($status) {
            'allocated', 'packed', 'unclaimed', 'returned' => $batchLocation ?? 'Main Warehouse',
            'out_for_delivery', 'distributed', 'delivered' => 'Barangay ' . ($program->barangay ?? 'Unknown'),
            'damaged' => 'Inspection Area - ' . ($batchLocation ?? 'Warehouse'),
            'cancelled' => 'System Rollback',
            default => $batchLocation ?? 'Warehouse',
        };
    }

   // ═══════════════════════════════════════════════════════════
//  RECORD INVENTORY MOVEMENT WITH PHOTO SUPPORT
// ═══════════════════════════════════════════════════════════
/**
 * ✅ FIXED: Record inventory movement WITH PROPER BATCH TRACKING
 * Creates one stock record PER BATCH allocated to the item
 */
private function recordInventoryMovement($item, $program, $status, $remarks = null, $photoUrl = null)  
{
    try {
        // ✅ Loop through ALL allocated batches (not just first one)
        foreach ($item->itemBatches as $itemBatch) {
            $batch = $itemBatch->inventoryBatch;
            
            if (!$batch) {
                Log::warning('Batch not found for item batch', [
                    'item_batch_id' => $itemBatch->id,
                    'item_id' => $item->id
                ]);
                continue;
            }
            
            $batchLocation = $batch->location->name ?? 'Warehouse';
            $currentLocation = $this->resolveAutoLocation($program, $status, $batchLocation);

            // ✅ Generate batch-specific remarks
            $batchRemarks = match($status) {
                'out_for_delivery' => "🚚 Delivery attempt #{$item->attempt_count} - Route: " . ($program->barangay ?? 'Unknown') . " (Batch: {$batch->batch_number})",
                'returned' => $remarks ?? "⏸️ Unclaimed - Attempt #{$item->attempt_count} failed (Batch: {$batch->batch_number})",
                'allocated' => "📦 Ready for reattempt (Previous attempts: {$item->attempt_count}) (Batch: {$batch->batch_number})",
                'delivered' => "✅ Successfully delivered after {$item->attempt_count} attempt(s) (Batch: {$batch->batch_number})",
                default => ($remarks ?? ucfirst($status) . ' via mobile app') . " (Batch: {$batch->batch_number})"
            };

            // ✅ Create stock movement record per batch
            InventoryStock::create([
                'inventory_id' => $item->inventory_id,
                'inventory_batch_id' => $batch->id,  // ✅ Specific batch tracking
                'program_item_batch_id' => $itemBatch->id,  // ✅ Link to allocation
                'quantity' => 0,  // Movement tracking only (quantity already deducted at allocation)
                'movement_type' => 'distribution',
                'transaction_type' => 'distribution',
                'unit_cost' => $batch->unit_cost ?? 0,
                'total_value' => 0,
                'movement_status' => $status,
                'current_location' => $currentLocation,
                'remarks' => $batchRemarks,
                'photo_url' => $photoUrl,  // ✅ Attach photo to each batch movement
                'transaction_date' => now()->toDateString(),
                'occurred_at' => now(),
                'transacted_by' => Auth::id(),
                'recorded_by' => Auth::id(),
                'status' => 'approved',  // Automatically approved for mobile distributions
            ]);

            Log::info('Inventory movement recorded for batch', [
                'item_id' => $item->id,
                'batch_id' => $batch->id,
                'batch_number' => $batch->batch_number,
                'status' => $status,
                'attempt' => $item->attempt_count,
                'location' => $currentLocation,
                'photo_url' => $photoUrl
            ]);
        }

    } catch (\Exception $e) {
        Log::error('Error recording inventory movement', [
            'item_id' => $item->id,
            'status' => $status,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);
        throw $e;
    }
}

  public function returnToPending(Request $request, $itemId)
{
    return DB::transaction(function () use ($request, $itemId) {
        $item = ProgramBeneficiaryItem::with([
            'programBeneficiary.subsidyProgram',
            'itemBatches.inventoryBatch'
        ])->findOrFail($itemId);

     
        if ($item->status !== 'unclaimed') {
            return response()->json([
                'success' => false, 
                'error' => 'Only unclaimed items can be returned to pending'
            ], 400);
        }

        $program = $item->programBeneficiary->subsidyProgram;

     
        $item->update([
            'status' => 'pending',
            'remarks' => $request->remarks ?? 'Returned to pending for re-delivery',
            'distributed_at' => null,
            'distributed_by' => null,
        ]);

      
        $this->recordInventoryMovement(
            $item, 
            $program, 
            'allocated',  
            "🔄 Reattempt scheduled: " . ($request->remarks ?? 'Coordinator initiated reattempt'),
            null  
        );

        Log::info('Item returned to pending for reattempt', [
            'item_id' => $itemId,
            'program_id' => $program->id,
            'coordinator_id' => Auth::id()
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Item returned to pending. Ready for redelivery.',
            'item' => $item->fresh()
        ]);
    });
}
/**
 * ✅ FIXED: Cancel distribution with proper batch restoration
 */
public function cancelItemDistribution(Request $request, $itemId)
{
    $request->validate([
        'reason' => 'required|string|max:500',
        'photo' => 'nullable|string',
    ]);

    return DB::transaction(function () use ($request, $itemId) {
        try {
            $item = ProgramBeneficiaryItem::with([
                'programBeneficiary.subsidyProgram',
                'itemBatches.inventoryBatch.location'  // ✅ Load all batches
            ])->findOrFail($itemId);

            $program = $item->programBeneficiary->subsidyProgram;

            // ✅ Validation: cannot cancel distributed items
            if ($item->status === 'distributed') {
                return response()->json([
                    'success' => false,
                    'error' => 'Cannot cancel an already distributed item'
                ], 400);
            }

            // ✅ Validate batch allocations exist
            if ($item->itemBatches()->count() === 0) {
                return response()->json([
                    'success' => false,
                    'error' => 'No batch allocations found for this item.'
                ], 400);
            }

            // ✅ Optional photo proof storage
            $proofPhotoPath = null;
            if ($request->filled('photo')) {
                try {
                    $proofPhotoPath = $this->storeBase64Image(
                        $request->photo,
                        'cancelled',
                        "cancel_{$itemId}_" . time()
                    );
                } catch (\Exception $e) {
                    Log::error("Failed to store cancellation photo", [
                        'error' => $e->getMessage()
                    ]);
                }
            }

            // ✅ Restore inventory for each allocated batch
            foreach ($item->itemBatches as $itemBatch) {
                $batch = $itemBatch->inventoryBatch;
                $inventoryId = $batch->inventory_id;

                Log::info("Restoring batch due to cancellation", [
                    'batch_id' => $batch->id,
                    'batch_number' => $batch->batch_number,
                    'quantity' => $itemBatch->quantity,
                    'old_balance' => $batch->current_balance
                ]);

                // Step 1: Restore batch stock
                $batch->increment('current_balance', $itemBatch->quantity);

                // Step 2: Recalculate total inventory balance
                $totalBalance = InventoryBatch::where('inventory_id', $inventoryId)
                    ->sum('current_balance');

                // Step 3: Cancel original distribution records for THIS batch
                $cancelledCount = DB::table('inventory_stocks')
                    ->where('program_item_batch_id', $itemBatch->id)
                    ->where('movement_type', 'distribution')
                    ->where('status', 'pending')
                    ->update([
                        'movement_status' => 'cancelled',
                        'cancelled_at' => now(),
                        'cancellation_reason' => 'Distribution cancelled: ' . $request->reason,
                        'updated_at' => now()
                    ]);

                Log::info("Original allocation cancelled for batch", [
                    'batch_id' => $batch->id,
                    'records_updated' => $cancelledCount
                ]);

                // Step 4: Create reversal (stock_in) entry for THIS batch
                InventoryStock::create([
                    'inventory_id' => $inventoryId,
                    'inventory_batch_id' => $batch->id,  // ✅ Specific batch
                    'program_item_batch_id' => $itemBatch->id,
                    'quantity' => $itemBatch->quantity,  // ✅ Batch-specific quantity
                    'movement_type' => 'stock_in',
                    'transaction_type' => 'return',
                    'unit_cost' => $batch->unit_cost,
                    'total_value' => $itemBatch->quantity * $batch->unit_cost,
                    'running_balance' => $totalBalance,
                    'reference_number' => 'CANCEL-ITEM-' . $item->id . '-BATCH-' . $batch->id,
                    'source' => 'Cancelled Distribution - ' . $program->title,
                    'destination' => $batch->location->name ?? 'Warehouse',
                    'transaction_date' => now()->toDateString(),
                    'occurred_at' => now(),
                    'remarks' => "🚫 Stock restored from cancelled distribution (Batch: {$batch->batch_number}): " . $request->reason,
                    'photo_url' => $proofPhotoPath,  // ✅ Attach cancellation photo
                    'status' => 'approved',
                    'movement_status' => 'returned',
                    'current_location' => $batch->location->name ?? 'Warehouse',
                    'transacted_by' => Auth::id(),
                    'recorded_by' => Auth::id(),
                ]);

                Log::info("Batch restored successfully", [
                    'batch_id' => $batch->id,
                    'batch_number' => $batch->batch_number,
                    'new_balance' => $batch->fresh()->current_balance,
                    'total_inventory_balance' => $totalBalance
                ]);
            }

            // ✅ Delete batch allocations (free them up for other programs)
            $deletedBatches = $item->itemBatches()->count();
            $item->itemBatches()->delete();

            // ✅ Update item to cancelled state
            $item->update([
                'status' => 'cancelled',
                'remarks' => $request->reason,
                'photo_proof' => $proofPhotoPath,
                'signature' => null,
                'distributed_at' => null,
                'distributed_by' => null,
                'inventory_id' => null,  // ✅ Clear inventory link
            ]);

            Log::info('Distribution cancelled and inventory restored', [
                'item_id' => $itemId,
                'program_id' => $program->id,
                'batches_restored' => $deletedBatches,
                'reason' => $request->reason,
                'cancelled_by' => Auth::id()
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Distribution cancelled and stock returned to inventory',
                'data' => [
                    'item' => $item->fresh(),
                    'batches_restored' => $deletedBatches,
                    'restored' => true,
                    'available_for_reassignment' => true
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error in cancelItemDistribution', [
                'item_id' => $itemId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to cancel distribution: ' . $e->getMessage()
            ], 500);
        }
    });
}


    public function startDelivery(Request $request, $programId)
    {
        $user = Auth::user();
        
        if ($user->role !== 'coordinator') {
            return response()->json([
                'success' => false,
                'error' => 'Access denied. Only coordinators can start deliveries.'
            ], 403);
        }

        return DB::transaction(function () use ($programId, $user) {
            try {
                // Get coordinator's assigned beneficiaries
                $assignedEnrollmentIds = CoordinatorBeneficiary::where('coordinator_id', $user->id)
                    ->pluck('enrollment_id');

                $assignedBeneficiaryIds = DB::table('rsbsa_enrollments')
                    ->whereIn('id', $assignedEnrollmentIds)
                    ->pluck('beneficiary_id');

                // Get program
                $program = SubsidyProgram::with([
                    'beneficiaries' => function($q) use ($assignedBeneficiaryIds) {
                        $q->whereIn('beneficiary_id', $assignedBeneficiaryIds)
                          ->with('items');
                    }
                ])->findOrFail($programId);

                // Validate program status
                if ($program->approval_status !== 'approved') {
                    return response()->json([
                        'success' => false,
                        'error' => 'Program is not yet approved'
                    ], 400);
                }

                if ($program->status !== 'ongoing') {
                    return response()->json([
                        'success' => false,
                        'error' => 'Program is not active'
                    ], 400);
                }

                // Check if coordinator has assigned beneficiaries in this program
                if ($program->beneficiaries->isEmpty()) {
                    return response()->json([
                        'success' => false,
                        'error' => 'You have no assigned beneficiaries in this program'
                    ], 403);
                }

                // Get all pending items
                $pendingItems = collect();
                foreach ($program->beneficiaries as $beneficiary) {
                    $pendingItems = $pendingItems->merge(
                        $beneficiary->items->where('status', 'pending')
                    );
                }

                if ($pendingItems->isEmpty()) {
                    return response()->json([
                        'success' => false,
                        'error' => 'No pending items to deliver. All items may already be out for delivery or completed.'
                    ], 400);
                }

                Log::info('Starting delivery', [
                    'program_id' => $programId,
                    'coordinator_id' => $user->id,
                    'pending_items_count' => $pendingItems->count()
                ]);

                // Update all pending items to out_for_delivery
                $updatedCount = 0;
                foreach ($pendingItems as $item) {
                    $item->update([
                        'status' => 'out_for_delivery',
                        'attempt_count' => $item->attempt_count + 1,
                        'last_attempt_at' => now(),
                    ]);

                    // Record inventory movement
                    $this->recordInventoryMovement(
                        $item, 
                        $program, 
                        'out_for_delivery',
                        "🚚 Coordinator started delivery route for {$program->barangay}"
                    );

                    $updatedCount++;
                }

                Log::info('Delivery started successfully', [
                    'program_id' => $programId,
                    'coordinator_id' => $user->id,
                    'items_updated' => $updatedCount
                ]);

                // Reload program with fresh data
                $program->load([
                    'beneficiaries.beneficiary.user',
                    'beneficiaries.items'
                ]);

                return response()->json([
                    'success' => true,
                    'message' => "Delivery started! {$updatedCount} item(s) are now out for delivery.",
                    'data' => [
                        'program_id' => $program->id,
                        'program_title' => $program->title,
                        'barangay' => $program->barangay,
                        'items_count' => $updatedCount,
                        'delivery_started_at' => now()->toDateTimeString(),
                    ]
                ]);

            } catch (\Exception $e) {
                Log::error('Error starting delivery', [
                    'program_id' => $programId,
                    'coordinator_id' => $user->id,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);

                return response()->json([
                    'success' => false,
                    'error' => 'Failed to start delivery: ' . $e->getMessage()
                ], 500);
            }
        });
    }

   public function startDeliveryByItem($itemId)
{
    return DB::transaction(function () use ($itemId) {
        try {
            $user = Auth::user();
            
            // ✅ Authorization check
            if ($user->role !== 'coordinator') {
                return response()->json([
                    'success' => false,
                    'error' => 'Access denied. Coordinator role required.'
                ], 403);
            }

            // ✅ Load item with necessary relationships
            $item = ProgramBeneficiaryItem::with([
                'programBeneficiary.subsidyProgram',
                'programBeneficiary.beneficiary.user',
                'itemBatches.inventoryBatch.location'
            ])->findOrFail($itemId);

            $program = $item->programBeneficiary->subsidyProgram;

            // ✅ Validate program status
            if ($program->approval_status !== 'approved') {
                return response()->json([
                    'success' => false,
                    'error' => 'Program is not yet approved'
                ], 400);
            }

            if ($program->status !== 'ongoing') {
                return response()->json([
                    'success' => false,
                    'error' => 'Program is not active'
                ], 400);
            }

            // ✅ Verify coordinator has access to this beneficiary
            $assignedEnrollmentIds = CoordinatorBeneficiary::where('coordinator_id', $user->id)
                ->pluck('enrollment_id');

            $assignedBeneficiaryIds = DB::table('rsbsa_enrollments')
                ->whereIn('id', $assignedEnrollmentIds)
                ->pluck('beneficiary_id');

            if (!$assignedBeneficiaryIds->contains($item->programBeneficiary->beneficiary_id)) {
                return response()->json([
                    'success' => false,
                    'error' => 'You are not assigned to this beneficiary'
                ], 403);
            }

            // ✅ Status validation - only pending items can be marked as out for delivery
            if ($item->status !== 'pending') {
                $statusMessages = [
                    'out_for_delivery' => 'Item is already out for delivery',
                    'distributed' => 'Item has already been distributed',
                    'unclaimed' => 'Item is marked as unclaimed. Use "Return to Pending" first',
                    'cancelled' => 'Item has been cancelled and cannot be delivered',
                    'damaged' => 'Item is marked as damaged',
                    'failed' => 'Delivery has failed for this item'
                ];

                $message = $statusMessages[$item->status] ?? 
                    "Cannot start delivery. Item status is '{$item->status}'. Only pending items can be sent out for delivery.";

                return response()->json([
                    'success' => false,
                    'error' => $message
                ], 400);
            }

            // ✅ Validate batch allocations exist
            if ($item->itemBatches()->count() === 0) {
                return response()->json([
                    'success' => false,
                    'error' => 'No batch allocations found for this item. Cannot start delivery.'
                ], 400);
            }

            // ✅ Update item status
            $item->update([
                'status' => 'out_for_delivery',
                'attempt_count' => $item->attempt_count + 1,
                'last_attempt_at' => now(),
            ]);

            // ✅ Record inventory movement
            // Use 'out_for_delivery' status because item is physically leaving warehouse
            $this->recordInventoryMovement(
                $item, 
                $program, 
                'out_for_delivery',
                sprintf(
                    "🚚 Coordinator started delivery - Attempt #%d for %s",
                    $item->attempt_count,
                    $program->barangay ?? 'Unknown Barangay'
                )
            );

            Log::info('Item marked as out for delivery', [
                'item_id' => $itemId,
                'item_name' => $item->item_name,
                'program_id' => $program->id,
                'program_title' => $program->title,
                'beneficiary_id' => $item->programBeneficiary->beneficiary_id,
                'beneficiary_name' => $item->programBeneficiary->beneficiary->user->full_name ?? 'Unknown',
                'coordinator_id' => $user->id,
                'coordinator_name' => $user->full_name,
                'attempt_count' => $item->attempt_count,
                'barangay' => $program->barangay
            ]);

            // ✅ Reload item with fresh data
            $item = $item->fresh([
                'programBeneficiary.beneficiary.user',
                'itemBatches.inventoryBatch.location'
            ]);

            return response()->json([
                'success' => true,
                'message' => sprintf(
                    'Item marked as out for delivery (Attempt #%d)',
                    $item->attempt_count
                ),
                'data' => [
                    'item' => [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'quantity' => $item->quantity,
                        'unit' => $item->unit,
                        'status' => $item->status,
                        'attempt_count' => $item->attempt_count,
                        'last_attempt_at' => $item->last_attempt_at?->toDateTimeString(),
                    ],
                    'beneficiary' => [
                        'id' => $item->programBeneficiary->beneficiary_id,
                        'name' => $item->programBeneficiary->beneficiary->user->full_name ?? 'Unknown',
                        'rsbsa_number' => $item->programBeneficiary->beneficiary->rsbsa_number,
                        'barangay' => $item->programBeneficiary->beneficiary->barangay,
                        'contact_number' => $item->programBeneficiary->beneficiary->contact_number,
                    ],
                    'program' => [
                        'id' => $program->id,
                        'title' => $program->title,
                        'barangay' => $program->barangay,
                    ],
                    'started_at' => now()->toDateTimeString(),
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error starting delivery for item', [
                'item_id' => $itemId,
                'coordinator_id' => Auth::id(),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to start delivery: ' . $e->getMessage()
            ], 500);
        }
    });
}

    /**
     * ✅ GET DELIVERY STATUS - Check if coordinator can start delivery
     */
    public function getDeliveryStatus($programId)
    {
        $user = Auth::user();
        
        if ($user->role !== 'coordinator') {
            return response()->json([
                'success' => false,
                'error' => 'Access denied. Coordinator role required.'
            ], 403);
        }

        try {
            // Get coordinator's assigned beneficiaries
            $assignedEnrollmentIds = CoordinatorBeneficiary::where('coordinator_id', $user->id)
                ->pluck('enrollment_id');

            $assignedBeneficiaryIds = DB::table('rsbsa_enrollments')
                ->whereIn('id', $assignedEnrollmentIds)
                ->pluck('beneficiary_id');

            // Get program with items
            $program = SubsidyProgram::with([
                'beneficiaries' => function($q) use ($assignedBeneficiaryIds) {
                    $q->whereIn('beneficiary_id', $assignedBeneficiaryIds)
                      ->with('items');
                }
            ])->findOrFail($programId);

            // Count items by status
            $allItems = collect();
            foreach ($program->beneficiaries as $beneficiary) {
                $allItems = $allItems->merge($beneficiary->items);
            }

            $stats = [
                'total_items' => $allItems->count(),
                'pending' => $allItems->where('status', 'pending')->count(),
                'out_for_delivery' => $allItems->where('status', 'out_for_delivery')->count(),
                'distributed' => $allItems->where('status', 'distributed')->count(),
                'unclaimed' => $allItems->where('status', 'unclaimed')->count(),
                'cancelled' => $allItems->where('status', 'cancelled')->count(),
            ];

            $canStartDelivery = $program->approval_status === 'approved' 
                && $program->status === 'ongoing'
                && $stats['pending'] > 0;

            return response()->json([
                'success' => true,
                'data' => [
                    'program_id' => $program->id,
                    'program_title' => $program->title,
                    'program_status' => $program->status,
                    'approval_status' => $program->approval_status,
                    'can_start_delivery' => $canStartDelivery,
                    'stats' => $stats,
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error getting delivery status', [
                'program_id' => $programId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to get delivery status: ' . $e->getMessage()
            ], 500);
        }
    }
}