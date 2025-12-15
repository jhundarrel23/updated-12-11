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
use App\Models\RsbsaEnrollment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Mail;
use App\Mail\Beneficiary\DeliveryNotificationMail;

class MobileDistributionController extends Controller
{
    const RBO_SECTOR_ID = 6;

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

        $pendingEnrollments = $this->getCoordinatorPendingEnrollmentsCount($user);

        // ✅ Calculate total beneficiaries (unique beneficiaries assigned to this coordinator)
        $totalBeneficiaries = CoordinatorBeneficiary::where('coordinator_id', $user->id)
            ->distinct('enrollment_id')
            ->count('enrollment_id');

        // ✅ Calculate total distributed items
        $totalDistributed = $items->where('status', 'distributed')->count();

        // ✅ Calculate unclaimed items
        $unclaimedItems = $items->where('status', 'unclaimed')->count();

        return response()->json([
            'success' => true,
            'stats' => [
                'active_programs' => $activePrograms,
                'pending_distributions' => $pendingDistributions,
                'pending_enrollments' => $pendingEnrollments,
                'completed_today' => $completedToday,
                'total_value' => round($totalValue, 2),
                'total_beneficiaries' => $totalBeneficiaries,
                'total_distributed' => $totalDistributed,
                'unclaimed_items' => $unclaimedItems,
            ]
        ]);
    }

    /**
     * Count pending RSBSA enrollments awaiting interview for the coordinator.
     */
    private function getCoordinatorPendingEnrollmentsCount($user): int
    {
        if (!$user || $user->role !== 'coordinator') {
            return 0;
        }

        $sectorId = $user->sector_id;

        if (!$sectorId) {
            return 0;
        }

        $pendingQuery = RsbsaEnrollment::query()
            ->whereNull('reviewed_by')
            ->where('application_status', 'pending')
            ->whereHas('beneficiaryDetail.user', function ($q) {
                $q->where('status', 'active');
            });

        if ($sectorId != self::RBO_SECTOR_ID) {
            $categoryId = DB::table('commodities')
                ->where('sector_id', $sectorId)
                ->value('category_id');

            if (!$categoryId) {
                return 0;
            }

            $pendingQuery->whereHas('beneficiaryDetail.farmProfiles.farmParcels.commodities', function ($q) use ($categoryId) {
                $q->where('category_id', $categoryId);
            });
        }

        return $pendingQuery->count();
    }

    // ═══════════════════════════════════════════════════════════
    //  BENEFICIARY PROGRAMS
    // ═══════════════════════════════════════════════════════════
    public function myBeneficiaryPrograms()
    {
        try {
            $user = Auth::user();
            $beneficiary = BeneficiaryDetail::where('user_id', $user->id)->first();

            if (!$beneficiary) {
                return response()->json([
                    'success' => false,
                    'message' => 'You are not registered as a beneficiary.',
                    'programs' => []
                ], 404);
            }

        $programs = ProgramBeneficiary::where('beneficiary_id', $beneficiary->id)
            ->with([
                'subsidyProgram.creator:id,fname,lname,mname,extension_name',
                'subsidyProgram:id,title,description,start_date,end_date,status,approval_status,barangay,created_by',
                'items:id,program_beneficiary_id,item_name,quantity,unit,unit_value,total_value,status,distributed_at'
            ])
            ->get()
            ->filter(function ($pb) {
                // Filter out any program beneficiaries without a subsidy program
                return $pb->subsidyProgram !== null;
            })
            ->map(function ($pb) {
                $items = $pb->items ?? collect();
                $totalValue = $items->sum('total_value');
                $subsidyProgram = $pb->subsidyProgram;
                
                return [
                    'id' => $pb->id,
                    'program' => [
                        'id' => $subsidyProgram->id,
                        'title' => $subsidyProgram->title ?? 'Untitled Program',
                        'description' => $subsidyProgram->description,
                        'start_date' => $subsidyProgram->start_date,
                        'end_date' => $subsidyProgram->end_date,
                        'status' => $subsidyProgram->status,
                        'approval_status' => $subsidyProgram->approval_status,
                        'barangay' => $subsidyProgram->barangay,
                        'creator' => $subsidyProgram->creator ? [
                            'id' => $subsidyProgram->creator->id,
                            'full_name' => trim(($subsidyProgram->creator->fname ?? '') . ' ' . 
                                            ($subsidyProgram->creator->mname ? $subsidyProgram->creator->mname[0] . '. ' : '') . 
                                            ($subsidyProgram->creator->lname ?? '') . ' ' . 
                                            ($subsidyProgram->creator->extension_name ?? ''))
                        ] : null,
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
                            'distributed_at' => $item->distributed_at,
                        ];
                    })->values()->all(),
                    'total_items' => $items->count(),
                    'distributed_items' => $items->where('status', 'distributed')->count(),
                    'pending_items' => $items->where('status', 'pending')->count(),
                    'total_value' => $totalValue,
                ];
            })
            ->values()
            ->all();

            return response()->json([
                'success' => true, 
                'data' => $programs,
                'count' => count($programs)
            ]);
        } catch (\Exception $e) {
            Log::error('❌ Error fetching beneficiary programs', [
                'user_id' => Auth::id(),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch programs: ' . $e->getMessage(),
                'data' => []
            ], 500);
        }
    }

    public function myBeneficiaryProgramDetails($id)
    {
        $user = Auth::user();
        $beneficiary = BeneficiaryDetail::where('user_id', $user->id)->first();

        if (!$beneficiary) {
            return response()->json([
                'success' => false,
                'message' => 'You are not registered as a beneficiary.'
            ], 404);
        }

        $programBeneficiary = ProgramBeneficiary::where('beneficiary_id', $beneficiary->id)
            ->where('id', $id)
            ->with([
                'subsidyProgram.creator:id,fname,lname,mname,extension_name',
                'subsidyProgram:id,title,description,start_date,end_date,status,approval_status,barangay,created_by',
                'items.inventory:id,item_name,unit_of_measure',
                'items.itemBatches.inventoryBatch.location:id,name',
                'items.distributor:id,fname,lname,mname,extension_name'
            ])
            ->firstOrFail();

        $totalValue = $programBeneficiary->items->sum('total_value');

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $programBeneficiary->id,
                'program' => [
                    'id' => $programBeneficiary->subsidyProgram->id,
                    'title' => $programBeneficiary->subsidyProgram->title,
                    'description' => $programBeneficiary->subsidyProgram->description,
                    'start_date' => $programBeneficiary->subsidyProgram->start_date,
                    'end_date' => $programBeneficiary->subsidyProgram->end_date,
                    'status' => $programBeneficiary->subsidyProgram->status,
                    'approval_status' => $programBeneficiary->subsidyProgram->approval_status,
                    'barangay' => $programBeneficiary->subsidyProgram->barangay,
                    'creator' => $programBeneficiary->subsidyProgram->creator ? [
                        'id' => $programBeneficiary->subsidyProgram->creator->id,
                        'full_name' => trim(($programBeneficiary->subsidyProgram->creator->fname ?? '') . ' ' . 
                                            ($programBeneficiary->subsidyProgram->creator->mname ? $programBeneficiary->subsidyProgram->creator->mname[0] . '. ' : '') . 
                                            ($programBeneficiary->subsidyProgram->creator->lname ?? '') . ' ' . 
                                            ($programBeneficiary->subsidyProgram->creator->extension_name ?? ''))
                    ] : null,
                ],
                'items' => $programBeneficiary->items->map(function ($item) {
                    return [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'quantity' => $item->quantity,
                        'unit' => $item->unit,
                        'unit_value' => $item->unit_value ?? 0,
                        'total_value' => $item->total_value ?? 0,
                        'status' => $item->status,
                        'distributed_at' => $item->distributed_at,
                        'distributed_by' => $item->distributor ? trim(($item->distributor->fname ?? '') . ' ' . 
                                                                      ($item->distributor->mname ? $item->distributor->mname[0] . '. ' : '') . 
                                                                      ($item->distributor->lname ?? '') . ' ' . 
                                                                      ($item->distributor->extension_name ?? '')) : null,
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
                'total_items' => $programBeneficiary->items->count(),
                'total_value' => $totalValue,
            ]
        ]);
    }

    // ═══════════════════════════════════════════════════════════
    //  DISTRIBUTE ITEM - With proper error handling
    // ═══════════════════════════════════════════════════════════
   /**
 * FIXED: Distribute item with proper batch tracking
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
                'itemBatches.inventoryBatch.location'
            ])->findOrFail($itemId);

            $program = $item->programBeneficiary->subsidyProgram;

            // Validate program approval status
            if ($program->approval_status !== 'approved') {
                return response()->json([
                    'success' => false, 
                    'error' => 'Program is not approved.'
                ], 403);
            }

            // Allow distribution even if program is completed, as long as item is unclaimed/pending
            // This allows distributing unclaimed items from completed programs
            $allowedItemStatuses = ['pending', 'unclaimed', 'out_for_delivery'];
            if (!in_array($item->status, $allowedItemStatuses) && $program->status === 'completed') {
                return response()->json([
                    'success' => false, 
                    'error' => 'Cannot distribute item. Program is completed and item is not in a distributable state.'
                ], 403);
            }

            // For non-completed programs, still require ongoing status
            if ($program->status !== 'ongoing' && $program->status !== 'completed') {
                return response()->json([
                    'success' => false, 
                    'error' => 'Program is not in active state.'
                ], 403);
            }

            // Validate ALL batch allocations exist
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

            // Store photo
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

            // Store signature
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

            // Record inventory movement for ALL batches
            $this->recordInventoryMovement(
                $item, 
                $program, 
                'delivered', 
                $request->remarks,
                $photoPath
            );

            Log::info('Item distributed successfully via mobile', [
                'item_id' => $itemId,
                'distributed_by' => Auth::id(),
                'program_id' => $program->id,
                'attempts' => $item->attempt_count,
                'batches_tracked' => $item->itemBatches->count(),
                'photo_path' => $photoPath,
                'signature_path' => $signaturePath
            ]);

            // Return fresh data with URLs
            $itemFresh = $item->fresh();
            $responseData = $itemFresh->toArray();
            $responseData['photo_proof_url'] = $photoPath ? asset('distribution/' . $photoPath) : null;
            $responseData['signature_url'] = $signaturePath ? asset('distribution/' . $signaturePath) : null;
            $responseData['batches_distributed'] = $item->itemBatches->count();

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
}/**
 * Mark item as unclaimed (unsuccessful delivery attempt)
 * Item stays with coordinator - records failed attempt only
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
            'itemBatches.inventoryBatch.location'
        ])->findOrFail($itemId);

        $program = $item->programBeneficiary->subsidyProgram;

        // Validate program approval status
        if ($program->approval_status !== 'approved') {
            return response()->json([
                'success' => false, 
                'error' => 'Program is not approved.'
            ], 403);
        }

        // Allow unclaiming even if program is completed, as long as item is out for delivery
        // This allows handling unclaimed items from completed programs
        if ($program->status !== 'ongoing' && $program->status !== 'completed') {
            return response()->json([
                'success' => false, 
                'error' => 'Program is not in active state.'
            ], 403);
        }

        // Prevent unclaiming already distributed items
        if ($item->status === 'distributed') {
            return response()->json([
                'success' => false, 
                'error' => 'Cannot unclaim an already distributed item.'
            ], 400);
        }

        // Must be out for delivery to mark as unclaimed
        if ($item->status !== 'out_for_delivery') {
            return response()->json([
                'success' => false, 
                'error' => "Cannot unclaim item with status '{$item->status}'. Item must be out for delivery."
            ], 400);
        }

        // Store photo proof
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

        // Update item to unclaimed status (still with coordinator)
        $item->update([
            'status' => 'unclaimed',
            'remarks' => $request->reason,
            'last_attempt_at' => now(),
            'distributed_at' => null,
            'distributed_by' => null,
        ]);

        // Record inventory movement as "unclaimed" (item still with coordinator)
        $this->recordInventoryMovement(
            $item, 
            $program, 
            'unclaimed',
            "Attempt #{$item->attempt_count} - {$request->reason}",
            $proofPhotoPath,
            "Coordinator - Brgy. {$program->barangay}"
        );

        Log::info('Item marked unclaimed', [
            'item_id' => $itemId,
            'program_id' => $program->id,
            'attempt' => $item->attempt_count,
            'reason' => $request->reason
        ]);

        return response()->json([
            'success' => true, 
            'message' => "Delivery attempt #{$item->attempt_count} recorded as unsuccessful.",
            'item' => $item->fresh()
        ]);
    });
}


/**
 * Return unclaimed items back to their original warehouse location
 */
public function returnUnclaimedToWarehouse($itemId)
{
    return DB::transaction(function () use ($itemId) {
        $user = Auth::user();
        
        // Authorization check
        if ($user->role !== 'coordinator') {
            return response()->json([
                'success' => false,
                'error' => 'Access denied. Coordinator role required.'
            ], 403);
        }

        // Load item with batch locations
        $item = ProgramBeneficiaryItem::with([
            'programBeneficiary.subsidyProgram',
            'itemBatches.inventoryBatch.location'
        ])->findOrFail($itemId);

        $program = $item->programBeneficiary->subsidyProgram;

        // Validate item status - prevent if already returned
        if ($item->status === 'returned') {
            return response()->json([
                'success' => false,
                'error' => 'This item has already been returned to warehouse.'
            ], 400);
        }

        if ($item->status !== 'unclaimed') {
            return response()->json([
                'success' => false,
                'error' => 'Only unclaimed items can be returned to warehouse.'
            ], 400);
        }

        // Check if item was already returned (by checking inventory movements)
        $itemBatchIds = $item->itemBatches()->pluck('id');
        $alreadyReturned = InventoryStock::whereIn('program_item_batch_id', $itemBatchIds)
            ->where('movement_status', 'returned')
            ->where('transaction_type', 'return')
            ->exists();

        if ($alreadyReturned) {
            return response()->json([
                'success' => false,
                'error' => 'This item has already been returned to warehouse.'
            ], 400);
        }

        // Validate batch allocations exist
        if ($item->itemBatches()->count() === 0) {
            return response()->json([
                'success' => false,
                'error' => 'No batch allocations found.'
            ], 400);
        }

        // Record return to warehouse for each batch
        foreach ($item->itemBatches as $itemBatch) {
            $batch = $itemBatch->inventoryBatch;
            $warehouseLocation = $batch->location->name ?? 'Main Warehouse';

            InventoryStock::create([
                'inventory_id' => $item->inventory_id,
                'inventory_batch_id' => $batch->id,
                'program_item_batch_id' => $itemBatch->id,
                'quantity' => 0,
                'movement_type' => 'distribution',
                'transaction_type' => 'return',
                'unit_cost' => $batch->unit_cost ?? 0,
                'total_value' => 0,
                'movement_status' => 'returned',
                'current_location' => $warehouseLocation,
                'remarks' => "Returned to {$warehouseLocation} - Batch {$batch->batch_number}",
                'transaction_date' => now()->toDateString(),
                'occurred_at' => now(),
                'transacted_by' => Auth::id(),
                'recorded_by' => Auth::id(),
                'status' => 'approved',
            ]);
        }

        // ✅ UPDATE: Set item status to 'returned'
        $item->update([
            'status' => 'returned',
            'remarks' => ($item->remarks ? $item->remarks . ' | ' : '') . 'Returned to warehouse on ' . now()->format('Y-m-d H:i:s'),
        ]);

        // Refresh item to get updated data
        $item->refresh();

        Log::info('Unclaimed item returned to warehouse', [
            'item_id' => $itemId,
            'batches_returned' => $item->itemBatches->count(),
            'status_updated' => 'returned'
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Items returned to warehouse.',
            'data' => [
                'item' => [
                    'id' => $item->id,
                    'item_name' => $item->item_name,
                    'status' => $item->status, // Now returns 'returned'
                    'returned_at' => $item->returned_at,
                    'attempt_count' => $item->attempt_count,
                ],
                'batches_returned' => $item->itemBatches->map(function($ib) {
                    return [
                        'batch_number' => $ib->inventoryBatch->batch_number,
                        'warehouse_location' => $ib->inventoryBatch->location->name ?? 'Main Warehouse',
                        'quantity' => $ib->quantity,
                    ];
                }),
            ]
        ]);
    });
}



    // ═══════════════════════════════════════════════════════════
    //  FIXED: Store Base64 Image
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

            // Ensure directory exists
            $fullPath = public_path('distribution/' . $directory);
            if (!file_exists($fullPath)) {
                mkdir($fullPath, 0775, true);
                Log::info("Created directory", ['path' => $fullPath]);
            }

            // Use 'distribution' disk (public/distribution)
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

        // If item is marked as damaged via generic status update, ensure it is
        // also queued for stock room verification so it appears in the
        // Stock Room Verification pending list.
        if ($request->status === 'damaged') {
            // Avoid creating duplicate pending returns if they already exist
            try {
                $this->queueDamagedItemForWarehouseInspection(
                    $item->fresh(['itemBatches.inventoryBatch.location', 'itemBatches.inventoryStocks']),
                    $program,
                    'unspecified',
                    $request->remarks ?? 'Marked as damaged via status update',
                    $photoPath
                );
            } catch (\Throwable $e) {
                \Log::error('Failed to queue damaged item from updateItemStatus', [
                    'item_id' => $item->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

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
public function getItemDistributionTrail($itemId)
{
    try {
        $item = ProgramBeneficiaryItem::findOrFail($itemId);
        
        $query = ProgramBeneficiaryItem::with([
            'programBeneficiary.beneficiary.user:id,fname,lname,mname,extension_name',
            'programBeneficiary.beneficiary:id,user_id,rsbsa_number,barangay,municipality',
            'programBeneficiary.subsidyProgram:id,title,barangay',
            'itemBatches.inventoryBatch.location:id,name',
            'itemBatches.inventoryStocks' => function($q) {
                $q->orderByRaw('COALESCE(occurred_at, created_at) ASC');
            },
            'itemBatches.inventoryStocks.transactor:id,fname,lname,mname,extension_name,role',
            'itemBatches.inventoryStocks.approver:id,fname,lname,mname,extension_name,role',
            'distributor:id,fname,lname,mname,extension_name'
        ]);
        
        $item = $query->findOrFail($itemId);
        
        if ($item->status === 'cancelled') {
            $hasDeletedBatches = DB::table('program_item_batches')
                ->where('program_beneficiary_item_id', $item->id)
                ->whereNotNull('deleted_at')
                ->exists();
            
            if ($hasDeletedBatches) {
                $item->load([
                    'itemBatches' => function($q) {
                        $q->withTrashed()->with([
                            'inventoryBatch.location:id,name',
                            'inventoryStocks' => function($sq) {
                                $sq->orderByRaw('COALESCE(occurred_at, created_at) ASC');
                            },
                            'inventoryStocks.transactor:id,fname,lname,mname,extension_name,role',
                            'inventoryStocks.approver:id,fname,lname,mname,extension_name,role'
                        ]);
                    }
                ]);
                
                Log::info('Loaded soft-deleted batches for verified cancelled item', [
                    'item_id' => $itemId,
                    'batches_count' => $item->itemBatches->count()
                ]);
            } else {
                Log::info('Using active batches for pending verification', [
                    'item_id' => $itemId,
                    'batches_count' => $item->itemBatches->count()
                ]);
            }
        }

        if ($item->itemBatches->isEmpty()) {
            return response()->json([
                'success' => true,
                'message' => 'Item has no batch allocations yet',
                'item' => [
                    'id' => $item->id,
                    'item_name' => $item->item_name,
                    'quantity' => $item->quantity,
                    'unit' => $item->unit,
                    'status' => $item->status,
                ],
                'beneficiary' => [
                    'name' => $item->programBeneficiary->beneficiary->user->full_name ?? 'Unknown',
                    'rsbsa_number' => $item->programBeneficiary->beneficiary->rsbsa_number ?? 'N/A',
                    'barangay' => $item->programBeneficiary->beneficiary->barangay ?? 'Unknown',
                    'municipality' => $item->programBeneficiary->beneficiary->municipality ?? 'Unknown',
                ],
                'program' => [
                    'id' => $item->programBeneficiary->subsidyProgram->id,
                    'title' => $item->programBeneficiary->subsidyProgram->title,
                    'barangay' => $item->programBeneficiary->subsidyProgram->barangay,
                ],
                'batches' => [],
                'timeline' => [],
                'statistics' => [
                    'total_events' => 0,
                    'allocation_events' => 0,
                    'delivery_attempts' => 0,
                    'unclaimed_attempts' => 0,
                    'returned_to_warehouse' => 0,
                    'cancellation_events' => 0,
                    'verified_returns' => 0,
                    'has_successful_delivery' => false,
                    'is_cancelled' => $item->status === 'cancelled',
                    'is_verified_returned' => false,
                    'is_unclaimed' => false,
                ],
            ]);
        }

        $timeline = $item->itemBatches->flatMap(function($ib) {
            return $ib->inventoryStocks->map(function($stock) use ($ib) {
                return [
                    'id' => $stock->id,
                    'batch_number' => $ib->inventoryBatch->batch_number ?? 'N/A',
                    'location_name' => $ib->inventoryBatch->location->name ?? 'Unknown',
                    'movement_status' => $stock->movement_status,
                    'movement_type' => $stock->movement_type,
                    'transaction_type' => $stock->transaction_type,
                    'status' => $stock->status,
                    'is_verified' => $stock->is_verified,
                    'current_location' => $stock->current_location,
                    'remarks' => $stock->remarks,
                    'occurred_at' => $stock->occurred_at 
                        ? $stock->occurred_at->toDateTimeString() 
                        : $stock->created_at->toDateTimeString(),
                    'transacted_by' => $stock->transactor?->full_name ?? 'System',
                    'transacted_by_role' => $stock->transactor?->role ?? null,
                    'approved_by' => $stock->approver?->full_name ?? null,
                    'approved_by_role' => $stock->approver?->role ?? null,
                    'approved_at' => $stock->approved_at?->toDateTimeString() ?? null,
                    'photo_url' => $stock->photo_url 
                        ? asset('distribution/' . $stock->photo_url) 
                        : null,
                    'reference_number' => $stock->reference_number,
                    'source' => $stock->source,
                    'destination' => $stock->destination,
                ];
            });
        })->values();

        $deliveryAttempts = $timeline->where('movement_status', 'out_for_delivery')->count();
        $unclaimedAttempts = $timeline->where('movement_status', 'unclaimed')->count();
        $returnedToWarehouse = $timeline->where('movement_status', 'returned')->count();
        $allocationEvents = $timeline->whereIn('movement_status', ['allocated', 'approved_ready'])->count();
        $cancellationEvents = $timeline->where('movement_status', 'returning_to_stock_room')->count();
        $verifiedReturns = $timeline->where('movement_status', 'stock_room_verified')->count();

        return response()->json([
            'success' => true,
            'item' => [
                'id' => $item->id,
                'item_name' => $item->item_name,
                'quantity' => $item->quantity,
                'unit' => $item->unit,
                'status' => $item->status,
                'attempt_count' => $item->attempt_count,
                'photo_proof' => $item->photo_proof,
                'photo_proof_url' => $item->photo_proof 
                    ? asset('distribution/' . $item->photo_proof) 
                    : null,
                'signature' => $item->signature,
                'signature_url' => $item->signature 
                    ? asset('distribution/' . $item->signature) 
                    : null,
                'distributed_at' => $item->distributed_at?->toDateTimeString(),
                'distributed_by' => $item->distributor?->full_name,
                'last_attempt_at' => $item->last_attempt_at?->toDateTimeString(),
                'remarks' => $item->remarks,
            ],
            'beneficiary' => [
                'name' => $item->programBeneficiary->beneficiary->user->full_name ?? 'Unknown',
                'rsbsa_number' => $item->programBeneficiary->beneficiary->rsbsa_number ?? 'N/A',
                'barangay' => $item->programBeneficiary->beneficiary->barangay ?? 'Unknown',
                'municipality' => $item->programBeneficiary->beneficiary->municipality ?? 'Unknown',
            ],
            'program' => [
                'id' => $item->programBeneficiary->subsidyProgram->id,
                'title' => $item->programBeneficiary->subsidyProgram->title,
                'barangay' => $item->programBeneficiary->subsidyProgram->barangay,
            ],
            'batches' => $item->itemBatches->map(function($batch) {
                return [
                    'id' => $batch->id,
                    'batch_number' => $batch->inventoryBatch->batch_number ?? 'N/A',
                    'quantity' => $batch->quantity,
                    'location' => $batch->inventoryBatch->location->name ?? 'Unknown',
                    'expiry_date' => $batch->inventoryBatch->expiry_date,
                    'is_deleted' => $batch->trashed(),
                ];
            }),
            'timeline' => $timeline,
            'statistics' => [
                'total_events' => $timeline->count(),
                'allocation_events' => $allocationEvents,
                'delivery_attempts' => $deliveryAttempts,
                'unclaimed_attempts' => $unclaimedAttempts,
                'returned_to_warehouse' => $returnedToWarehouse,
                'cancellation_events' => $cancellationEvents,
                'verified_returns' => $verifiedReturns,
                'has_successful_delivery' => $item->status === 'distributed',
                'is_cancelled' => $item->status === 'cancelled',
                'is_verified_returned' => $verifiedReturns > 0,
                'is_unclaimed' => $item->status === 'unclaimed',
            ],
        ]);

    } catch (\Exception $e) {
        Log::error('Error fetching distribution trail', [
            'item_id' => $itemId,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString(),
        ]);

        return response()->json([
            'success' => false,
            'error' => 'Failed to fetch distribution trail: ' . $e->getMessage()
        ], 500);
    }
}

    // ═══════════════════════════════════════════════════════════
    //  BENEFICIARY - GET MY ITEM DISTRIBUTION TRAIL
    // ═══════════════════════════════════════════════════════════
    public function getMyItemDistributionTrail($itemId)
    {
        try {
            $user = Auth::user();
            $beneficiary = BeneficiaryDetail::where('user_id', $user->id)->first();

            if (!$beneficiary) {
                return response()->json([
                    'success' => false,
                    'message' => 'You are not registered as a beneficiary.'
                ], 404);
            }

            // Verify the item belongs to this beneficiary
            $item = ProgramBeneficiaryItem::whereHas('programBeneficiary', function($q) use ($beneficiary) {
                    $q->where('beneficiary_id', $beneficiary->id);
                })
                ->with([
                    'programBeneficiary.beneficiary.user:id,fname,lname,mname,extension_name',
                    'programBeneficiary.beneficiary:id,user_id,rsbsa_number,barangay,municipality',
                    'programBeneficiary.subsidyProgram:id,title,barangay',
                    'itemBatches.inventoryBatch.location:id,name',
                    'itemBatches.inventoryStocks' => function($q) {
                        $q->orderByRaw('COALESCE(occurred_at, created_at) ASC');
                    },
                    'itemBatches.inventoryStocks.transactor:id,fname,lname,mname,extension_name,role',
                    'itemBatches.inventoryStocks.approver:id,fname,lname,mname,extension_name,role',
                    'distributor:id,fname,lname,mname,extension_name'
                ])
                ->findOrFail($itemId);

            // Handle cancelled items with soft-deleted batches
            if ($item->status === 'cancelled') {
                $hasDeletedBatches = DB::table('program_item_batches')
                    ->where('program_beneficiary_item_id', $item->id)
                    ->whereNotNull('deleted_at')
                    ->exists();
                
                if ($hasDeletedBatches) {
                    $item->load([
                        'itemBatches' => function($q) {
                            $q->withTrashed()->with([
                                'inventoryBatch.location:id,name',
                                'inventoryStocks' => function($sq) {
                                    $sq->orderByRaw('COALESCE(occurred_at, created_at) ASC');
                                },
                                'inventoryStocks.transactor:id,fname,lname,mname,extension_name,role',
                                'inventoryStocks.approver:id,fname,lname,mname,extension_name,role'
                            ]);
                        }
                    ]);
                }
            }

            // Build timeline from inventory stocks
            $timeline = collect();
            if ($item->itemBatches->isNotEmpty()) {
                $timeline = $item->itemBatches->flatMap(function($ib) {
                    return $ib->inventoryStocks->map(function($stock) use ($ib) {
                        return [
                            'id' => $stock->id,
                            'batch_number' => $ib->inventoryBatch->batch_number ?? 'N/A',
                            'location_name' => $ib->inventoryBatch->location->name ?? 'Unknown',
                            'movement_status' => $stock->movement_status,
                            'movement_type' => $stock->movement_type,
                            'transaction_type' => $stock->transaction_type,
                            'status' => $stock->status,
                            'is_verified' => $stock->is_verified,
                            'current_location' => $stock->current_location,
                            'remarks' => $stock->remarks,
                            'occurred_at' => $stock->occurred_at 
                                ? $stock->occurred_at->toDateTimeString() 
                                : $stock->created_at->toDateTimeString(),
                            'transacted_by' => $stock->transactor?->full_name ?? 'System',
                            'transacted_by_role' => $stock->transactor?->role ?? null,
                            'approved_by' => $stock->approver?->full_name ?? null,
                            'approved_by_role' => $stock->approver?->role ?? null,
                            'approved_at' => $stock->approved_at?->toDateTimeString() ?? null,
                            'photo_url' => $stock->photo_url 
                                ? asset('distribution/' . $stock->photo_url) 
                                : null,
                            'reference_number' => $stock->reference_number,
                            'source' => $stock->source,
                            'destination' => $stock->destination,
                        ];
                    });
                })->values();
            }

            // Calculate statistics
            $deliveryAttempts = $timeline->where('movement_status', 'out_for_delivery')->count();
            $unclaimedAttempts = $timeline->where('movement_status', 'unclaimed')->count();
            $returnedToWarehouse = $timeline->where('movement_status', 'returned')->count();
            $allocationEvents = $timeline->whereIn('movement_status', ['allocated', 'approved_ready'])->count();
            $cancellationEvents = $timeline->where('movement_status', 'returning_to_stock_room')->count();
            $verifiedReturns = $timeline->where('movement_status', 'stock_room_verified')->count();

            return response()->json([
                'success' => true,
                'item' => [
                    'id' => $item->id,
                    'item_name' => $item->item_name,
                    'quantity' => $item->quantity,
                    'unit' => $item->unit,
                    'unit_value' => $item->unit_value ?? 0,
                    'total_value' => $item->total_value ?? 0,
                    'status' => $item->status,
                    'attempt_count' => $item->attempt_count ?? 0,
                    'photo_proof' => $item->photo_proof,
                    'photo_proof_url' => $item->photo_proof 
                        ? asset('distribution/' . $item->photo_proof) 
                        : null,
                    'signature' => $item->signature,
                    'signature_url' => $item->signature 
                        ? asset('distribution/' . $item->signature) 
                        : null,
                    'distributed_at' => $item->distributed_at?->toDateTimeString(),
                    'distributed_by' => $item->distributor ? trim(($item->distributor->fname ?? '') . ' ' . 
                                                                  ($item->distributor->mname ? $item->distributor->mname[0] . '. ' : '') . 
                                                                  ($item->distributor->lname ?? '') . ' ' . 
                                                                  ($item->distributor->extension_name ?? '')) : null,
                    'last_attempt_at' => $item->last_attempt_at?->toDateTimeString(),
                    'remarks' => $item->remarks,
                ],
                'program' => [
                    'id' => $item->programBeneficiary->subsidyProgram->id,
                    'title' => $item->programBeneficiary->subsidyProgram->title,
                    'barangay' => $item->programBeneficiary->subsidyProgram->barangay,
                ],
                'batches' => $item->itemBatches->map(function($batch) {
                    return [
                        'id' => $batch->id,
                        'batch_number' => $batch->inventoryBatch->batch_number ?? 'N/A',
                        'quantity' => $batch->quantity,
                        'location' => $batch->inventoryBatch->location->name ?? 'Unknown',
                        'expiry_date' => $batch->inventoryBatch->expiry_date,
                        'is_deleted' => $batch->trashed(),
                    ];
                }),
                'timeline' => $timeline,
                'statistics' => [
                    'total_events' => $timeline->count(),
                    'allocation_events' => $allocationEvents,
                    'delivery_attempts' => $deliveryAttempts,
                    'unclaimed_attempts' => $unclaimedAttempts,
                    'returned_to_warehouse' => $returnedToWarehouse,
                    'cancellation_events' => $cancellationEvents,
                    'verified_returns' => $verifiedReturns,
                    'has_successful_delivery' => $item->status === 'distributed',
                    'is_cancelled' => $item->status === 'cancelled',
                    'is_verified_returned' => $verifiedReturns > 0,
                    'is_unclaimed' => $item->status === 'unclaimed',
                ],
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Item not found or you do not have access to this item.'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Error fetching beneficiary distribution trail', [
                'item_id' => $itemId,
                'user_id' => Auth::id(),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch distribution trail: ' . $e->getMessage()
            ], 500);
        }
    }
    // ═══════════════════════════════════════════════════════════
    //  RESOLVE AUTO LOCATION
    // ═══════════════════════════════════════════════════════════
    private function resolveAutoLocation($program, $status, $batchLocation = '')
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
 * FIXED: Record inventory movement WITH PROPER BATCH TRACKING
 * Creates one stock record PER BATCH allocated to the item
 */
private function recordInventoryMovement($item, $program, $status, $remarks = null, $photoUrl = null)  
{
    try {
        // Loop through ALL allocated batches (not just first one)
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

            // Generate batch-specific remarks
            $batchRemarks = match($status) {
                'out_for_delivery' => "Delivery attempt #{$item->attempt_count} - Route: " . ($program->barangay ?? 'Unknown') . " (Batch: {$batch->batch_number})",
                'returned' => $remarks ?? "Unclaimed - Attempt #{$item->attempt_count} failed (Batch: {$batch->batch_number})",
                'allocated' => "Ready for reattempt (Previous attempts: {$item->attempt_count}) (Batch: {$batch->batch_number})",
                'delivered' => "Successfully delivered after {$item->attempt_count} attempt(s) (Batch: {$batch->batch_number})",
                default => ($remarks ?? ucfirst($status) . ' via mobile app') . " (Batch: {$batch->batch_number})"
            };

            $transactionType = match($status) {
                'damaged' => 'damage',
                'returned', 'cancelled' => 'return',
                default => 'distribution',
            };

            $recordStatus = $status === 'damaged' ? 'pending' : 'approved';
            $totalValue = $itemBatch->quantity * ($batch->unit_cost ?? 0);

            // Create stock movement record per batch
            InventoryStock::create([
                'inventory_id' => $item->inventory_id,
                'inventory_batch_id' => $batch->id,
                'program_item_batch_id' => $itemBatch->id,
                'quantity' => 0,
                'movement_type' => 'distribution',
                'transaction_type' => $transactionType,
                'unit_cost' => $batch->unit_cost ?? 0,
                'total_value' => $status === 'damaged' ? $totalValue : 0,
                'movement_status' => $status,
                'current_location' => $currentLocation,
                'remarks' => $batchRemarks,
                'photo_url' => $photoUrl,
                'transaction_date' => now()->toDateString(),
                'occurred_at' => now(),
                'transacted_by' => Auth::id(),
                'recorded_by' => Auth::id(),
                'status' => $recordStatus,
                'reference_number' => strtoupper($status) . '-' . $item->id . '-' . $itemBatch->id . '-' . now()->timestamp,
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

    /**
     * Queue damaged items for warehouse inspection to reuse stock-room verification flow.
     */
    private function queueDamagedItemForWarehouseInspection($item, $program, $damageType, $damageReport, $damagePhotoPath)
    {
        $item->loadMissing('itemBatches.inventoryBatch.location', 'itemBatches.inventoryStocks');

        $pendingReturn = $item->itemBatches->flatMap->inventoryStocks
            ->where('movement_status', 'returning_to_stock_room')
            ->where('status', 'pending')
            ->first();

        if ($pendingReturn) {
            return [
                'already_pending' => true,
                'records_created' => 0,
                'queued_at' => optional($pendingReturn->occurred_at)->toDateTimeString(),
                'reference' => $pendingReturn->reference_number ?? null,
            ];
        }

        $queuedAt = now();
        $recordsCreated = 0;
        $references = [];

        foreach ($item->itemBatches as $itemBatch) {
            $batch = $itemBatch->inventoryBatch;

            if (!$batch) {
                Log::warning('Skipping damaged queue entry due to missing batch', [
                    'program_item_batch_id' => $itemBatch->id,
                    'item_id' => $item->id,
                ]);
                continue;
            }

            $reference = 'DAMAGE-RETURN-' . $item->id . '-' . $itemBatch->id . '-' . $queuedAt->timestamp;

            InventoryStock::create([
                'inventory_id' => $batch->inventory_id,
                'inventory_batch_id' => $batch->id,
                'program_item_batch_id' => $itemBatch->id,
                'quantity' => 0,
                'movement_type' => 'distribution',
                'transaction_type' => 'damage',
                'unit_cost' => $batch->unit_cost ?? 0,
                'total_value' => 0,
                'running_balance' => $batch->current_balance,
                'reference_number' => $reference,
                'source' => "Damage Report - {$program->title}",
                'destination' => 'MAO Inspection Area',
                'transaction_date' => $queuedAt->toDateString(),
                'occurred_at' => $queuedAt,
                'remarks' => sprintf(
                    "Damaged item pending inspection\nType: %s\nBatch: %s | Qty: %s %s\nReporter: %s\n%s",
                    ucfirst($damageType),
                    $batch->batch_number,
                    $itemBatch->quantity,
                    $item->unit,
                    Auth::user()->full_name ?? 'Coordinator',
                    $damageReport
                ),
                'photo_url' => $damagePhotoPath,
                'status' => 'pending',
                'movement_status' => 'returning_to_stock_room',
                'current_location' => 'In Transit to MAO Inspection Area',
                'transacted_by' => Auth::id(),
                'recorded_by' => Auth::id(),
            ]);

            $recordsCreated++;
            $references[] = $reference;
        }

        Log::info('Queued damaged item for stock room verification', [
            'item_id' => $item->id,
            'records_created' => $recordsCreated,
            'queued_at' => $queuedAt->toDateTimeString(),
        ]);

        return [
            'already_pending' => false,
            'records_created' => $recordsCreated,
            'queued_at' => $queuedAt->toDateTimeString(),
            'references' => $references,
        ];
    }

  public function returnToPending(Request $request, $itemId)
{
    return DB::transaction(function () use ($request, $itemId) {
        $item = ProgramBeneficiaryItem::with([
            'programBeneficiary.subsidyProgram',
            'itemBatches.inventoryBatch'
        ])->findOrFail($itemId);

        // ✅ Allow both 'unclaimed' and 'returned' items to be returned to pending
        // This enables reattempting delivery even after items have been returned to warehouse
        if (!in_array($item->status, ['unclaimed', 'returned'])) {
            return response()->json([
                'success' => false, 
                'error' => 'Only unclaimed or returned items can be returned to pending for redelivery'
            ], 400);
        }

        $program = $item->programBeneficiary->subsidyProgram;

        // ✅ Store original status before updating
        $originalStatus = $item->status;

        // ✅ Determine appropriate remarks based on original status
        $defaultRemarks = $originalStatus === 'returned' 
            ? 'Reattempting delivery after warehouse return'
            : 'Returned to pending for re-delivery';

        $item->update([
            'status' => 'pending',
            'remarks' => $request->remarks ?? $defaultRemarks,
            'distributed_at' => null,
            'distributed_by' => null,
        ]);

        // ✅ Record inventory movement with appropriate message
        $movementRemarks = $originalStatus === 'returned'
            ? "Reattempt scheduled after warehouse return: " . ($request->remarks ?? 'Coordinator initiated reattempt')
            : "Reattempt scheduled: " . ($request->remarks ?? 'Coordinator initiated reattempt');
      
        $this->recordInventoryMovement(
            $item, 
            $program, 
            'allocated',  
            $movementRemarks,
            null  
        );


        return response()->json([
            'success' => true,
            'message' => 'Item returned to pending. Ready for redelivery.',
            'item' => $item->fresh()
        ]);
    });
}
/**
 * FIXED: Cancel distribution with TWO-STAGE return flow + Enhanced Validation
 * Stage 1: Mark for return (inventory stays locked)
 * Stage 2: Warehouse verification (inventory restored)
 */
/**
 * OPTIMIZED: Cancel distribution with TWO-STAGE return flow
 * Stage 1: Mark for return (inventory stays locked)
 * Stage 2: Warehouse verification (inventory restored)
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
                'itemBatches.inventoryBatch.location',
                'itemBatches.inventoryStocks' => function($q) {
                    $q->where('movement_status', 'returning_to_stock_room')
                      ->where('status', 'pending');
                }
            ])->findOrFail($itemId);

            $program = $item->programBeneficiary->subsidyProgram;

            // VALIDATION 1: Cannot cancel distributed items
            if ($item->status === 'distributed') {
                return response()->json([
                    'success' => false,
                    'error' => 'Cannot cancel distributed items. Use return process instead.'
                ], 400);
            }

            // VALIDATION 2: Prevent duplicate cancellations
            $hasPendingReturn = $item->itemBatches->flatMap->inventoryStocks
                ->where('movement_status', 'returning_to_stock_room')
                ->where('status', 'pending')
                ->isNotEmpty();

            if ($hasPendingReturn) {
                $pendingSince = $item->itemBatches->flatMap->inventoryStocks
                    ->where('movement_status', 'returning_to_stock_room')
                    ->where('status', 'pending')
                    ->first()
                    ->occurred_at ?? null;
                
                return response()->json([
                    'success' => false,
                    'error' => 'Return already pending. Complete MAO verification first.',
                    'pending_since' => $pendingSince
                ], 400);
            }

            // VALIDATION 3: Validate batch allocations exist
            if ($item->itemBatches()->count() === 0) {
                return response()->json([
                    'success' => false,
                    'error' => 'No batch allocations found.'
                ], 400);
            }

            // Store cancellation photo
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

            // STAGE 1: Initiate return (DO NOT restore inventory yet)
            $initiatedAt = now();
            $stockRecordsCreated = 0;

            foreach ($item->itemBatches as $itemBatch) {
                $batch = $itemBatch->inventoryBatch;
                $inventoryId = $batch->inventory_id;

                // ✅ Update allocation transactions to cancelled status
                // IMPORTANT: Keep these transactions visible in history for audit trail
                // Do NOT delete them - they are part of the transaction history
                // The status 'rejected' is valid and will be displayed in history
                $updatedAllocations = InventoryStock::where('program_item_batch_id', $itemBatch->id)
                    ->where('movement_status', 'allocated')
                    ->where('status', 'pending')
                    ->update([
                        'movement_status' => 'cancelled',  
                        'status' => 'rejected', // Keep as 'rejected' - this is a valid status that should be visible
                        'cancelled_at' => $initiatedAt,
                        'cancellation_reason' => sprintf(
                            "Item cancelled - awaiting return verification\nReason: %s\nCancelled by: %s",
                            $request->reason,
                            Auth::user()->full_name
                        )
                    ]);

                // Create "return initiated" record (inventory NOT restored)
                InventoryStock::create([
                    'inventory_id' => $inventoryId,
                    'inventory_batch_id' => $batch->id,
                    'program_item_batch_id' => $itemBatch->id,
                    'quantity' => 0, // No quantity change yet
                    'movement_type' => 'distribution',
                    'transaction_type' => 'return',
                    'unit_cost' => $batch->unit_cost,
                    'total_value' => 0,
                    'running_balance' => $batch->current_balance, // Balance unchanged
                    'reference_number' => 'RETURN-INIT-' . $itemId . '-' . $batch->id,
                    'source' => "Field Cancellation - {$program->title}",
                    'destination' => $batch->location->name ?? 'MAO Stock Room',
                    'transaction_date' => $initiatedAt->toDateString(),
                    'occurred_at' => $initiatedAt,
                    'remarks' => sprintf(
                        "Return Initiated by %s\nReason: %s\nBatch: %s | Qty: %s %s\nStatus: Awaiting MAO verification",
                        Auth::user()->full_name,
                        $request->reason,
                        $batch->batch_number,
                        $itemBatch->quantity,
                        $item->unit
                    ),
                    'photo_url' => $proofPhotoPath,
                    'status' => 'pending', // Pending warehouse verification
                    'movement_status' => 'returning_to_stock_room', // Key status
                    'current_location' => 'In Transit to MAO Stock Room',
                    'transacted_by' => Auth::id(),
                    'recorded_by' => Auth::id(),
                ]);

                $stockRecordsCreated++;
            }

            // Update item to cancelled state (DO NOT delete batch allocations yet)
            $item->update([
                'status' => 'cancelled',
                'remarks' => sprintf(
                    "Cancelled: %s\nBy: %s at %s\nAction Required: Deliver to MAO for verification",
                    $request->reason,
                    Auth::user()->full_name,
                    $initiatedAt->format('Y-m-d H:i')
                ),
                'photo_proof' => $proofPhotoPath,
                'signature' => null,
                'distributed_at' => null,
                'distributed_by' => null,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Return initiated. Deliver items to MAO for verification.',
                'data' => [
                    'item' => [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'quantity' => $item->quantity,
                        'unit' => $item->unit,
                        'status' => $item->status,
                    ],
                    'cancellation' => [
                        'reason' => $request->reason,
                        'cancelled_by' => Auth::user()->full_name,
                        'cancelled_at' => $initiatedAt->toDateTimeString(),
                        'photo_url' => $proofPhotoPath 
                            ? asset('distribution/' . $proofPhotoPath)
                            : null,
                    ],
                    'batches_pending' => $item->itemBatches()->count(),
                    'inventory_restored' => false,
                    'requires_warehouse_verification' => true,
                    'next_steps' => [
                        'Deliver to MAO stock room',
                        'Wait for warehouse verification',
                        'Inventory restored after verification'
                    ]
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
                'error' => 'Failed to cancel: ' . $e->getMessage()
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
                          ->with([
                              'items',
                              'beneficiary.user'
                          ]);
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
                $beneficiariesToNotify = collect(); // Track unique beneficiaries for email notification
                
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
                        "Coordinator started delivery route for {$program->barangay}"
                    );

                    // Collect beneficiary info for email notification
                    // Load the relationship if not already loaded
                    if (!$item->relationLoaded('programBeneficiary')) {
                        $item->load('programBeneficiary.beneficiary.user');
                    }
                    
                    $programBeneficiary = $item->programBeneficiary;
                    $beneficiary = $programBeneficiary->beneficiary ?? null;
                    $beneficiaryUser = $beneficiary->user ?? null;
                    
                    if ($beneficiaryUser) {
                        $userId = $beneficiaryUser->id;
                        if (!$beneficiariesToNotify->has($userId)) {
                            $beneficiariesToNotify->put($userId, [
                                'user' => $beneficiaryUser,
                                'items' => collect()
                            ]);
                        }
                        $beneficiariesToNotify->get($userId)['items']->push($item);
                    }

                    $updatedCount++;
                }

                // Send email notifications to beneficiaries
                $emailsSent = 0;
                $emailsFailed = 0;
                $coordinatorName = trim("{$user->fname} {$user->mname} {$user->lname}") ?: $user->username;
                
                foreach ($beneficiariesToNotify as $beneficiaryData) {
                    $beneficiaryUser = $beneficiaryData['user'];
                    $beneficiaryItems = $beneficiaryData['items'];
                    
                    // Only send email if beneficiary has an email address
                    if ($beneficiaryUser->email) {
                        try {
                            Mail::to($beneficiaryUser->email)->send(
                                new DeliveryNotificationMail(
                                    $beneficiaryUser,
                                    $program,
                                    $beneficiaryItems->toArray(),
                                    $coordinatorName
                                )
                            );
                            $emailsSent++;
                        } catch (\Exception $emailError) {
                            $emailsFailed++;
                            Log::error('Failed to send delivery notification email', [
                                'beneficiary_id' => $beneficiaryUser->id,
                                'email' => $beneficiaryUser->email,
                                'error' => $emailError->getMessage()
                            ]);
                        }
                    } else {
                        Log::warning('Beneficiary has no email address, skipping notification', [
                            'beneficiary_id' => $beneficiaryUser->id,
                            'username' => $beneficiaryUser->username
                        ]);
                    }
                }

                // Reload program with fresh data
                $program->load([
                    'beneficiaries.beneficiary.user',
                    'beneficiaries.items'
                ]);

                $message = "Delivery started! {$updatedCount} item(s) are now out for delivery.";
                if ($emailsSent > 0) {
                    $message .= " Email notifications sent to {$emailsSent} beneficiary(ies).";
                }
                if ($emailsFailed > 0) {
                    $message .= " Failed to send {$emailsFailed} email notification(s).";
                }

                return response()->json([
                    'success' => true,
                    'message' => $message,
                    'data' => [
                        'program_id' => $program->id,
                        'program_title' => $program->title,
                        'barangay' => $program->barangay,
                        'items_count' => $updatedCount,
                        'delivery_started_at' => now()->toDateTimeString(),
                        'emails_sent' => $emailsSent,
                        'emails_failed' => $emailsFailed,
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
            
            // Authorization check
            if ($user->role !== 'coordinator') {
                return response()->json([
                    'success' => false,
                    'error' => 'Access denied. Coordinator role required.'
                ], 403);
            }

            // Load item with necessary relationships
            $item = ProgramBeneficiaryItem::with([
                'programBeneficiary.subsidyProgram',
                'programBeneficiary.beneficiary.user',
                'itemBatches.inventoryBatch.location'
            ])->findOrFail($itemId);

            $program = $item->programBeneficiary->subsidyProgram;

            // Validate program approval status
            if ($program->approval_status !== 'approved') {
                return response()->json([
                    'success' => false,
                    'error' => 'Program is not yet approved'
                ], 400);
            }

            // Allow starting delivery for unclaimed/pending items even if program is completed
            // This allows handling unclaimed items from completed programs
            $allowedItemStatuses = ['pending', 'unclaimed'];
            if (!in_array($item->status, $allowedItemStatuses) && $program->status === 'completed') {
                return response()->json([
                    'success' => false,
                    'error' => 'Cannot start delivery. Program is completed and item is not in a distributable state.'
                ], 400);
            }

            // For non-completed programs, still require ongoing status
            if ($program->status !== 'ongoing' && $program->status !== 'completed') {
                return response()->json([
                    'success' => false,
                    'error' => 'Program is not active'
                ], 400);
            }

            // Verify coordinator has access to this beneficiary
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

            // Status validation - only pending items can be marked as out for delivery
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

            // Validate batch allocations exist
            if ($item->itemBatches()->count() === 0) {
                return response()->json([
                    'success' => false,
                    'error' => 'No batch allocations found for this item. Cannot start delivery.'
                ], 400);
            }

            // Update item status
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
                sprintf(
                    "Coordinator started delivery - Attempt #%d for %s",
                    $item->attempt_count,
                    $program->barangay ?? 'Unknown Barangay'
                )
            );

            // Reload item with fresh data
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
     * GET DELIVERY STATUS - Check if coordinator can start delivery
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


/**
 * Mark item as damaged during delivery with proper inventory tracking
 * This handles items damaged in transit with photo proof and batch tracking
 */public function markItemAsDamaged(Request $request, $itemId)
{
    $request->validate([
        'reason' => 'required|string|max:500',
        'damage_photo' => 'required|string', // Base64 image
        'damage_type' => 'required|in:transit,handling,weather,accident,defective',
        'additional_notes' => 'nullable|string|max:1000',
    ]);

    return DB::transaction(function () use ($request, $itemId) {
        try {
            $user = Auth::user();
            
            // Authorization check                     
            if ($user->role !== 'coordinator') {
                return response()->json([
                    'success' => false,
                    'error' => 'Access denied. Coordinator role required.'
                ], 403);
            }

            // Load item with relationships
            $item = ProgramBeneficiaryItem::with([
                'programBeneficiary.subsidyProgram',
                'programBeneficiary.beneficiary.user',
                'itemBatches.inventoryBatch.location'
            ])->findOrFail($itemId);

            $program = $item->programBeneficiary->subsidyProgram;

            // Validate: Only out_for_delivery items can be marked as damaged
            if ($item->status !== 'out_for_delivery') {
                $statusMessages = [
                    'pending' => 'Item is not yet out for delivery',
                    'distributed' => 'Item has already been delivered successfully',
                    'unclaimed' => 'Item is marked as unclaimed. Cannot mark as damaged',
                    'cancelled' => 'Item has been cancelled',
                    'damaged' => 'Item is already marked as damaged',
                ];

                $message = $statusMessages[$item->status] ?? 
                    "Cannot mark as damaged. Current status: {$item->status}";

                return response()->json([
                    'success' => false,
                    'error' => $message
                ], 400);
            }

            // Validate batch allocations exist
            if ($item->itemBatches()->count() === 0) {
                return response()->json([
                    'success' => false,
                    'error' => 'No batch allocations found.'
                ], 400);
            }

            // Store damage photo
            $damagePhotoPath = null;
            try {
                $damagePhotoPath = $this->storeBase64Image(
                    $request->damage_photo,
                    'damaged',
                    "damage_{$itemId}_" . time()
                );
            } catch (\Exception $e) {
                Log::error('Failed to store damage photo', [
                    'item_id' => $itemId,
                    'error' => $e->getMessage()
                ]);
                return response()->json([
                    'success' => false,
                    'error' => 'Failed to store damage photo: ' . $e->getMessage()
                ], 500);
            }

            // Build comprehensive damage report
            $damageReport = sprintf(
                "DAMAGE REPORT\nType: %s\nReason: %s\nReported by: %s at %s\nAttempt #: %d%s",
                ucfirst($request->damage_type),
                $request->reason,
                $user->full_name,
                now()->format('Y-m-d H:i:s'),
                $item->attempt_count,
                $request->additional_notes ? "\nAdditional Notes: {$request->additional_notes}" : ''
            );

            // Update item status
            $item->update([
                'status' => 'damaged',
                'remarks' => $damageReport,
                'photo_proof' => $damagePhotoPath,
                'last_attempt_at' => now(),
                'distributed_at' => null,
                'distributed_by' => null,
            ]);

            // Queue damaged item for warehouse inspection so MAO can verify stock
            // NOTE: This creates the inventory stock record with movement_status = 'returning_to_stock_room'
            // We don't need to call recordInventoryMovement() separately as it would create a duplicate
            // record with movement_status = 'damaged'
            $inspectionQueue = $this->queueDamagedItemForWarehouseInspection(
                $item,
                $program,
                $request->damage_type,
                $damageReport,
                $damagePhotoPath
            );

            Log::warning('Item marked as damaged during delivery', [
                'item_id' => $itemId,
                'item_name' => $item->item_name,
                'damage_type' => $request->damage_type,
                'reason' => $request->reason,
                'coordinator' => $user->full_name,
                'coordinator_id' => $user->id,
                'program_id' => $program->id,
                'batches_affected' => $item->itemBatches->count(),
                'total_value_affected' => $item->itemBatches->sum(function($ib) {
                    return $ib->quantity * ($ib->inventoryBatch->unit_cost ?? 0);
                }),
                'beneficiary' => $item->programBeneficiary->beneficiary->user->full_name ?? 'Unknown',
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Item marked as damaged. Return to MAO office for inspection.',
                'data' => [
                    'item' => [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'quantity' => $item->quantity,
                        'unit' => $item->unit,
                        'status' => 'damaged',
                        'attempt_number' => $item->attempt_count,
                    ],
                    'damage_report' => [
                        'damage_type' => ucfirst($request->damage_type),
                        'reason' => $request->reason,
                        'additional_notes' => $request->additional_notes,
                        'reported_by' => $user->full_name,
                        'reported_at' => now()->toDateTimeString(),
                        'photo_url' => asset('distribution/' . $damagePhotoPath),
                    ],
                    'beneficiary' => [
                        'name' => $item->programBeneficiary->beneficiary->user->full_name ?? 'Unknown',
                        'rsbsa_number' => $item->programBeneficiary->beneficiary->rsbsa_number,
                        'barangay' => $item->programBeneficiary->beneficiary->barangay,
                    ],
                    'batches_affected' => $item->itemBatches->map(function($batch) {
                        return [
                            'batch_number' => $batch->inventoryBatch->batch_number,
                            'quantity' => $batch->quantity,
                            'location' => $batch->inventoryBatch->location->name ?? 'Unknown',
                        ];
                    }),
                    'next_steps' => [
                        '1. Return damaged items to MAO office immediately',
                        '2. Hand over to warehouse staff for inspection',
                        '3. MAO will assess damage and determine: Repair / Replace / Write-off',
                        '4. Inventory will be adjusted after inspection',
                    ],
                    'requires_warehouse_inspection' => true,
                    'stock_room_queue' => $inspectionQueue,
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error marking item as damaged', [
                'item_id' => $itemId,
                'coordinator_id' => Auth::id(),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to mark item as damaged: ' . $e->getMessage()
            ], 500);
        }
    });
}


}