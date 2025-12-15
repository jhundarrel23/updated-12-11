<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\InventoryStock;
use App\Models\Inventory;
use App\Models\InventoryBatch;
use App\Models\SubsidyProgram;
use App\Models\ProgramBeneficiaryItem;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Carbon\Carbon;

class InventoryStockController extends Controller
{
    /**
     * Cache duration in seconds (5 minutes)
     */
    private const CACHE_TTL = 300;
    
    /**
     * Maximum records to load at once
     */
    private const MAX_RECORDS = 10000;

    /**
     * Convert datetime to Philippine timezone
     */
    private function toPhilippineTime($datetime)
    {
        if (!$datetime) return null;
        
        return Carbon::parse($datetime)
            ->timezone('Asia/Manila')
            ->format('Y-m-d H:i:s');
    }

    /**
     * Format transaction_date with time from occurred_at or created_at
     */
    private function formatTransactionDateWithTime($stock)
    {
        if (!$stock->transaction_date) return null;
        
        // Get time from occurred_at or created_at
        $timeSource = $stock->occurred_at ?? $stock->created_at;
        
        if ($timeSource) {
            // Parse transaction_date and convert to Philippine timezone
            $date = Carbon::parse($stock->transaction_date)
                ->timezone('Asia/Manila')
                ->startOfDay();
            
            // Parse timeSource, convert to Philippine timezone, and extract time components
            $time = Carbon::parse($timeSource)->timezone('Asia/Manila');
            
            // Combine transaction_date (date) with time from occurred_at/created_at
            $combined = $date->setTime(
                $time->hour,
                $time->minute,
                $time->second
            );
            
            return $combined->format('Y-m-d H:i:s');
        }
        
        // Fallback: just format the date with default time (00:00:00) in Philippine timezone
        return Carbon::parse($stock->transaction_date)
            ->timezone('Asia/Manila')
            ->format('Y-m-d H:i:s');
    }

    /**
     * Helper to get full name
     */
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

    /**
     * Display a listing of inventory stocks (REST standard)
     */
    public function index(Request $request)
    {
        return $this->history($request);
    }

    /**
     * Enhanced transaction history with distribution tracking
     */
    public function history(Request $request)
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin', 'coordinator'])) {
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Insufficient permissions.'
            ], 403);
        }

        try {
            // Validate inputs
            $validated = $request->validate([
                'inventory_id' => 'nullable|integer|exists:inventories,id',
                'batch_id' => 'nullable|integer|exists:inventory_batches,id',
                'program_id' => 'nullable|integer|exists:subsidy_programs,id',
                'per_page' => 'nullable|integer|min:1|max:100',
                'page' => 'nullable|integer|min:1',
            ]);

            // Build base query with optimized eager loading
            $query = InventoryStock::query()
                ->select([
                    'inventory_stocks.*'
                ])
                ->with($this->getEagerLoadRelations());

            // Role-based filtering
            if ($user->role === 'coordinator') {
                $query->where('transacted_by', $user->id);
            }

            // Apply filters at database level
            $this->applyFilters($query, $request, $user);

            // Filter out pure zero-quantity records, but KEEP audit records for returns/damage
            // CRITICAL: Include damage records even with quantity=0 for complete audit trail
            $query->where(function ($q) {
                $q->whereRaw('ABS(quantity) >= 0.01')
                  ->orWhereIn('transaction_type', ['return', 'damage'])
                  // Explicitly include stock_room_verified damage records (audit-only, quantity=0)
                  ->orWhere(function($subQ) {
                      $subQ->where('transaction_type', 'damage')
                           ->where('movement_status', 'stock_room_verified');
                  });
            });
            
            // Exclude obsolete 'damaged' movement_status records (these were created before the fix)
            // These are replaced by 'returning_to_stock_room' and 'stock_room_verified' records
            $query->where('movement_status', '!=', 'damaged');
            
            // ✅ IMPORTANT: Include cancelled/rejected transactions by default for audit trail
            // Only exclude them if explicitly requested via include_cancelled=false
            if (!$request->filled('include_cancelled') || $request->include_cancelled !== 'false') {
                // Include all transactions including cancelled ones for complete history
            }

            // Count total before pagination
            $total = $query->count();

            // Apply pagination at DB level
            $perPage = min($request->get('per_page', 20), 100);
            $page = $request->get('page', 1);
            
            $stocks = $query
                ->orderByDesc('transaction_date')
                ->orderByDesc('id')
                ->skip(($page - 1) * $perPage)
                ->take($perPage)
                ->get();

            // Group distributions AFTER fetching paginated results
            try {
                $batchId = $request->filled('batch_id') ? $request->batch_id : null;
                $groupedStocks = $this->groupDistributions($stocks, $batchId);
            } catch (\Exception $e) {
                Log::error('Error grouping distributions', [
                    'error' => $e->getMessage(),
                    'line' => $e->getLine(),
                    'file' => $e->getFile(),
                    'trace' => $e->getTraceAsString()
                ]);
                // Fallback to ungrouped stocks if grouping fails
                $groupedStocks = $stocks;
            }

            // Calculate running balances per inventory
            try {
                $groupedStocks = $this->calculateRunningBalances($groupedStocks);
            } catch (\Exception $e) {
                Log::error('Error calculating running balances', [
                    'error' => $e->getMessage(),
                    'line' => $e->getLine(),
                    'file' => $e->getFile()
                ]);
                // Continue with stocks without running balances
            }

            // Transform data
            $transformedData = $groupedStocks->map(function ($stock) use ($user) {
                try {
                    return $this->transformStockRecord($stock, $user);
                } catch (\Exception $e) {
                    Log::error('Error transforming stock record', [
                        'stock_id' => $stock->id ?? null,
                        'error' => $e->getMessage(),
                        'line' => $e->getLine(),
                        'file' => $e->getFile()
                    ]);
                    // Return minimal data to prevent complete failure
                    return [
                        'id' => $stock->id ?? null,
                        'error' => 'Failed to load record details'
                    ];
                }
            })->filter(); // Remove any null entries

            // Get statistics (cached)
            $stats = $this->getCachedStatistics($request, $user);

            return response()->json([
                'success' => true,
                'data' => $transformedData,
                'pagination' => [
                    'current_page' => (int) $page,
                    'last_page' => (int) ceil($total / $perPage),
                    'per_page' => (int) $perPage,
                    'total' => $total,
                    'from' => ($page - 1) * $perPage + 1,
                    'to' => min($page * $perPage, $total),
                ],
                'statistics' => $stats,
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error fetching inventory history', [
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
                'file' => $e->getFile()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch history. Please try again.'
            ], 500);
        }
    }

    /**
     * Get optimized eager loading relations
     */
    private function getEagerLoadRelations()
    {
        return [
            'inventory:id,item_name,item_code,unit_of_measure,category',
            'batch:id,batch_number,source,inventory_location_id,current_balance,expiry_date',
            'batch.location:id,name,location_type',
            'transactor:id,fname,lname,mname,extension_name,role',
            'approver:id,fname,lname,mname,extension_name',
            'recorder:id,fname,lname,mname,extension_name',
            'attachments:id,inventory_stock_id,file_name,file_path,file_type',
            'programItemBatch' => function($q) {
                $q->withTrashed()->select('id', 'program_beneficiary_item_id', 'inventory_batch_id', 'quantity');
            },
            'programItemBatch.inventoryBatch' => function($q) {
                $q->select('id', 'batch_number', 'inventory_location_id', 'current_balance');
            },
            'programItemBatch.inventoryBatch.location' => function($q) {
                $q->select('id', 'name');
            },
            'programItemBatch.programBeneficiaryItem' => function($q) {
                $q->select('id', 'program_beneficiary_id', 'status');
            },
            'programItemBatch.programBeneficiaryItem.programBeneficiary' => function($q) {
                $q->select('id', 'subsidy_program_id', 'beneficiary_id');
            },
            'programItemBatch.programBeneficiaryItem.programBeneficiary.beneficiary' => function($q) {
                $q->select('id', 'user_id', 'rsbsa_number', 'barangay', 'municipality');
            },
            'programItemBatch.programBeneficiaryItem.programBeneficiary.beneficiary.user' => function($q) {
                $q->select('id', 'fname', 'lname', 'mname', 'extension_name');
            },
            'programItemBatch.programBeneficiaryItem.programBeneficiary.subsidyProgram' => function($q) {
                $q->select('id', 'title', 'barangay', 'status');
            },
            'programItemBatch.programBeneficiaryItem.distributor' => function($q) {
                $q->select('id', 'fname', 'lname', 'mname', 'extension_name');
            },
        ];
    }

    /**
     * Group distribution records by reference_number
     * @param \Illuminate\Support\Collection $stocks
     * @param int|null $batchId Optional batch ID to filter distributions
     */
    private function groupDistributions($stocks, $batchId = null)
    {
        $grouped = collect();
        $distributionGroups = [];
        $processedRefNumbers = [];
        
        foreach ($stocks as $stock) {
            // Non-distribution records: keep as is
            if ($stock->movement_type !== 'distribution') {
                $grouped->push($stock);
                continue;
            }

            // CRITICAL: Handle damage audit records separately
            // Damage records have movement_type='distribution', transaction_type='damage', quantity=0
            if ($stock->transaction_type === 'damage' && $stock->movement_status === 'stock_room_verified') {
                // Damage records are audit-only, don't group them - add directly
                $grouped->push($stock);
                continue;
            }

            // Distribution: Process allocation records (negative quantity)
            // Include both 'allocated' and 'cancelled' to show all beneficiaries including cancelled ones
            if (in_array($stock->movement_status, ['allocated', 'cancelled']) && $stock->quantity < 0) {
                $refNumber = $stock->reference_number;
                
                if (!isset($processedRefNumbers[$refNumber])) {
                    $processedRefNumbers[$refNumber] = true;
                    
                    // Build query for all stocks with this reference number
                    // IMPORTANT: Include both 'allocated' and 'cancelled' to preserve complete beneficiary list
                    $allStocksQuery = InventoryStock::where('reference_number', $refNumber)
                        ->where('movement_type', 'distribution')
                        ->whereIn('movement_status', ['allocated', 'cancelled'])
                        ->where('quantity', '<', 0);
                    
                    // If batch_id is provided, only include stocks from that batch
                    if ($batchId !== null) {
                        $allStocksQuery->where('inventory_batch_id', $batchId);
                    }
                    
                    $allStocksWithRef = $allStocksQuery
                        ->with($this->getEagerLoadRelations())
                        ->orderBy('occurred_at', 'asc')
                        ->orderBy('transaction_date', 'asc')
                        ->orderBy('id', 'asc')
                        ->get();
                    
                    $firstStock = $allStocksWithRef->first();
                    if ($firstStock) {
                        $distributionGroups[$refNumber] = [
                            'representative_stock' => $firstStock,
                            'total_quantity' => 0,
                            'program_id' => null,
                            'beneficiary_ids' => [],
                            'beneficiaries' => [],
                            'stock_count' => 0,
                            'last_stock' => null,
                            'all_stocks' => $allStocksWithRef,
                            'batch_numbers' => [],
                            'batch_details' => [],
                        ];
                        
                        foreach ($allStocksWithRef as $refStock) {
                            // If batch_id filter is applied, only count quantities from that batch
                            if ($batchId !== null) {
                                $stockBatchId = $refStock->inventory_batch_id ?? 
                                    ($refStock->programItemBatch->inventory_batch_id ?? null);
                                if ($stockBatchId != $batchId) {
                                    continue; // Skip stocks from other batches
                                }
                            }
                            
                            $allocatedQty = abs((float) $refStock->quantity);
                            $distributionGroups[$refNumber]['total_quantity'] += $allocatedQty;
                            $distributionGroups[$refNumber]['stock_count']++;
                            $distributionGroups[$refNumber]['last_stock'] = $refStock;
                            
                            try {
                                $programItemBatch = $refStock->programItemBatch ?? null;
                                if ($programItemBatch) {
                                    // Collect batch information
                                    if ($programItemBatch->inventoryBatch) {
                                        $batchNum = $programItemBatch->inventoryBatch->batch_number;
                                        if (!in_array($batchNum, $distributionGroups[$refNumber]['batch_numbers'])) {
                                            $distributionGroups[$refNumber]['batch_numbers'][] = $batchNum;
                                            $distributionGroups[$refNumber]['batch_details'][] = [
                                                'batch_number' => $batchNum,
                                                'location' => $programItemBatch->inventoryBatch->location->name ?? 'Unknown',
                                                'quantity' => (float) ($programItemBatch->quantity ?? 0),
                                            ];
                                        }
                                    }
                                    
                                    $programBeneficiaryItem = $programItemBatch->programBeneficiaryItem ?? null;
                                    if ($programBeneficiaryItem) {
                                        $programBeneficiary = $programBeneficiaryItem->programBeneficiary ?? null;
                                        if ($programBeneficiary) {
                                            $subsidyProgramId = optional($programBeneficiary->subsidyProgram)->id;
                                            if ($subsidyProgramId && !$distributionGroups[$refNumber]['program_id']) {
                                                $distributionGroups[$refNumber]['program_id'] = $subsidyProgramId;
                                            }
                                            
                                            $beneficiaryId = $programBeneficiary->beneficiary_id ?? null;
                                            if ($beneficiaryId) {
                                                if (!in_array($beneficiaryId, $distributionGroups[$refNumber]['beneficiary_ids'])) {
                                                    $distributionGroups[$refNumber]['beneficiary_ids'][] = $beneficiaryId;
                                                }
                                                
                                                $beneficiary = $programBeneficiary->beneficiary ?? null;
                                                if ($beneficiary) {
                                                    $allocatedQuantity = abs((float) $refStock->quantity);
                                                    
                                                    $existingIndex = null;
                                                    foreach ($distributionGroups[$refNumber]['beneficiaries'] as $idx => $ben) {
                                                        if ($ben['id'] == $beneficiary->id) {
                                                            $existingIndex = $idx;
                                                            break;
                                                        }
                                                    }
                                                    
                                                    if ($existingIndex !== null) {
                                                        $distributionGroups[$refNumber]['beneficiaries'][$existingIndex]['quantity'] += $allocatedQuantity;
                                                    } else {
                                                        $distributionGroups[$refNumber]['beneficiaries'][] = [
                                                            'id' => $beneficiary->id,
                                                            'name' => $beneficiary->user ? $this->getFullName($beneficiary->user) : 'Unknown',
                                                            'rsbsa_number' => $beneficiary->rsbsa_number ?? 'N/A',
                                                            'barangay' => $beneficiary->barangay ?? null,
                                                            'contact_number' => $beneficiary->contact_number ?? null,
                                                            'status' => $programBeneficiaryItem->status ?? 'pending',
                                                            'quantity' => $allocatedQuantity,
                                                        ];
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                                
                                // Also check direct batch relationship
                                if ($refStock->batch && $refStock->batch->batch_number) {
                                    $batchNum = $refStock->batch->batch_number;
                                    if (!in_array($batchNum, $distributionGroups[$refNumber]['batch_numbers'])) {
                                        $distributionGroups[$refNumber]['batch_numbers'][] = $batchNum;
                                        $distributionGroups[$refNumber]['batch_details'][] = [
                                            'batch_number' => $batchNum,
                                            'location' => $refStock->batch->location->name ?? 'Unknown',
                                            'quantity' => abs((float) $refStock->quantity),
                                        ];
                                    }
                                }
                            } catch (\Exception $e) {
                                Log::warning('Error collecting beneficiary info', [
                                    'stock_id' => $refStock->id ?? null,
                                    'error' => $e->getMessage()
                                ]);
                            }
                        }
                    }
                }
                
                continue;
            }
        }
        
        // Process grouped distributions
        $programIds = [];
        foreach ($distributionGroups as $group) {
            if (!empty($group['program_id'])) {
                $programIds[] = $group['program_id'];
            }
        }
        $programIds = array_unique(array_filter($programIds));
        $programs = [];
        
        if (!empty($programIds)) {
            $programs = SubsidyProgram::whereIn('id', $programIds)
                ->select('id', 'status', 'barangay', 'title')
                ->get()
                ->keyBy('id');
        }
        
        foreach ($distributionGroups as $refNumber => $group) {
            // If batch_id filter is applied, only include distributions that have stocks from that batch
            if ($batchId !== null) {
                $hasBatchStock = false;
                foreach ($group['all_stocks'] as $refStock) {
                    if ($refStock->inventory_batch_id == $batchId) {
                        $hasBatchStock = true;
                        break;
                    }
                }
                // Also check programItemBatch relationship
                if (!$hasBatchStock) {
                    foreach ($group['all_stocks'] as $refStock) {
                        if ($refStock->programItemBatch && 
                            $refStock->programItemBatch->inventory_batch_id == $batchId) {
                            $hasBatchStock = true;
                            break;
                        }
                    }
                }
                if (!$hasBatchStock) {
                    continue; // Skip this distribution if it doesn't include the requested batch
                }
            }
            
            $stock = $group['representative_stock'];
            $programId = $group['program_id'] ?? null;
            
            $program = ($programId && isset($programs[$programId])) ? $programs[$programId] : null;
            $currentProgramStatus = $program ? (string)($program->status ?? 'pending') : 'pending';
            $currentProgramBarangay = $program ? ($program->barangay ?? null) : null;
            $currentProgramTitle = $program ? ($program->title ?? null) : null;
            
            $beneficiaryIds = $group['beneficiary_ids'] ?? [];
            $beneficiaryStatuses = $this->getBeneficiaryStatuses($programId, $beneficiaryIds);
            
            $beneficiaryDetails = $group['beneficiaries'] ?? [];
            
            $distributionStatus = $this->calculateDistributionStatus(
                $currentProgramStatus,
                $beneficiaryStatuses
            );
            
            $lastStock = $group['last_stock'];
            $balanceAfter = $lastStock?->running_balance;
            $balanceBefore = ($balanceAfter !== null)
                ? $balanceAfter + $group['total_quantity']
                : null;

            $stock->running_balance = $balanceAfter ?? $stock->running_balance;

            $stock->distribution_summary = [
                'reference_number' => $refNumber,
                'program_id' => $programId,
                'program_title' => $currentProgramTitle,
                'program_barangay' => $currentProgramBarangay,
                'program_status' => $currentProgramStatus,
                'total_beneficiaries' => $beneficiaryStatuses['total'],
                'total_quantity' => $group['total_quantity'],
                'stock_records_count' => $group['stock_count'] ?? 1,
                'beneficiary_statuses' => $beneficiaryStatuses,
                'beneficiaries' => $beneficiaryDetails,
                'distribution_status' => $distributionStatus,
                'progress_percentage' => $beneficiaryStatuses['total'] > 0 
                    ? round(($beneficiaryStatuses['distributed'] / $beneficiaryStatuses['total']) * 100, 1)
                    : 0,
                'balance_before' => $balanceBefore,
                'balance_after' => $balanceAfter,
                'batches' => $group['batch_details'] ?? [],
                'batch_numbers' => $group['batch_numbers'] ?? [],
            ];
            
            $stock->dynamic_status = $distributionStatus;
            $grouped->push($stock);
        }
        
        return $grouped;
    }

    /**
     * Get beneficiary statuses in batch
     */
    private function getBeneficiaryStatuses($programId, $beneficiaryIds)
    {
        $statuses = [
            'distributed' => 0,
            'out_for_delivery' => 0,
            'unclaimed' => 0,
            'pending' => 0,
            'cancelled' => 0,
            'total' => count($beneficiaryIds)
        ];
        
        if (!$programId || empty($beneficiaryIds)) {
            return $statuses;
        }
        
        $statusCounts = ProgramBeneficiaryItem::whereHas('programBeneficiary', function($q) use ($programId, $beneficiaryIds) {
                $q->where('subsidy_program_id', $programId)
                  ->whereIn('beneficiary_id', $beneficiaryIds);
            })
            ->select('status', DB::raw('COUNT(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status')
            ->toArray();
        
        foreach ($statusCounts as $status => $count) {
            if (isset($statuses[$status])) {
                $statuses[$status] = $count;
            }
        }
        
        return $statuses;
    }

    /**
     * Calculate running balances per inventory
     */
    private function calculateRunningBalances($stocks)
    {
        return $stocks->map(function($stock) {
            if (isset($stock->distribution_summary)) {
                $summary = &$stock->distribution_summary;
                $totalQty = abs((float) ($summary['total_quantity'] ?? 0));
                $after = $stock->running_balance;

                if ($after !== null) {
                    $summary['balance_after'] = $after;
                    $summary['balance_before'] = $after + $totalQty;
                }
            }

            return $stock;
        });
    }

    /**
     * Apply comprehensive filters at database level
     */
    private function applyFilters($query, Request $request, $user)
    {
        // Inventory filter
        if ($request->filled('inventory_id')) {
            $query->where('inventory_id', $request->inventory_id);
        }

        // Batch filter
        if ($request->filled('batch_id')) {
            $query->where('inventory_batch_id', $request->batch_id);
        }

        // Movement type filter
        if ($request->filled('movement_type')) {
            $types = is_array($request->movement_type) 
                ? $request->movement_type 
                : explode(',', $request->movement_type);
            $query->whereIn('movement_type', $types);
        }

        // Transaction type filter
        if ($request->filled('transaction_type')) {
            $types = is_array($request->transaction_type)
                ? $request->transaction_type
                : explode(',', $request->transaction_type);
            $query->whereIn('transaction_type', $types);
        }

        // Status filter
        if ($request->filled('status')) {
            $statuses = is_array($request->status)
                ? $request->status
                : explode(',', $request->status);
            $query->whereIn('status', $statuses);
        }

        // Movement status filter
        if ($request->filled('movement_status')) {
            $statuses = is_array($request->movement_status)
                ? $request->movement_status
                : explode(',', $request->movement_status);
            $query->whereIn('movement_status', $statuses);
        }

        // Date range filters
        if ($request->filled('start_date')) {
            $query->where('transaction_date', '>=', $request->start_date);
        }

        if ($request->filled('end_date')) {
            $query->where('transaction_date', '<=', $request->end_date);
        }

        if ($request->filled('occurred_start')) {
            $query->where('occurred_at', '>=', $request->occurred_start);
        }

        if ($request->filled('occurred_end')) {
            $query->where('occurred_at', '<=', $request->occurred_end);
        }

        // Coordinator filter (admin only)
        if ($user->role === 'admin' && $request->filled('transacted_by')) {
            $query->where('transacted_by', $request->transacted_by);
        }

        // Program filter
        if ($request->filled('program_id')) {
            $query->whereHas('programItemBatch.programBeneficiaryItem.programBeneficiary.subsidyProgram', 
                function($q) use ($request) {
                    $q->where('id', $request->program_id);
                }
            );
        }

        // Beneficiary filter
        if ($request->filled('beneficiary_id')) {
            $query->whereHas('programItemBatch.programBeneficiaryItem.programBeneficiary', 
                function($q) use ($request) {
                    $q->where('beneficiary_id', $request->beneficiary_id);
                }
            );
        }

        // Location filter
        if ($request->filled('location_id')) {
            $query->whereHas('batch', function($q) use ($request) {
                $q->where('inventory_location_id', $request->location_id);
            });
        }

        // Current location search
        if ($request->filled('current_location')) {
            $query->where('current_location', 'like', '%' . str_replace(['%', '_'], ['\%', '\_'], $request->current_location) . '%');
        }

        // Verification status
        if ($request->filled('is_verified')) {
            $query->where('is_verified', $request->is_verified === 'true' || $request->is_verified === '1');
        }

        // Search filter (optimized)
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $searchTerm = '%' . str_replace(['%', '_'], ['\%', '\_'], $search) . '%';
                $q->where('reference_number', 'like', $searchTerm)
                  ->orWhere('remarks', 'like', $searchTerm)
                  ->orWhere('source', 'like', $searchTerm)
                  ->orWhere('destination', 'like', $searchTerm)
                  ->orWhereHas('inventory', function($iq) use ($searchTerm) {
                      $iq->where('item_name', 'like', $searchTerm)
                         ->orWhere('item_code', 'like', $searchTerm);
                  })
                  ->orWhereHas('batch', function($bq) use ($searchTerm) {
                      $bq->where('batch_number', 'like', $searchTerm);
                  });
            });
        }

        // Cancelled/Returned filter
        if ($request->filled('include_cancelled')) {
            if ($request->include_cancelled === 'only') {
                $query->where('movement_status', 'cancelled');
            } elseif ($request->include_cancelled === 'false' || $request->include_cancelled === '0') {
                $query->where('movement_status', '!=', 'cancelled');
            }
        }

        // Pending verification
        if ($request->filled('pending_verification') && 
            ($request->pending_verification === 'true' || $request->pending_verification === '1')) {
            $query->where('movement_status', 'returning_to_stock_room')
                  ->where('status', 'pending');
        }
    }

    /**
     * Transform stock record
     */
    private function transformStockRecord($stock, $user)
    {
        $baseData = [
            'id' => $stock->id,
            
            'inventory' => [
                'id' => $stock->inventory->id ?? null,
                'name' => $stock->inventory->item_name ?? 'Unknown',
                'code' => $stock->inventory->item_code ?? null,
                'unit' => $stock->inventory->unit_of_measure ?? 'unit',
                'category' => $stock->inventory->category ?? null,
            ],
            
            'batch' => $stock->batch ? [
                'id' => $stock->batch->id,
                'number' => $stock->batch->batch_number,
                'source' => $stock->batch->source,
                'current_balance' => (float) $stock->batch->current_balance,
                'expiry_date' => $stock->batch->expiry_date,
                'location' => [
                    'id' => $stock->batch->location->id ?? null,
                    'name' => $stock->batch->location->name ?? 'Unknown',
                    'type' => $stock->batch->location->location_type ?? null,
                ],
            ] : null,
            
            'quantity' => isset($stock->distribution_summary) 
                ? $stock->distribution_summary['total_quantity']
                : abs((float) $stock->quantity),
                
            'movement_type' => $stock->movement_type,
            'transaction_type' => $stock->transaction_type,
            'unit_cost' => (float) ($stock->unit_cost ?? 0),
            
            'total_value' => isset($stock->distribution_summary)
                ? ($stock->unit_cost ?? 0) * $stock->distribution_summary['total_quantity']
                : (float) ($stock->total_value ?? 0),
                
            'running_balance' => (function() use ($stock) {
                if (!isset($stock->running_balance) || $stock->running_balance === '' || $stock->running_balance === null) {
                    return null;
                }
                
                // Handle string values that might contain multiple numbers (e.g., "51 0" -> extract "51")
                if (is_string($stock->running_balance)) {
                    $parts = explode(' ', trim($stock->running_balance));
                    foreach ($parts as $part) {
                        $cleaned = preg_replace('/[^\d.-]/', '', $part);
                        $num = floatval($cleaned);
                        if ($num > 0 && is_finite($num)) {
                            return $num;
                        }
                    }
                    // If no valid number found, try direct conversion
                    $num = floatval($stock->running_balance);
                    return ($num > 0 && is_finite($num)) ? $num : null;
                }
                
                // For numeric values, ensure it's a valid float
                $num = floatval($stock->running_balance);
                return ($num > 0 && is_finite($num)) ? $num : null;
            })(),
            
            'reference_number' => $stock->reference_number,
            'source' => $stock->source,
            'destination' => $stock->destination,
            'current_location' => $stock->current_location,
            
            'status' => isset($stock->dynamic_status) 
                ? $stock->dynamic_status 
                : $stock->status,
            'movement_status' => $stock->movement_status,
            'is_verified' => (bool) $stock->is_verified,
            
            'status_flags' => [
                'is_stock_in' => $stock->movement_type === 'stock_in',
                'is_stock_out' => $stock->movement_type === 'stock_out',
                'is_distribution' => $stock->movement_type === 'distribution',
                'is_return' => $stock->transaction_type === 'return',
                'is_grouped_distribution' => isset($stock->distribution_summary),
                'is_allocated' => $stock->movement_status === 'allocated',
                'is_out_for_delivery' => $stock->movement_status === 'out_for_delivery',
                'is_delivered' => $stock->movement_status === 'delivered',
                'is_unclaimed' => $stock->movement_status === 'unclaimed',
                'is_returned' => $stock->movement_status === 'returned',
                'is_pending_verification' => $stock->movement_status === 'returning_to_stock_room' && $stock->status === 'pending',
                'is_verified_return' => $stock->movement_status === 'stock_room_verified',
                'is_cancelled' => $stock->movement_status === 'cancelled',
                'is_pending' => $stock->status === 'pending',
                'is_approved' => $stock->status === 'approved',
                'is_rejected' => $stock->status === 'rejected',
            ],
            
            'transaction_date' => $this->formatTransactionDateWithTime($stock),
            'occurred_at' => $this->toPhilippineTime($stock->occurred_at ?? $stock->created_at),
            'created_at' => $this->toPhilippineTime($stock->created_at),
            
            'transacted_by' => [
                'id' => $stock->transactor->id ?? null,
                'name' => $stock->transactor ? $this->getFullName($stock->transactor) : 'System',
                'role' => $stock->transactor->role ?? null,
            ],
            
            'recorded_by' => $stock->recorder ? [
                'id' => $stock->recorder->id,
                'name' => $this->getFullName($stock->recorder),
                'role' => $stock->recorder->role,
            ] : null,
            
            'approved_by' => $stock->approver ? [
                'id' => $stock->approver->id,
                'name' => $this->getFullName($stock->approver),
            ] : null,
            'approved_at' => $this->toPhilippineTime($stock->approved_at),
            
            'cancelled_at' => $this->toPhilippineTime($stock->cancelled_at),
            'cancellation_reason' => $stock->cancellation_reason,
            
            'remarks' => $stock->remarks,
            'photo_url' => $stock->photo_url 
                ? asset('distribution/' . $stock->photo_url) 
                : null,
            'attachments' => $stock->attachments ? $stock->attachments->map(function($att) {
                return [
                    'id' => $att->id,
                    'file_name' => $att->file_name,
                    'file_type' => $att->file_type,
                    'url' => $att->url ?? asset('storage/' . $att->file_path),
                ];
            }) : collect([]),
            
            'permissions' => [
                'can_modify' => $user->role === 'admin',
                'can_verify' => $user->role === 'admin' && !$stock->is_verified,
                'can_approve' => $user->role === 'admin' && $stock->status === 'pending',
                'can_cancel' => $user->role === 'admin' && in_array($stock->status, ['pending', 'approved']),
            ],
        ];
    
        // Add distribution summary if available
        if (isset($stock->distribution_summary)) {
            $baseData['distribution_summary'] = $stock->distribution_summary;
        }
    
        // Add individual distribution tracking if NOT grouped
        if ($stock->movement_type === 'distribution' && 
            $stock->programItemBatch && 
            !isset($stock->distribution_summary)) {
            try {
                $distributionData = $this->getDistributionTracking($stock);
                $baseData['distribution'] = $distributionData;
            } catch (\Exception $e) {
                Log::warning('Could not load distribution tracking', [
                    'stock_id' => $stock->id,
                    'error' => $e->getMessage()
                ]);
                $baseData['distribution'] = null;
            }
        }
    
        return $baseData;
    }

    /**
     * Calculate distribution status
     */
    private function calculateDistributionStatus(string $programStatus, array $beneficiaryStatuses): array
    {
        $total = $beneficiaryStatuses['total'] ?? 0;
        $distributed = $beneficiaryStatuses['distributed'] ?? 0;
        $outForDelivery = $beneficiaryStatuses['out_for_delivery'] ?? 0;
        $unclaimed = $beneficiaryStatuses['unclaimed'] ?? 0;
        $pending = $beneficiaryStatuses['pending'] ?? 0;
        $cancelled = $beneficiaryStatuses['cancelled'] ?? 0;

        if ($programStatus === 'completed') {
            return [
                'code' => 'completed',
                'label' => 'Completed',
                'description' => "All {$distributed}/{$total} delivered",
            ];
        }

        if ($programStatus === 'cancelled') {
            return [
                'code' => 'cancelled',
                'label' => 'Cancelled',
                'description' => 'Distribution has been cancelled',
            ];
        }

        if ($total > 0 && $distributed === $total) {
            return [
                'code' => 'all_delivered',
                'label' => 'All Delivered',
                'description' => "{$distributed}/{$total} beneficiaries delivered",
            ];
        }

        if ($distributed > 0 && $distributed < $total) {
            return [
                'code' => 'partially_delivered',
                'label' => 'Partially Delivered',
                'description' => "{$distributed}/{$total} beneficiaries delivered",
            ];
        }

        if ($outForDelivery > 0) {
            return [
                'code' => 'in_transit',
                'label' => 'In Transit',
                'description' => "{$outForDelivery}/{$total} beneficiaries out for delivery",
            ];
        }

        if ($unclaimed > 0) {
            return [
                'code' => 'has_unclaimed',
                'label' => 'Has Unclaimed',
                'description' => "{$unclaimed}/{$total} beneficiaries unclaimed",
            ];
        }

        if ($programStatus === 'ongoing') {
            return [
                'code' => 'ongoing',
                'label' => 'Ongoing',
                'description' => 'Ready for distribution',
            ];
        }

        return [
            'code' => 'allocated',
            'label' => 'Allocated',
            'description' => "{$total} beneficiaries prepared",
        ];
    }

    /**
     * Get COMPLETE distribution tracking
     */
    private function getDistributionTracking($stock)
    {
        $programItemBatch = $stock->programItemBatch;
        
        if (!$programItemBatch) {
            return null;
        }

        $item = $programItemBatch->programBeneficiaryItem;
        if (!$item) {
            return null;
        }

        $beneficiary = $item->programBeneficiary ? ($item->programBeneficiary->beneficiary ?? null) : null;
        $program = $item->programBeneficiary ? ($item->programBeneficiary->subsidyProgram ?? null) : null;

        // Get complete timeline for this distribution
        $timeline = InventoryStock::where('program_item_batch_id', $programItemBatch->id)
            ->with([
                'transactor:id,fname,lname,mname,extension_name,role',
                'approver:id,fname,lname,mname,extension_name'
            ])
            ->orderBy('occurred_at', 'asc')
            ->get()
            ->map(function($s) {
                return [
                    'id' => $s->id,
                    'movement_type' => $s->movement_type,
                    'transaction_type' => $s->transaction_type,
                    'movement_status' => $s->movement_status,
                    'status' => $s->status,
                    'current_location' => $s->current_location,
                    'remarks' => $s->remarks,
                    'quantity' => (float) $s->quantity,
                    'occurred_at' => $this->toPhilippineTime($s->occurred_at ?? $s->created_at),
                    'transacted_by' => [
                        'name' => $s->transactor ? $this->getFullName($s->transactor) : 'System',
                        'role' => $s->transactor->role ?? null,
                    ],
                    'approved_by' => $s->approver ? [
                        'name' => $this->getFullName($s->approver),
                    ] : null,
                    'photo_url' => $s->photo_url 
                        ? asset('distribution/' . $s->photo_url)
                        : null,
                    'is_verified' => (bool) $s->is_verified,
                ];
            });

        // Calculate delivery statistics
        $deliveryStats = [
            'total_attempts' => $timeline->where('movement_status', 'out_for_delivery')->count(),
            'unclaimed_count' => $timeline->where('movement_status', 'unclaimed')->count(),
            'returned_count' => $timeline->where('movement_status', 'returned')->count(),
            'is_delivered' => $item->status === 'distributed',
            'is_cancelled' => $item->status === 'cancelled',
            'is_pending_verification' => $timeline->where('movement_status', 'returning_to_stock_room')
                ->where('status', 'pending')
                ->isNotEmpty(),
            'is_verified_return' => $timeline->where('movement_status', 'stock_room_verified')
                ->isNotEmpty(),
        ];

        // Get the latest movement_status from timeline
        $latestRecord = $timeline->sortByDesc(function($record) {
            return $record['occurred_at'] ?? '';
        })->first();
        
        $latestMovementStatus = $latestRecord['movement_status'] ?? $stock->movement_status;
        $latestLocation = $latestRecord['current_location'] ?? $stock->current_location;
        $latestStatus = $latestRecord['status'] ?? $stock->status;

        return [
            'program' => $program ? [
                'id' => $program->id ?? null,
                'title' => $program->title ?? 'Unknown',
                'barangay' => $program->barangay ?? null,
                'status' => $program->status ?? null,
                'approval_status' => $program->approval_status ?? null,
            ] : null,
            'beneficiary' => $beneficiary ? [
                'id' => $beneficiary->id,
                'name' => $beneficiary->user ? $this->getFullName($beneficiary->user) : 'Unknown',
                'rsbsa_number' => $beneficiary->rsbsa_number ?? 'N/A',
                'barangay' => $beneficiary->barangay ?? null,
                'municipality' => $beneficiary->municipality ?? null,
                'contact_number' => $beneficiary->contact_number ?? null,
            ] : null,
            'item' => [
                'id' => $item->id,
                'name' => $item->item_name,
                'quantity' => (float) $item->quantity,
                'unit' => $item->unit,
                'status' => $item->status,
                'attempt_count' => $item->attempt_count ?? 0,
                'last_attempt_at' => $this->toPhilippineTime($item->last_attempt_at),
                'distributed_at' => $this->toPhilippineTime($item->distributed_at),
                'distributed_by' => $item->distributor ? $this->getFullName($item->distributor) : null,
                'photo_proof' => $item->photo_proof 
                    ? asset('distribution/' . $item->photo_proof)
                    : null,
                'signature' => $item->signature
                    ? asset('distribution/' . $item->signature)
                    : null,
                'remarks' => $item->remarks,
            ],
            'batch_allocation' => [
                'quantity' => (float) $programItemBatch->quantity,
                'batch_number' => $programItemBatch->inventoryBatch->batch_number ?? 'N/A',
                'warehouse_location' => $programItemBatch->inventoryBatch->location->name ?? 'Unknown',
                'is_deleted' => $programItemBatch->trashed(),
            ],
            'timeline' => $timeline,
            'delivery_statistics' => $deliveryStats,
            'current_state' => [
                'location' => $latestLocation,
                'movement_status' => $latestMovementStatus,
                'status' => $latestStatus,
                'is_with_coordinator' => in_array($latestMovementStatus, 
                    ['allocated', 'out_for_delivery', 'unclaimed', 'returned']),
                'is_with_beneficiary' => $latestMovementStatus === 'delivered',
                'is_in_transit_to_mao' => $latestMovementStatus === 'returning_to_stock_room',
                'is_back_in_stock' => $latestMovementStatus === 'stock_room_verified',
            ],
        ];
    }

    /**
     * Get cached statistics
     */
    private function getCachedStatistics(Request $request, $user)
    {
        $cacheKey = 'inventory_stats_' . $user->id . '_' . md5(json_encode($request->all()));
        
        return Cache::remember($cacheKey, self::CACHE_TTL, function() use ($request, $user) {
            return $this->getEnhancedStatistics($request, $user);
        });
    }

    /**
     * Get enhanced statistics with distribution breakdown
     */
    private function getEnhancedStatistics(Request $request, $user)
    {
        $query = InventoryStock::query();

        if ($user->role === 'coordinator') {
            $query->where('transacted_by', $user->id);
        }

        $this->applyFilters($query, $request, $user);

        // Filter out zero-quantity records
        $baseQuery = (clone $query)->whereRaw('ABS(quantity) >= 0.01');

        $baseStats = [
            'total_transactions' => $baseQuery->count(),
            'stock_in_count' => (clone $baseQuery)->where('movement_type', 'stock_in')->count(),
            'stock_out_count' => (clone $baseQuery)->where('movement_type', 'stock_out')->count(),
            'distribution_count' => (clone $baseQuery)->where('movement_type', 'distribution')->count(),
            'return_count' => (clone $baseQuery)->where('transaction_type', 'return')->count(),
            'total_value_in' => (float) (clone $baseQuery)->where('movement_type', 'stock_in')->sum('total_value'),
            'total_value_out' => abs((float) (clone $baseQuery)->whereIn('movement_type', ['stock_out', 'distribution'])->sum('total_value')),
            'return_value' => (float) (clone $baseQuery)->where('transaction_type', 'return')->sum('total_value'),
            'net_value' => (float) (clone $baseQuery)->sum('total_value'),
            'pending_count' => (clone $baseQuery)->where('status', 'pending')->count(),
            'approved_count' => (clone $baseQuery)->where('status', 'approved')->count(),
            'rejected_count' => (clone $baseQuery)->where('status', 'rejected')->count(),
            'completed_count' => (clone $baseQuery)->where('status', 'completed')->count(),
        ];

        // Distribution-specific statistics
        $distributionQuery = (clone $baseQuery)->where('movement_type', 'distribution');
        
        $distributionStats = [
            'total_distributions' => $distributionQuery->count(),
            'allocated' => (clone $distributionQuery)->where('movement_status', 'allocated')->count(),
            'out_for_delivery' => (clone $distributionQuery)->where('movement_status', 'out_for_delivery')->count(),
            'delivered' => (clone $distributionQuery)->where('movement_status', 'delivered')->count(),
            'unclaimed' => (clone $distributionQuery)->where('movement_status', 'unclaimed')->count(),
            'returned' => (clone $distributionQuery)->where('movement_status', 'returned')->count(),
            'pending_verification' => (clone $distributionQuery)
                ->where('movement_status', 'returning_to_stock_room')
                ->where('status', 'pending')
                ->count(),
            'verified_returns' => (clone $distributionQuery)->where('movement_status', 'stock_room_verified')->count(),
            'cancelled' => (clone $distributionQuery)->where('movement_status', 'cancelled')->count(),
        ];

        return array_merge($baseStats, ['distribution_breakdown' => $distributionStats]);
    }

    /**
     * Get filter options (cached)
     */
    public function getFilterOptions()
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin', 'coordinator'])) {
            return response()->json([
                'success' => false,
                'message' => 'Access denied.'
            ], 403);
        }

        $cacheKey = 'filter_options_' . $user->role . '_' . $user->id;
        
        $options = Cache::remember($cacheKey, self::CACHE_TTL, function() use ($user) {
            return $this->buildFilterOptions($user);
        });

        return response()->json([
            'success' => true,
            'filters' => $options
        ]);
    }

    /**
     * Build filter options
     */
    private function buildFilterOptions($user)
    {
        $inventories = Inventory::select('id', 'item_name', 'item_code', 'category')
            ->orderBy('item_name')
            ->get();

        $batches = InventoryBatch::with('inventory:id,item_name')
            ->select('id', 'batch_number', 'inventory_id', 'source', 'current_balance')
            ->orderBy('batch_number')
            ->get()
            ->map(function($batch) {
                return [
                    'id' => $batch->id,
                    'batch_number' => $batch->batch_number,
                    'source' => $batch->source,
                    'current_balance' => (float) $batch->current_balance,
                    'item_name' => $batch->inventory->item_name ?? 'Unknown',
                ];
            });

        $coordinators = [];
        if ($user->role === 'admin') {
            $coordinators = DB::table('users')
                ->select('id', DB::raw("CONCAT(fname, ' ', lname) as name"))
                ->where('role', 'coordinator')
                ->where('status', 'active')
                ->orderBy('fname')
                ->get();
        }

        $programs = DB::table('subsidy_programs')
            ->select('id', 'title', 'barangay', 'status')
            ->where('approval_status', 'approved')
            ->orderBy('title')
            ->get();

        $locations = DB::table('inventory_locations')
            ->select('id', 'name', 'location_type')
            ->orderBy('name')
            ->get();

        return [
            'inventories' => $inventories,
            'batches' => $batches,
            'coordinators' => $coordinators,
            'programs' => $programs,
            'locations' => $locations,
            
            'movement_types' => [
                ['value' => 'stock_in', 'label' => 'Stock In'],
                ['value' => 'stock_out', 'label' => 'Stock Out'],
                ['value' => 'distribution', 'label' => 'Distribution'],
            ],
            
            'transaction_types' => [
                ['value' => 'purchase', 'label' => 'Purchase'],
                ['value' => 'grant', 'label' => 'Grant'],
                ['value' => 'return', 'label' => 'Return'],
                ['value' => 'distribution', 'label' => 'Distribution'],
                ['value' => 'damage', 'label' => 'Damage'],
                ['value' => 'expired', 'label' => 'Expired'],
            ],
            
            'statuses' => [
                ['value' => 'pending', 'label' => 'Pending'],
                ['value' => 'approved', 'label' => 'Approved'],
                ['value' => 'rejected', 'label' => 'Rejected'],
                ['value' => 'completed', 'label' => 'Completed'],
            ],
            
            'movement_statuses' => [
                ['value' => 'allocated', 'label' => 'Allocated'],
                ['value' => 'out_for_delivery', 'label' => 'Out for Delivery'],
                ['value' => 'delivered', 'label' => 'Delivered'],
                ['value' => 'unclaimed', 'label' => 'Unclaimed'],
                ['value' => 'returned', 'label' => 'Returned'],
                ['value' => 'returning_to_stock_room', 'label' => 'Returning to Stock Room'],
                ['value' => 'stock_room_verified', 'label' => 'Stock Room Verified'],
                ['value' => 'cancelled', 'label' => 'Cancelled'],
            ],
            
            'verification_statuses' => [
                ['value' => 'verified', 'label' => 'Verified'],
                ['value' => 'unverified', 'label' => 'Not Verified'],
            ],
        ];
    }

    /**
     * Export to CSV
     */
    public function export(Request $request)
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin', 'coordinator'])) {
            return response()->json([
                'success' => false,
                'message' => 'Access denied.'
            ], 403);
        }

        try {
            $query = InventoryStock::with([
                'inventory', 
                'batch', 
                'transactor',
                'programItemBatch.programBeneficiaryItem' => function($q) {
                    $q->withTrashed();
                },
                'programItemBatch.programBeneficiaryItem.programBeneficiary.beneficiary.user',
                'programItemBatch.programBeneficiaryItem.programBeneficiary.subsidyProgram',
            ]);

            if ($user->role === 'coordinator') {
                $query->where('transacted_by', $user->id);
            }

            $this->applyFilters($query, $request, $user);
            
            // Filter out pure zero-quantity, but keep returns/damage audit records
            $query->where(function ($q) {
                $q->whereRaw('ABS(quantity) >= 0.01')
                  ->orWhereIn('transaction_type', ['return', 'damage']);
            });

            $stocks = $query
                ->orderByDesc('transaction_date')
                ->limit(self::MAX_RECORDS)
                ->get();

            $filename = 'inventory_history_' . now()->format('Y-m-d_His') . '.csv';
            
            $headers = [
                'Content-Type' => 'text/csv',
                'Content-Disposition' => "attachment; filename=\"$filename\"",
                'Pragma' => 'no-cache',
                'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
                'Expires' => '0'
            ];

            $callback = function() use ($stocks) {
                $file = fopen('php://output', 'w');
                
                fputcsv($file, [
                    'Date',
                    'Occurred At',
                    'Item',
                    'Batch',
                    'Movement Type',
                    'Transaction Type',
                    'Movement Status',
                    'Quantity',
                    'Unit Cost',
                    'Total Value',
                    'Running Balance',
                    'Reference',
                    'Source',
                    'Destination',
                    'Current Location',
                    'Status',
                    'Verified',
                    'Transacted By',
                    'Program',
                    'Beneficiary',
                    'RSBSA',
                    'Barangay',
                    'Remarks'
                ]);

                foreach ($stocks as $stock) {
                    $program = null;
                    $beneficiary = null;
                    $rsbsa = null;
                    $barangay = null;
                    
                    if ($stock->programItemBatch) {
                        $pb = $stock->programItemBatch->programBeneficiaryItem?->programBeneficiary;
                        $program = $pb?->subsidyProgram?->title ?? null;
                        
                        if ($pb && $pb->beneficiary) {
                            $beneficiary = $pb->beneficiary->user ? 
                                $this->getFullName($pb->beneficiary->user) : 
                                'Unknown';
                            $rsbsa = $pb->beneficiary->rsbsa_number ?? null;
                            $barangay = $pb->beneficiary->barangay ?? null;
                        }
                    }
                    
                    fputcsv($file, [
                        $stock->transaction_date,
                        $this->toPhilippineTime($stock->occurred_at ?? $stock->created_at),
                        $stock->inventory->item_name ?? 'N/A',
                        $stock->batch->batch_number ?? 'N/A',
                        $stock->movement_type,
                        $stock->transaction_type,
                        $stock->movement_status ?? 'N/A',
                        $stock->quantity,
                        $stock->unit_cost ?? 0,
                        $stock->total_value ?? 0,
                        $stock->running_balance ?? 0,
                        $stock->reference_number,
                        $stock->source,
                        $stock->destination,
                        $stock->current_location,
                        $stock->status,
                        $stock->is_verified ? 'Yes' : 'No',
                        $stock->transactor ? $this->getFullName($stock->transactor) : 'System',
                        $program ?? 'N/A',
                        $beneficiary ?? 'N/A',
                        $rsbsa ?? 'N/A',
                        $barangay ?? 'N/A',
                        $stock->remarks,
                    ]);
                }

                fclose($file);
            };

            return response()->stream($callback, 200, $headers);
            
        } catch (\Exception $e) {
            Log::error('Export failed', ['error' => $e->getMessage()]);
            
            return response()->json([
                'success' => false,
                'message' => 'Export failed. Please try again.'
            ], 500);
        }
    }

    /**
     * Get distribution flow for specific item
     */
    public function getDistributionFlow($itemId)
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin', 'coordinator'])) {
            return response()->json([
                'success' => false,
                'message' => 'Access denied.'
            ], 403);
        }

        try {
            $item = \App\Models\ProgramBeneficiaryItem::with([
                'programBeneficiary.beneficiary.user',
                'programBeneficiary.subsidyProgram',
                'itemBatches' => function($q) {
                    $q->withTrashed();
                },
                'itemBatches.inventoryBatch.location',
                'itemBatches.inventoryStocks' => function($q) {
                    $q->orderBy('occurred_at', 'asc');
                },
                'itemBatches.inventoryStocks.transactor',
                'itemBatches.inventoryStocks.approver',
                'distributor',
            ])->findOrFail($itemId);

            $beneficiary = $item->programBeneficiary ? ($item->programBeneficiary->beneficiary ?? null) : null;
            $program = $item->programBeneficiary ? ($item->programBeneficiary->subsidyProgram ?? null) : null;

            // Build complete timeline
            $timeline = $item->itemBatches->flatMap(function($ib) {
                return $ib->inventoryStocks->map(function($stock) use ($ib) {
                    return [
                        'stock_id' => $stock->id,
                        'batch_number' => $ib->inventoryBatch->batch_number ?? 'Unknown',
                        'warehouse' => $ib->inventoryBatch->location->name ?? 'Unknown',
                        'quantity' => (float) $stock->quantity,
                        'movement_type' => $stock->movement_type,
                        'transaction_type' => $stock->transaction_type,
                        'movement_status' => $stock->movement_status,
                        'status' => $stock->status,
                        'current_location' => $stock->current_location,
                        'remarks' => $stock->remarks,
                        'occurred_at' => $this->toPhilippineTime($stock->occurred_at ?? $stock->created_at),
                        'transacted_by' => [
                            'name' => $stock->transactor ? $this->getFullName($stock->transactor) : 'System',
                            'role' => $stock->transactor->role ?? null,
                        ],
                        'approved_by' => $stock->approver ? [
                            'name' => $this->getFullName($stock->approver),
                        ] : null,
                        'photo_url' => $stock->photo_url 
                            ? asset('distribution/' . $stock->photo_url)
                            : null,
                        'is_verified' => (bool) $stock->is_verified,
                    ];
                });
            })->sortBy('occurred_at')->values();

            // Calculate flow statistics
            $allocationRecord = $timeline->where('movement_status', 'allocated')->first();
            $deliveryAttemptRecord = $timeline->where('movement_status', 'out_for_delivery')->first();
            $deliveredRecord = $timeline->where('movement_status', 'delivered')->first();
            $returnRecord = $timeline->where('movement_status', 'returning_to_stock_room')->first();
            $verifiedRecord = $timeline->where('movement_status', 'stock_room_verified')->first();
            
            $flowStats = [
                'total_events' => $timeline->count(),
                'allocation_date' => $allocationRecord['occurred_at'] ?? null,
                'first_delivery_attempt' => $deliveryAttemptRecord['occurred_at'] ?? null,
                'delivery_date' => $deliveredRecord['occurred_at'] ?? null,
                'total_attempts' => $timeline->where('movement_status', 'out_for_delivery')->count(),
                'unclaimed_count' => $timeline->where('movement_status', 'unclaimed')->count(),
                'return_initiated' => $returnRecord['occurred_at'] ?? null,
                'verification_date' => $verifiedRecord['occurred_at'] ?? null,
                'is_completed' => $item->status === 'distributed',
                'is_cancelled' => $item->status === 'cancelled',
                'is_pending_verification' => $timeline->where('movement_status', 'returning_to_stock_room')
                    ->where('status', 'pending')
                    ->isNotEmpty(),
            ];

            return response()->json([
                'success' => true,
                'data' => [
                    'item' => [
                        'id' => $item->id,
                        'name' => $item->item_name,
                        'quantity' => (float) $item->quantity,
                        'unit' => $item->unit,
                        'status' => $item->status,
                        'attempt_count' => $item->attempt_count,
                        'photo_proof_url' => $item->photo_proof 
                            ? asset('distribution/' . $item->photo_proof)
                            : null,
                        'signature_url' => $item->signature
                            ? asset('distribution/' . $item->signature)
                            : null,
                    ],
                    'program' => $program ? [
                        'id' => $program->id,
                        'title' => $program->title,
                        'barangay' => $program->barangay,
                        'status' => $program->status,
                    ] : null,
                    'beneficiary' => $beneficiary ? [
                        'id' => $beneficiary->id,
                        'name' => $beneficiary->user ? $this->getFullName($beneficiary->user) : 'Unknown',
                        'rsbsa_number' => $beneficiary->rsbsa_number ?? 'N/A',
                        'barangay' => $beneficiary->barangay ?? null,
                        'municipality' => $beneficiary->municipality ?? null,
                        'contact_number' => $beneficiary->contact_number ?? null,
                    ] : null,
                    'batches' => $item->itemBatches->map(function($ib) {
                        return [
                            'batch_number' => $ib->inventoryBatch->batch_number ?? 'Unknown',
                            'warehouse' => $ib->inventoryBatch->location->name ?? 'Unknown',
                            'quantity' => (float) $ib->quantity,
                            'expiry_date' => $ib->inventoryBatch->expiry_date ?? null,
                            'is_deleted' => $ib->trashed(),
                        ];
                    }),
                    'timeline' => $timeline,
                    'flow_statistics' => $flowStats,
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching distribution flow', [
                'item_id' => $itemId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch distribution flow.'
            ], 500);
        }
    }

    /**
     * Get pending verifications
     */
    public function getPendingVerifications()
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin', 'coordinator'])) {
            return response()->json([
                'success' => false,
                'message' => 'Access denied.'
            ], 403);
        }

        try {
            $query = InventoryStock::with([
                'inventory:id,item_name,unit_of_measure',
                'batch:id,batch_number,inventory_location_id',
                'batch.location:id,name',
                'transactor:id,fname,lname,mname,extension_name,role',
                'programItemBatch.programBeneficiaryItem' => function($q) {
                    $q->withTrashed();
                },
                'programItemBatch.programBeneficiaryItem.programBeneficiary.beneficiary.user',
                'programItemBatch.programBeneficiaryItem.programBeneficiary.subsidyProgram',
            ])
            ->where('movement_status', 'returning_to_stock_room')
            ->where('status', 'pending')
            ->orderBy('occurred_at', 'desc');

            if ($user->role === 'coordinator') {
                $query->where('transacted_by', $user->id);
            }

            $pendingVerifications = $query->get()->map(function($stock) {
                $item = $stock->programItemBatch?->programBeneficiaryItem;
                $beneficiary = $item?->programBeneficiary?->beneficiary;
                $program = $item?->programBeneficiary?->subsidyProgram;

                return [
                    'stock_id' => $stock->id,
                    'inventory' => [
                        'name' => $stock->inventory->item_name ?? 'Unknown',
                        'unit' => $stock->inventory->unit_of_measure ?? 'unit',
                    ],
                    'batch' => [
                        'number' => $stock->batch->batch_number ?? 'N/A',
                        'warehouse' => $stock->batch->location->name ?? 'Unknown',
                    ],
                    'program' => [
                        'id' => $program->id ?? null,
                        'title' => $program->title ?? 'Unknown',
                    ],
                    'beneficiary' => [
                        'name' => $beneficiary && $beneficiary->user ? 
                            $this->getFullName($beneficiary->user) : 
                            'Unknown',
                        'rsbsa_number' => $beneficiary?->rsbsa_number ?? 'N/A',
                    ],
                    'quantity' => (float) abs($stock->quantity),
                    'initiated_by' => [
                        'name' => $stock->transactor ? $this->getFullName($stock->transactor) : 'System',
                        'role' => $stock->transactor->role ?? null,
                    ],
                    'initiated_at' => $this->toPhilippineTime($stock->occurred_at ?? $stock->created_at),
                    'remarks' => $stock->remarks,
                    'photo_url' => $stock->photo_url 
                        ? asset('distribution/' . $stock->photo_url)
                        : null,
                ];
            });

            return response()->json([
                'success' => true,
                'count' => $pendingVerifications->count(),
                'data' => $pendingVerifications,
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching pending verifications', [
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch pending verifications.'
            ], 500);
        }
    }
}