<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use App\Models\RsbsaEnrollment;
use App\Models\CoordinatorBeneficiary;
use App\Models\SubsidyProgram;
use App\Models\User;

class NotificationController extends Controller
{
    /**
     * Get notifications for the authenticated user.
     */
    public function index(Request $request)
    {
        try {
            $user = Auth::user();
            $userRole = $user->role;
            
            // Use cache to prevent excessive database queries
            // Cache for 2 minutes to reduce load
            $cacheKey = "notifications_user_{$user->id}_role_{$userRole}";
            
            $notifications = Cache::remember($cacheKey, 120, function() use ($user, $userRole) {
                return $this->generateDynamicNotifications($user, $userRole);
            });
            
            return response()->json([
                'success' => true,
                'data' => $notifications,
                'total_count' => count($notifications),
                'unread_count' => count(array_filter($notifications, fn($n) => $n['unread']))
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error fetching notifications: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching notifications',
                'data' => []
            ], 500);
        }
    }

    /**
     * Generate dynamic notifications based on user data.
     */
    private function generateDynamicNotifications($user, $userRole)
    {
        $notifications = [];
        
        try {
            if ($userRole === 'admin') {
                // Admin notifications for program management
                $pendingPrograms = $this->getPendingProgramsCount();
                if ($pendingPrograms > 0) {
                    $notifications[] = [
                        'id' => 'pending_programs',
                        'type' => 'program_submitted',
                        'title' => 'Programs Pending Approval',
                        'message' => "You have {$pendingPrograms} program(s) waiting for approval",
                        'timestamp' => now()->toISOString(),
                        'unread' => true,
                        'priority' => 'high',
                        'data' => [
                            'pending_count' => $pendingPrograms,
                            'action_required' => 'approval'
                        ]
                    ];
                }
                
                // Admin notifications for enrollment management
                $pendingEnrollments = $this->getPendingEnrollmentsCount();
                if ($pendingEnrollments > 0) {
                    $notifications[] = [
                        'id' => 'pending_enrollments',
                        'type' => 'enrollment_pending',
                        'title' => 'Enrollments Pending Review',
                        'message' => "You have {$pendingEnrollments} enrollment(s) waiting for review",
                        'timestamp' => now()->toISOString(),
                        'unread' => true,
                        'priority' => 'high',
                        'data' => [
                            'pending_count' => $pendingEnrollments,
                            'action_required' => 'review'
                        ]
                    ];
                }
                
            } elseif ($userRole === 'coordinator') {
          
                // Get available beneficiaries count
                $availableBeneficiaries = $this->getAvailableBeneficiariesCount($user);
                if ($availableBeneficiaries > 0) {
                    $sectorName = $user->sector->sector_name ?? 'Unknown Sector';
                    $isRBO = ($user->sector_id == 6); // RBO sector ID
                    
                    $categoryName = 'All Categories';
                    if (!$isRBO) {
                        $category = DB::table('commodity_categories')
                            ->join('commodities', 'commodity_categories.id', '=', 'commodities.category_id')
                            ->where('commodities.sector_id', $user->sector_id)
                            ->select('commodity_categories.category_name')
                            ->first();
                        $categoryName = $category->category_name ?? 'Your Category';
                    }
                    
                    // Use stable ID based on user to prevent duplicates
                    $notifications[] = [
                        'id' => "available_beneficiaries_{$user->id}",
                        'type' => 'beneficiary_available',
                        'title' => 'New Beneficiaries Available',
                        'message' => "You have {$availableBeneficiaries} new beneficiaries available for assignment in {$sectorName}" . 
                                    (!$isRBO ? " ({$categoryName})" : ''),
                        'timestamp' => now()->toISOString(),
                        'unread' => true,
                        'priority' => 'medium',
                        'data' => [
                            'available_count' => $availableBeneficiaries,
                            'sector_name' => $sectorName,
                            'category_name' => $categoryName,
                            'is_rbo' => $isRBO
                        ]
                    ];
                }
                
                // Only show recent assignments if they happened in the last 2 hours
                $recentAssignments = $this->getRecentBeneficiaryAssignments($user, 2);
                if ($recentAssignments > 0) {
                    $notifications[] = [
                        'id' => "recent_assignments_{$user->id}",
                        'type' => 'beneficiary_assigned',
                        'title' => 'Recent Beneficiary Assignments',
                        'message' => "You have assigned {$recentAssignments} beneficiaries in the last 2 hours",
                        'timestamp' => now()->toISOString(),
                        'unread' => true,
                        'priority' => 'medium',
                        'data' => [
                            'assigned_count' => $recentAssignments,
                            'timeframe' => '2 hours'
                        ]
                    ];
                }
            }
        } catch (\Exception $e) {
            Log::error('Error generating notifications: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
        }
        
        return $notifications;
    }

    /**
     * Get count of available beneficiaries for the coordinator.
     */
    private function getAvailableBeneficiariesCount($user)
    {
        try {
            $coordinatorId = $user->id;
            $coordinatorSectorId = $user->sector_id;
            $isRBO = ($coordinatorSectorId == 6);
            
            // Cache this query for 2 minutes
            $cacheKey = "available_beneficiaries_coordinator_{$coordinatorId}";
            
            return Cache::remember($cacheKey, 120, function() use ($coordinatorId, $coordinatorSectorId, $isRBO) {
                $query = RsbsaEnrollment::where('application_status', 'approved')
                    ->whereDoesntHave('coordinatorBeneficiaries', function($q) use ($coordinatorId) {
                        $q->where('coordinator_id', $coordinatorId);
                    });
                
                if (!$isRBO) {
                    $coordinatorCategoryId = DB::table('commodities')
                        ->where('sector_id', $coordinatorSectorId)
                        ->value('category_id');
                    
                    if ($coordinatorCategoryId) {
                        $query->whereHas('beneficiaryDetail.farmProfiles.farmParcels.commodities', function($q) use ($coordinatorCategoryId) {
                            $q->where('category_id', $coordinatorCategoryId);
                        });
                    }
                }
                
                return $query->count();
            });
            
        } catch (\Exception $e) {
            Log::error('Error getting available beneficiaries count: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return 0;
        }
    }

    /**
     * Get count of recent beneficiary assignments.
     */
    private function getRecentBeneficiaryAssignments($user, $hours = 2)
    {
        try {
            $cacheKey = "recent_assignments_coordinator_{$user->id}_{$hours}h";
            
            return Cache::remember($cacheKey, 120, function() use ($user, $hours) {
                return CoordinatorBeneficiary::where('coordinator_id', $user->id)
                    ->where('created_at', '>=', now()->subHours($hours))
                    ->count();
            });
                
        } catch (\Exception $e) {
            Log::error('Error getting recent assignments count: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return 0;
        }
    }

    /**
     * Get count of pending programs for admin.
     */
    private function getPendingProgramsCount()
    {
        try {
            return Cache::remember('pending_programs_count', 120, function() {
                return SubsidyProgram::where('approval_status', 'pending')->count();
            });
                
        } catch (\Exception $e) {
            Log::error('Error getting pending programs count: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return 0;
        }
    }

    /**
     * Get count of pending enrollments for admin.
     */
    private function getPendingEnrollmentsCount()
    {
        try {
            return Cache::remember('pending_enrollments_count', 120, function() {
                return RsbsaEnrollment::where('application_status', 'pending')->count();
            });
                
        } catch (\Exception $e) {
            Log::error('Error getting pending enrollments count: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return 0;
        }
    }

    /**
     * Get count of new coordinator registrations for admin.
     */
    private function getNewCoordinatorsCount()
    {
        try {
            return Cache::remember('new_coordinators_count', 120, function() {
                return User::where('role', 'coordinator')
                    ->where('created_at', '>=', now()->subDays(7))
                    ->count();
            });
                
        } catch (\Exception $e) {
            Log::error('Error getting new coordinators count: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return 0;
        }
    }

    /**
     * Get unread count for the authenticated user.
     */
    public function unreadCount()
    {
        try {
            $user = Auth::user();
            
            $cacheKey = "notifications_unread_user_{$user->id}";
            
            $unreadCount = Cache::remember($cacheKey, 120, function() use ($user) {
                $notifications = $this->generateDynamicNotifications($user, $user->role);
                return count(array_filter($notifications, fn($n) => $n['unread']));
            });
            
            return response()->json([
                'success' => true,
                'unread_count' => $unreadCount
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error getting unread count: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return response()->json([
                'success' => false,
                'unread_count' => 0
            ], 500);
        }
    }

    /**
     * Mark notification as read (for localStorage sync).
     */
    public function markAsRead(Request $request, $id)
    {
        try {
            // Since we're using localStorage, this is mainly for API consistency
            // Clear the cache so fresh data is fetched next time
            $user = Auth::user();
            Cache::forget("notifications_user_{$user->id}_role_{$user->role}");
            Cache::forget("notifications_unread_user_{$user->id}");
            
            return response()->json([
                'success' => true,
                'message' => 'Notification marked as read'
            ]);
        } catch (\Exception $e) {
            Log::error('Error marking notification as read: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error marking notification as read'
            ], 500);
        }
    }

    /**
     * Mark all notifications as read.
     */
    public function markAllAsRead()
    {
        try {
            // Since we're using localStorage, this is mainly for API consistency
            // Clear the cache so fresh data is fetched next time
            $user = Auth::user();
            Cache::forget("notifications_user_{$user->id}_role_{$user->role}");
            Cache::forget("notifications_unread_user_{$user->id}");
            
            return response()->json([
                'success' => true,
                'message' => 'All notifications marked as read'
            ]);
        } catch (\Exception $e) {
            Log::error('Error marking all notifications as read: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error marking all notifications as read'
            ], 500);
        }
    }
    
    /**
     * Clear notification cache (useful after data changes).
     * Call this after creating/updating/deleting enrollments, programs, etc.
     */
    public function clearCache()
    {
        try {
            $user = Auth::user();
            
            // Clear user-specific caches
            Cache::forget("notifications_user_{$user->id}_role_{$user->role}");
            Cache::forget("notifications_unread_user_{$user->id}");
            Cache::forget("available_beneficiaries_coordinator_{$user->id}");
            Cache::forget("recent_assignments_coordinator_{$user->id}_2h");
            
            // Clear global caches
            Cache::forget('pending_programs_count');
            Cache::forget('pending_enrollments_count');
            Cache::forget('new_coordinators_count');
            
            return response()->json([
                'success' => true,
                'message' => 'Notification cache cleared successfully'
            ]);
        } catch (\Exception $e) {
            Log::error('Error clearing notification cache: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error clearing notification cache'
            ], 500);
        }
    }
}