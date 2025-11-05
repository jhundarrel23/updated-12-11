<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use App\Models\InventoryStock;
use App\Models\SubsidyProgram;
use App\Models\ProgramBeneficiary;
use App\Models\ProgramBeneficiaryItem;
use App\Models\User;
use App\Models\BeneficiaryDetail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AdminAnalyticsController extends Controller
{
    /**
     * Get comprehensive dashboard overview
     */
    public function dashboardOverview()
    {
        return response()->json([
            'inventory_summary' => $this->getInventorySummary(),
            'program_summary' => $this->getProgramSummary(),
            'beneficiary_summary' => $this->getBeneficiarySummary(),
            'financial_summary' => $this->getFinancialSummary(),
            'recent_activity' => $this->getRecentActivity()
        ]);
    }

    /**
     * Get detailed inventory analytics
     */
    public function inventoryAnalytics(Request $request)
    {
        $period = $request->get('period', '30'); // days
        $itemType = $request->get('item_type');
        
        return response()->json([
            'stock_levels' => $this->getStockLevels($itemType),
            'low_stock_alerts' => $this->getLowStockAlerts(),
            'stock_movements' => $this->getStockMovements($period, $itemType),
            'value_analysis' => $this->getInventoryValueAnalysis($itemType),
            'turnover_rates' => $this->getStockTurnoverRates($period, $itemType),
            'expiry_analysis' => $this->getExpiryAnalysis()
        ]);
    }

    /**
     * Get program performance analytics
     */
    public function programAnalytics(Request $request)
    {
        $period = $request->get('period', '90'); // days
        $status = $request->get('status');
        
        return response()->json([
            'program_performance' => $this->getProgramPerformance($period, $status),
            'completion_rates' => $this->getProgramCompletionRates($period),
            'distribution_efficiency' => $this->getDistributionEfficiency($period),
            'coordinator_performance' => $this->getCoordinatorPerformance($period),
            'geographic_distribution' => $this->getGeographicDistribution($period),
            'item_popularity' => $this->getItemPopularity($period)
        ]);
    }

    /**
     * Get beneficiary analytics
     */
    public function beneficiaryAnalytics(Request $request)
    {
        $period = $request->get('period', '180'); // days
        
        return response()->json([
            'beneficiary_demographics' => $this->getBeneficiaryDemographics(),
            'assistance_distribution' => $this->getAssistanceDistribution($period),
            'geographic_coverage' => $this->getGeographicCoverage(),
            'repeat_beneficiaries' => $this->getRepeatBeneficiaries($period),
            'beneficiary_value_distribution' => $this->getBeneficiaryValueDistribution($period)
        ]);
    }

    /**
     * Get financial analytics
     */
    public function financialAnalytics(Request $request)
    {
        $period = $request->get('period', '90'); // days
        
        return response()->json([
            'total_inventory_value' => $this->getTotalInventoryValue(),
            'distribution_value_trends' => $this->getDistributionValueTrends($period),
            'cost_per_beneficiary' => $this->getCostPerBeneficiary($period),
            'budget_utilization' => $this->getBudgetUtilization($period),
            'value_by_category' => $this->getValueByCategory($period)
        ]);
    }

    /**
     * Get stock movement trends for graphing (daily/weekly/monthly)
     */
    public function stockMovementTrends(Request $request)
    {
        $period = $request->get('period', '30'); // days
        $itemType = $request->get('item_type');
        $inventoryId = $request->get('inventory_id');
        $groupBy = $request->get('group_by', 'daily'); // daily, weekly, monthly
        
        $startDate = Carbon::now()->subDays($period);
        
        $query = InventoryStock::with('inventory')
            ->where('created_at', '>=', $startDate);
        
        if ($itemType) {
            $query->whereHas('inventory', function ($q) use ($itemType) {
                $q->where('item_type', $itemType);
            });
        }
        
        if ($inventoryId) {
            $query->where('inventory_id', $inventoryId);
        }
        
        // Determine date format based on groupBy
        $dateFormat = match($groupBy) {
            'weekly' => '%Y-W%u',
            'monthly' => '%Y-%m',
            default => '%Y-%m-%d'
        };
        
        $movements = $query->selectRaw("
                DATE_FORMAT(created_at, '{$dateFormat}') as period,
                SUM(CASE WHEN movement_type IN ('stock_in', 'grant', 'return', 'transfer_in', 'initial_stock') THEN quantity ELSE 0 END) as total_in,
                SUM(CASE WHEN movement_type IN ('stock_out', 'distribution', 'damage', 'expired', 'transfer_out') THEN ABS(quantity) ELSE 0 END) as total_out,
                SUM(CASE WHEN movement_type = 'adjustment' THEN quantity ELSE 0 END) as total_adjustments,
                COUNT(*) as transaction_count
            ")
            ->groupBy('period')
            ->orderBy('period')
            ->get()
            ->map(function ($item) use ($groupBy) {
                return [
                    'period' => $item->period,
                    'period_label' => $this->formatPeriodLabel($item->period, $groupBy),
                    'stock_in' => (float) $item->total_in,
                    'stock_out' => (float) $item->total_out,
                    'adjustments' => (float) $item->total_adjustments,
                    'net_movement' => (float) ($item->total_in - $item->total_out + $item->total_adjustments),
                    'transaction_count' => (int) $item->transaction_count
                ];
            });
        
        return response()->json([
            'period' => $period,
            'group_by' => $groupBy,
            'start_date' => $startDate->format('Y-m-d'),
            'end_date' => Carbon::now()->format('Y-m-d'),
            'movements' => $movements,
            'summary' => [
                'total_stock_in' => $movements->sum('stock_in'),
                'total_stock_out' => $movements->sum('stock_out'),
                'total_adjustments' => $movements->sum('adjustments'),
                'net_change' => $movements->sum('net_movement'),
                'total_transactions' => $movements->sum('transaction_count')
            ]
        ]);
    }

    /**
     * Get stock movement by item (for individual item graphs)
     */
    public function itemStockMovementGraph(Request $request, $inventoryId)
    {
        $period = $request->get('period', '30');
        $startDate = Carbon::now()->subDays($period);
        
        $inventory = Inventory::findOrFail($inventoryId);
        
        // Get daily movements
        $dailyMovements = InventoryStock::where('inventory_id', $inventoryId)
            ->where('created_at', '>=', $startDate)
            ->selectRaw("
                DATE(created_at) as date,
                SUM(CASE WHEN movement_type IN ('stock_in', 'grant', 'return', 'transfer_in', 'initial_stock') THEN quantity ELSE 0 END) as stock_in,
                SUM(CASE WHEN movement_type IN ('stock_out', 'distribution', 'damage', 'expired', 'transfer_out') THEN ABS(quantity) ELSE 0 END) as stock_out,
                MAX(running_balance) as ending_balance
            ")
            ->groupBy('date')
            ->orderBy('date')
            ->get();
        
        // Get transaction breakdown
        $transactionBreakdown = InventoryStock::where('inventory_id', $inventoryId)
            ->where('created_at', '>=', $startDate)
            ->selectRaw('transaction_type, COUNT(*) as count, SUM(ABS(quantity)) as total_quantity')
            ->groupBy('transaction_type')
            ->get();
        
        return response()->json([
            'inventory' => [
                'id' => $inventory->id,
                'item_name' => $inventory->item_name,
                'unit' => $inventory->unit,
                'current_stock' => $inventory->current_stock
            ],
            'period' => $period,
            'daily_movements' => $dailyMovements->map(function ($item) {
                return [
                    'date' => $item->date,
                    'date_label' => Carbon::parse($item->date)->format('M d'),
                    'stock_in' => (float) $item->stock_in,
                    'stock_out' => (float) $item->stock_out,
                    'net_movement' => (float) ($item->stock_in - $item->stock_out),
                    'ending_balance' => (float) $item->ending_balance
                ];
            }),
            'transaction_breakdown' => $transactionBreakdown->map(function ($item) {
                return [
                    'type' => $item->transaction_type,
                    'count' => $item->count,
                    'total_quantity' => (float) $item->total_quantity
                ];
            }),
            'summary' => [
                'total_stock_in' => $dailyMovements->sum('stock_in'),
                'total_stock_out' => $dailyMovements->sum('stock_out'),
                'current_stock' => $inventory->current_stock,
                'highest_balance' => $dailyMovements->max('ending_balance'),
                'lowest_balance' => $dailyMovements->min('ending_balance'),
                'average_daily_in' => $dailyMovements->count() > 0 ? round($dailyMovements->avg('stock_in'), 2) : 0,
                'average_daily_out' => $dailyMovements->count() > 0 ? round($dailyMovements->avg('stock_out'), 2) : 0
            ]
        ]);
    }

    /**
     * Get comparison graph data for multiple items
     */
    public function compareItemsStockMovement(Request $request)
    {
        $inventoryIds = $request->get('inventory_ids', []); // array of inventory IDs
        $period = $request->get('period', '30');
        $startDate = Carbon::now()->subDays($period);
        
        if (empty($inventoryIds)) {
            return response()->json(['error' => 'No inventory items selected'], 400);
        }
        
        $items = [];
        
        foreach ($inventoryIds as $inventoryId) {
            $inventory = Inventory::find($inventoryId);
            if (!$inventory) continue;
            
            $movements = InventoryStock::where('inventory_id', $inventoryId)
                ->where('created_at', '>=', $startDate)
                ->selectRaw("
                    DATE(created_at) as date,
                    SUM(CASE WHEN movement_type IN ('stock_in', 'grant', 'return', 'transfer_in', 'initial_stock') THEN quantity ELSE 0 END) as stock_in,
                    SUM(CASE WHEN movement_type IN ('stock_out', 'distribution', 'damage', 'expired', 'transfer_out') THEN ABS(quantity) ELSE 0 END) as stock_out
                ")
                ->groupBy('date')
                ->orderBy('date')
                ->get();
            
            $items[] = [
                'inventory_id' => $inventory->id,
                'item_name' => $inventory->item_name,
                'unit' => $inventory->unit,
                'current_stock' => $inventory->current_stock,
                'movements' => $movements->map(function ($item) {
                    return [
                        'date' => $item->date,
                        'stock_in' => (float) $item->stock_in,
                        'stock_out' => (float) $item->stock_out,
                        'net_movement' => (float) ($item->stock_in - $item->stock_out)
                    ];
                }),
                'totals' => [
                    'total_in' => $movements->sum('stock_in'),
                    'total_out' => $movements->sum('stock_out'),
                    'net_change' => $movements->sum(function($m) { 
                        return $m->stock_in - $m->stock_out; 
                    })
                ]
            ];
        }
        
        return response()->json([
            'period' => $period,
            'start_date' => $startDate->format('Y-m-d'),
            'end_date' => Carbon::now()->format('Y-m-d'),
            'items' => $items
        ]);
    }

    // ===== PRIVATE HELPER METHODS =====

    private function getInventorySummary()
    {
        $totalItems = Inventory::count();
        $totalStockValue = Inventory::with('stocks')->get()->sum(function ($inventory) {
            return $inventory->current_stock * ($inventory->unit_value ?? 0);
        });
        
        $lowStockCount = Inventory::with('stocks')->get()->filter(function ($inventory) {
            return $inventory->current_stock < 10; // threshold
        })->count();

        $recentMovements = InventoryStock::where('created_at', '>=', Carbon::now()->subDays(7))->count();

        return [
            'total_items' => $totalItems,
            'total_stock_value' => round($totalStockValue, 2),
            'low_stock_items' => $lowStockCount,
            'recent_movements_7days' => $recentMovements
        ];
    }

    private function getProgramSummary()
    {
        $totalPrograms = SubsidyProgram::count();
        $activePrograms = SubsidyProgram::where('status', 'ongoing')->count();
        $completedPrograms = SubsidyProgram::where('status', 'completed')->count();
        $pendingApproval = SubsidyProgram::where('approval_status', 'pending')->count();
        
        return [
            'total_programs' => $totalPrograms,
            'active_programs' => $activePrograms,
            'completed_programs' => $completedPrograms,
            'pending_approval' => $pendingApproval,
            'completion_rate' => $totalPrograms > 0 ? round(($completedPrograms / $totalPrograms) * 100, 1) : 0
        ];
    }

    private function getBeneficiarySummary()
    {
        $totalBeneficiaries = BeneficiaryDetail::count();
        $activeBeneficiaries = ProgramBeneficiary::distinct('beneficiary_id')->count();
        $uniqueBarangays = BeneficiaryDetail::distinct('barangay')->count();
        
        return [
            'total_registered_beneficiaries' => $totalBeneficiaries,
            'active_beneficiaries' => $activeBeneficiaries,
            'barangays_covered' => $uniqueBarangays,
            'coverage_rate' => $totalBeneficiaries > 0 ? round(($activeBeneficiaries / $totalBeneficiaries) * 100, 1) : 0
        ];
    }

    private function getFinancialSummary()
    {
        $totalDistributedValue = ProgramBeneficiaryItem::where('status', 'distributed')
            ->sum('total_value');
            
        $pendingValue = ProgramBeneficiaryItem::where('status', 'pending')
            ->sum('total_value');
            
        $averagePerBeneficiary = ProgramBeneficiary::join('program_beneficiary_items', 'program_beneficiaries.id', '=', 'program_beneficiary_items.program_beneficiary_id')
            ->where('program_beneficiary_items.status', 'distributed')
            ->groupBy('program_beneficiaries.id')
            ->selectRaw('SUM(program_beneficiary_items.total_value) as total')
            ->get()
            ->avg('total');

        return [
            'total_distributed_value' => round($totalDistributedValue, 2),
            'pending_distribution_value' => round($pendingValue, 2),
            'average_per_beneficiary' => round($averagePerBeneficiary ?? 0, 2)
        ];
    }

    private function getRecentActivity()
    {
        $recentStockMovements = InventoryStock::with(['inventory', 'transactor'])
            ->latest()
            ->limit(5)
            ->get()
            ->map(function ($stock) {
                return [
                    'type' => 'stock_movement',
                    'description' => "{$stock->movement_type} - {$stock->inventory->item_name}",
                    'quantity' => $stock->quantity,
                    'user' => $stock->transactor->fname . ' ' . $stock->transactor->lname,
                    'date' => $stock->created_at->format('M d, Y H:i')
                ];
            });

        $recentPrograms = SubsidyProgram::with('creator')
            ->latest()
            ->limit(3)
            ->get()
            ->map(function ($program) {
                return [
                    'type' => 'program_activity',
                    'description' => "Program: {$program->title}",
                    'status' => $program->status,
                    'user' => $program->creator->fname . ' ' . $program->creator->lname,
                    'date' => $program->created_at->format('M d, Y H:i')
                ];
            });

        return $recentStockMovements->merge($recentPrograms)->sortByDesc('date')->values();
    }

    private function getStockLevels($itemType = null)
    {
        $query = Inventory::with('stocks');
        
        if ($itemType) {
            $query->where('item_type', $itemType);
        }

        return $query->get()->map(function ($inventory) {
            return [
                'id' => $inventory->id,
                'item_name' => $inventory->item_name,
                'item_type' => $inventory->item_type,
                'unit' => $inventory->unit,
                'current_stock' => $inventory->current_stock,
                'unit_value' => $inventory->unit_value,
                'total_value' => $inventory->current_stock * ($inventory->unit_value ?? 0),
                'stock_status' => $inventory->current_stock < 10 ? 'low' : ($inventory->current_stock < 50 ? 'medium' : 'good')
            ];
        });
    }

    private function getLowStockAlerts()
    {
        return Inventory::with('stocks')
            ->get()
            ->filter(function ($inventory) {
                return $inventory->current_stock < 10; // configurable threshold
            })
            ->map(function ($inventory) {
                return [
                    'id' => $inventory->id,
                    'item_name' => $inventory->item_name,
                    'current_stock' => $inventory->current_stock,
                    'unit' => $inventory->unit,
                    'alert_level' => $inventory->current_stock == 0 ? 'critical' : 'warning'
                ];
            })
            ->values();
    }

    private function getStockMovements($period, $itemType = null)
    {
        $query = InventoryStock::with('inventory')
            ->where('created_at', '>=', Carbon::now()->subDays($period));
            
        if ($itemType) {
            $query->whereHas('inventory', function ($q) use ($itemType) {
                $q->where('item_type', $itemType);
            });
        }

        return $query->selectRaw('movement_type, COUNT(*) as count, SUM(ABS(quantity)) as total_quantity')
            ->groupBy('movement_type')
            ->orderBy('count', 'desc')
            ->get();
    }

    private function getInventoryValueAnalysis($itemType = null)
    {
        $query = Inventory::with('stocks');
        
        if ($itemType) {
            $query->where('item_type', $itemType);
        }

        $items = $query->get();
        
        $totalValue = $items->sum(function ($inventory) {
            return $inventory->current_stock * ($inventory->unit_value ?? 0);
        });
        
        $byCategory = $items->groupBy('assistance_category')->map(function ($group) {
            return [
                'count' => $group->count(),
                'total_value' => round($group->sum(function ($inv) {
                    return $inv->current_stock * ($inv->unit_value ?? 0);
                }), 2)
            ];
        });

        return [
            'total_inventory_value' => round($totalValue, 2),
            'by_category' => $byCategory,
            'average_item_value' => $items->count() > 0 ? round($totalValue / $items->count(), 2) : 0
        ];
    }

    private function getStockTurnoverRates($period, $itemType = null)
    {
        $query = InventoryStock::with('inventory')
            ->where('created_at', '>=', Carbon::now()->subDays($period))
            ->where('movement_type', 'stock_out');
            
        if ($itemType) {
            $query->whereHas('inventory', function ($q) use ($itemType) {
                $q->where('item_type', $itemType);
            });
        }

        return $query->selectRaw('inventory_id, SUM(ABS(quantity)) as total_out')
            ->groupBy('inventory_id')
            ->with('inventory')
            ->get()
            ->map(function ($stock) {
                $avgStock = $stock->inventory->current_stock; // simplified
                $turnoverRate = $avgStock > 0 ? $stock->total_out / $avgStock : 0;
                
                return [
                    'item_name' => $stock->inventory->item_name,
                    'total_distributed' => $stock->total_out,
                    'current_stock' => $avgStock,
                    'turnover_rate' => round($turnoverRate, 2)
                ];
            })
            ->sortByDesc('turnover_rate')
            ->values();
    }

    private function getExpiryAnalysis()
    {
        $now = Carbon::now();
        
        return [
            'expired_items' => InventoryStock::where('expiry_date', '<', $now)
                ->where('running_balance', '>', 0)
                ->with('inventory')
                ->get()
                ->groupBy('inventory_id')
                ->map(function ($stocks, $inventoryId) {
                    $inventory = $stocks->first()->inventory;
                    return [
                        'item_name' => $inventory->item_name,
                        'expired_quantity' => $stocks->sum('quantity'),
                        'expiry_date' => $stocks->min('expiry_date')
                    ];
                })
                ->values(),
            'expiring_soon' => InventoryStock::whereBetween('expiry_date', [$now, $now->copy()->addDays(30)])
                ->where('running_balance', '>', 0)
                ->with('inventory')
                ->get()
                ->map(function ($stock) {
                    return [
                        'item_name' => $stock->inventory->item_name,
                        'quantity' => $stock->quantity,
                        'expiry_date' => $stock->expiry_date,
                        'days_until_expiry' => Carbon::parse($stock->expiry_date)->diffInDays()
                    ];
                })
        ];
    }

    private function getProgramPerformance($period, $status = null)
    {
        $query = SubsidyProgram::with(['beneficiaries.items'])
            ->where('created_at', '>=', Carbon::now()->subDays($period));
            
        if ($status) {
            $query->where('status', $status);
        }

        return $query->get()->map(function ($program) {
            $totalItems = $program->beneficiaries->sum(function ($b) {
                return $b->items->count();
            });
            $distributedItems = $program->beneficiaries->sum(function ($b) {
                return $b->items->where('status', 'distributed')->count();
            });
            
            return [
                'id' => $program->id,
                'title' => $program->title,
                'status' => $program->status,
                'total_beneficiaries' => $program->beneficiaries->count(),
                'total_items' => $totalItems,
                'distributed_items' => $distributedItems,
                'completion_percentage' => $totalItems > 0 ? round(($distributedItems / $totalItems) * 100, 1) : 0,
                'created_at' => $program->created_at->format('M d, Y')
            ];
        });
    }

    private function getProgramCompletionRates($period)
    {
        return SubsidyProgram::where('created_at', '>=', Carbon::now()->subDays($period))
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->get()
            ->mapWithKeys(function ($item) {
                return [$item->status => $item->count];
            });
    }

    private function getDistributionEfficiency($period)
    {
        $items = ProgramBeneficiaryItem::where('created_at', '>=', Carbon::now()->subDays($period));
        
        $total = $items->count();
        $distributed = (clone $items)->where('status', 'distributed')->count();
        $pending = (clone $items)->where('status', 'pending')->count();
        
        return [
            'total_items' => $total,
            'distributed_items' => $distributed,
            'pending_items' => $pending,
            'distribution_rate' => $total > 0 ? round(($distributed / $total) * 100, 1) : 0,
            'average_processing_time' => $this->getAverageProcessingTime($period)
        ];
    }

    private function getAverageProcessingTime($period)
    {
        $items = ProgramBeneficiaryItem::where('created_at', '>=', Carbon::now()->subDays($period))
            ->where('status', 'distributed')
            ->whereNotNull('updated_at')
            ->get();
        
        if ($items->isEmpty()) {
            return 0;
        }
        
        $totalDays = $items->sum(function ($item) {
            return Carbon::parse($item->created_at)->diffInDays($item->updated_at);
        });
        
        return round($totalDays / $items->count(), 1);
    }

    private function getCoordinatorPerformance($period)
    {
        return User::where('role', 'coordinator')
            ->with(['beneficiaryDetail'])
            ->get()
            ->map(function ($coordinator) use ($period) {
                $programsCreated = SubsidyProgram::where('created_by', $coordinator->id)
                    ->where('created_at', '>=', Carbon::now()->subDays($period))
                    ->count();
                    
                $stockTransactions = InventoryStock::where('transacted_by', $coordinator->id)
                    ->where('created_at', '>=', Carbon::now()->subDays($period))
                    ->count();
                
                return [
                    'coordinator_name' => $coordinator->fname . ' ' . $coordinator->lname,
                    'programs_created' => $programsCreated,
                    'stock_transactions' => $stockTransactions,
                    'sector' => $coordinator->sector->sector_name ?? 'N/A'
                ];
            })
            ->sortByDesc('programs_created')
            ->values();
    }

    private function getGeographicDistribution($period)
    {
        return ProgramBeneficiary::join('subsidy_programs', 'program_beneficiaries.subsidy_program_id', '=', 'subsidy_programs.id')
            ->join('beneficiary_details', 'program_beneficiaries.beneficiary_id', '=', 'beneficiary_details.id')
            ->where('subsidy_programs.created_at', '>=', Carbon::now()->subDays($period))
            ->selectRaw('beneficiary_details.barangay, beneficiary_details.municipality, COUNT(DISTINCT program_beneficiaries.id) as beneficiary_count')
            ->groupBy('beneficiary_details.barangay', 'beneficiary_details.municipality')
            ->orderBy('beneficiary_count', 'desc')
            ->get();
    }

    private function getItemPopularity($period)
    {
        return ProgramBeneficiaryItem::join('program_beneficiaries', 'program_beneficiary_items.program_beneficiary_id', '=', 'program_beneficiaries.id')
            ->join('subsidy_programs', 'program_beneficiaries.subsidy_program_id', '=', 'subsidy_programs.id')
            ->where('subsidy_programs.created_at', '>=', Carbon::now()->subDays($period))
            ->selectRaw('item_name, assistance_type, COUNT(*) as request_count, SUM(quantity) as total_quantity')
            ->groupBy('item_name', 'assistance_type')
            ->orderBy('request_count', 'desc')
            ->limit(20)
            ->get();
    }

    private function getBeneficiaryDemographics()
    {
        $totalBeneficiaries = BeneficiaryDetail::count();
        
        $byGender = BeneficiaryDetail::selectRaw('sex, COUNT(*) as count')
            ->groupBy('sex')
            ->get()
            ->mapWithKeys(function ($item) {
                return [$item->sex ?? 'Unknown' => $item->count];
            });
        
        $ageGroups = BeneficiaryDetail::selectRaw('
                CASE 
                    WHEN TIMESTAMPDIFF(YEAR, birth_date, CURDATE()) < 18 THEN "0-17"
                    WHEN TIMESTAMPDIFF(YEAR, birth_date, CURDATE()) BETWEEN 18 AND 30 THEN "18-30"
                    WHEN TIMESTAMPDIFF(YEAR, birth_date, CURDATE()) BETWEEN 31 AND 45 THEN "31-45"
                    WHEN TIMESTAMPDIFF(YEAR, birth_date, CURDATE()) BETWEEN 46 AND 60 THEN "46-60"
                    ELSE "61+"
                END as age_group,
                COUNT(*) as count
            ')
            ->whereNotNull('birth_date')
            ->groupBy('age_group')
          ->get()
            ->mapWithKeys(function ($item) {
                return [$item->age_group => $item->count];
            });

        return [
            'total' => $totalBeneficiaries,
            'by_gender' => $byGender,
            'by_age_group' => $ageGroups
        ];
    }

    private function getAssistanceDistribution($period)
    {
        return ProgramBeneficiaryItem::join('program_beneficiaries', 'program_beneficiary_items.program_beneficiary_id', '=', 'program_beneficiaries.id')
            ->join('subsidy_programs', 'program_beneficiaries.subsidy_program_id', '=', 'subsidy_programs.id')
            ->where('subsidy_programs.created_at', '>=', Carbon::now()->subDays($period))
            ->selectRaw('assistance_type, COUNT(*) as count, SUM(total_value) as total_value')
            ->groupBy('assistance_type')
            ->get()
            ->mapWithKeys(function ($item) {
                return [$item->assistance_type => [
                    'count' => $item->count,
                    'total_value' => round($item->total_value ?? 0, 2)
                ]];
            });
    }

    private function getGeographicCoverage()
    {
        return [
            'barangays' => BeneficiaryDetail::distinct('barangay')->count(),
            'municipalities' => BeneficiaryDetail::distinct('municipality')->count(),
            'by_barangay' => BeneficiaryDetail::selectRaw('barangay, municipality, COUNT(*) as beneficiary_count')
                ->groupBy('barangay', 'municipality')
                ->orderBy('beneficiary_count', 'desc')
                ->get()
        ];
    }

    private function getRepeatBeneficiaries($period)
    {
        return ProgramBeneficiary::join('subsidy_programs', 'program_beneficiaries.subsidy_program_id', '=', 'subsidy_programs.id')
            ->where('subsidy_programs.created_at', '>=', Carbon::now()->subDays($period))
            ->selectRaw('beneficiary_id, COUNT(DISTINCT subsidy_program_id) as program_count')
            ->groupBy('beneficiary_id')
            ->having('program_count', '>', 1)
            ->with('beneficiary:id,fname,mname,lname')
            ->get()
            ->map(function ($item) {
                $beneficiary = $item->beneficiary ?? null;
                return [
                    'beneficiary_id' => $item->beneficiary_id,
                    'beneficiary_name' => $beneficiary 
                        ? trim(($beneficiary->fname ?? '') . ' ' . ($beneficiary->mname ?? '') . ' ' . ($beneficiary->lname ?? ''))
                        : 'Unknown',
                    'program_count' => $item->program_count
                ];
            });
    }

    private function getBeneficiaryValueDistribution($period)
    {
        $distribution = ProgramBeneficiary::join('subsidy_programs', 'program_beneficiaries.subsidy_program_id', '=', 'subsidy_programs.id')
            ->join('program_beneficiary_items', 'program_beneficiaries.id', '=', 'program_beneficiary_items.program_beneficiary_id')
            ->where('subsidy_programs.created_at', '>=', Carbon::now()->subDays($period))
            ->selectRaw('
                program_beneficiaries.beneficiary_id,
                SUM(program_beneficiary_items.total_value) as total_received
            ')
            ->groupBy('program_beneficiaries.beneficiary_id')
            ->get();

        $ranges = [
            '0-1000' => 0,
            '1001-5000' => 0,
            '5001-10000' => 0,
            '10001-20000' => 0,
            '20001+' => 0
        ];

        foreach ($distribution as $item) {
            $value = $item->total_received ?? 0;
            if ($value <= 1000) {
                $ranges['0-1000']++;
            } elseif ($value <= 5000) {
                $ranges['1001-5000']++;
            } elseif ($value <= 10000) {
                $ranges['5001-10000']++;
            } elseif ($value <= 20000) {
                $ranges['10001-20000']++;
            } else {
                $ranges['20001+']++;
            }
        }

        return [
            'distribution_by_range' => $ranges,
            'average_value' => $distribution->count() > 0 ? round($distribution->avg('total_received'), 2) : 0,
            'median_value' => $this->calculateMedian($distribution->pluck('total_received')->toArray()),
            'total_beneficiaries' => $distribution->count()
        ];
    }

    private function calculateMedian($values)
    {
        if (empty($values)) {
            return 0;
        }
        
        sort($values);
        $count = count($values);
        $middle = floor($count / 2);
        
        if ($count % 2 == 0) {
            return round(($values[$middle - 1] + $values[$middle]) / 2, 2);
        }
        
        return round($values[$middle], 2);
    }

    private function getTotalInventoryValue()
    {
        return round(Inventory::with('stocks')->get()->sum(function ($inventory) {
            return $inventory->current_stock * ($inventory->unit_value ?? 0);
        }), 2);
    }

    private function getDistributionValueTrends($period)
    {
        return ProgramBeneficiaryItem::join('program_beneficiaries', 'program_beneficiary_items.program_beneficiary_id', '=', 'program_beneficiaries.id')
            ->join('subsidy_programs', 'program_beneficiaries.subsidy_program_id', '=', 'subsidy_programs.id')
            ->where('subsidy_programs.created_at', '>=', Carbon::now()->subDays($period))
            ->where('program_beneficiary_items.status', 'distributed')
            ->selectRaw('DATE(program_beneficiary_items.updated_at) as date, SUM(program_beneficiary_items.total_value) as daily_value')
            ->groupBy('date')
            ->orderBy('date')
            ->get();
    }

    private function getCostPerBeneficiary($period)
    {
        $totalValue = ProgramBeneficiaryItem::join('program_beneficiaries', 'program_beneficiary_items.program_beneficiary_id', '=', 'program_beneficiaries.id')
            ->join('subsidy_programs', 'program_beneficiaries.subsidy_program_id', '=', 'subsidy_programs.id')
            ->where('subsidy_programs.created_at', '>=', Carbon::now()->subDays($period))
            ->where('program_beneficiary_items.status', 'distributed')
            ->sum('program_beneficiary_items.total_value');
        
        $totalBeneficiaries = ProgramBeneficiary::join('subsidy_programs', 'program_beneficiaries.subsidy_program_id', '=', 'subsidy_programs.id')
            ->where('subsidy_programs.created_at', '>=', Carbon::now()->subDays($period))
            ->distinct('program_beneficiaries.beneficiary_id')
            ->count();
        
        return [
            'total_value' => round($totalValue, 2),
            'total_beneficiaries' => $totalBeneficiaries,
            'average_cost' => $totalBeneficiaries > 0 ? round($totalValue / $totalBeneficiaries, 2) : 0
        ];
    }

    private function getBudgetUtilization($period)
    {
        $programs = SubsidyProgram::where('created_at', '>=', Carbon::now()->subDays($period))
            ->with(['beneficiaries.items'])
            ->get();
        
        $totalBudget = $programs->sum('allocated_budget');
        $totalSpent = $programs->sum(function ($program) {
            return $program->beneficiaries->sum(function ($beneficiary) {
                return $beneficiary->items->where('status', 'distributed')->sum('total_value');
            });
        });
        
        return [
            'total_budget' => round($totalBudget, 2),
            'total_spent' => round($totalSpent, 2),
            'remaining_budget' => round($totalBudget - $totalSpent, 2),
            'utilization_rate' => $totalBudget > 0 ? round(($totalSpent / $totalBudget) * 100, 1) : 0
        ];
    }

    private function getValueByCategory($period)
    {
        return ProgramBeneficiaryItem::join('program_beneficiaries', 'program_beneficiary_items.program_beneficiary_id', '=', 'program_beneficiaries.id')
            ->join('subsidy_programs', 'program_beneficiaries.subsidy_program_id', '=', 'subsidy_programs.id')
            ->where('subsidy_programs.created_at', '>=', Carbon::now()->subDays($period))
            ->selectRaw('assistance_type, COUNT(*) as count, SUM(total_value) as total_value')
            ->groupBy('assistance_type')
            ->orderBy('total_value', 'desc')
            ->get()
            ->mapWithKeys(function ($item) {
                return [$item->assistance_type => [
                    'count' => $item->count,
                    'total_value' => round($item->total_value ?? 0, 2)
                ]];
            });
    }

    /**
     * Format period label for display
     */
    private function formatPeriodLabel($period, $groupBy)
    {
        return match($groupBy) {
            'weekly' => 'Week ' . substr($period, -2) . ', ' . substr($period, 0, 4),
            'monthly' => Carbon::createFromFormat('Y-m', $period)->format('F Y'),
            default => Carbon::parse($period)->format('M d, Y')
        };
    }
}