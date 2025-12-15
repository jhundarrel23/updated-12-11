<?php

namespace App\Http\Controllers\Api\Modern;

use App\Http\Controllers\Controller;
use App\Services\ModernApiService;
use App\Models\User;
use App\Models\SubsidyProgram;
use App\Models\CoordinatorBeneficiary;
use App\Models\ProgramBeneficiaryItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/**
 * Modern Profile Controller - Coordinator Version
 * Clean, modern API controller for coordinator profile management
 */
class ModernProfileController extends Controller
{
    /**
     * Get coordinator profile with modern response format
     */
    public function getProfile(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return ModernApiService::unauthorized('User not authenticated');
            }

            // Ensure user is a coordinator
            if ($user->role !== 'coordinator') {
                return ModernApiService::error('Unauthorized access', 403);
            }

            // Load sector relationship
            $user->load(['sector']);

            // Transform profile data
            $profileData = $this->transformProfileData($user);

            return ModernApiService::success(
                $profileData,
                'Profile retrieved successfully',
                200,
                [
                    'role' => $user->role,
                    'last_updated' => $user->updated_at->toISOString()
                ]
            );

        } catch (\Exception $e) {
            return ModernApiService::handleException($e, 'Get Profile');
        }
    }

    /**
     * Update coordinator profile with validation
     */
    public function updateProfile(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return ModernApiService::unauthorized('User not authenticated');
            }

            // Ensure user is a coordinator
            if ($user->role !== 'coordinator') {
                return ModernApiService::error('Unauthorized access', 403);
            }

            // Validate request for coordinator
            $validationRules = [
                'fname' => 'sometimes|string|max:255',
                'mname' => 'sometimes|nullable|string|max:255',
                'lname' => 'sometimes|string|max:255',
                'extension_name' => 'sometimes|nullable|string|max:255',
                'email' => 'sometimes|email|max:255|unique:users,email,' . $user->id,
                'sector_id' => 'sometimes|nullable|exists:sectors,id',
            ];

            $validatedData = ModernApiService::validateRequest($request, $validationRules);

            // Update user profile
            $user->update($validatedData);

            // Reload relationships
            $user->load(['sector']);

            // Transform updated profile data
            $profileData = $this->transformProfileData($user);

            return ModernApiService::success(
                $profileData,
                'Profile updated successfully',
                200,
                [
                    'updated_at' => $user->updated_at->toISOString()
                ]
            );

        } catch (\Exception $e) {
            return ModernApiService::handleException($e, 'Update Profile');
        }
    }

    /**
     * Upload profile avatar
     */
    public function uploadAvatar(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return ModernApiService::unauthorized('User not authenticated');
            }

            $request->validate([
                'avatar' => 'required|image|mimes:jpeg,png,jpg,gif|max:2048'
            ]);

            // Delete old avatar if exists
            if ($user->avatar && Storage::disk('public')->exists($user->avatar)) {
                Storage::disk('public')->delete($user->avatar);
            }

            // Store new avatar
            $avatarPath = $request->file('avatar')->store('avatars', 'public');
            
            // Update user avatar
            $user->update(['avatar' => $avatarPath]);

            return ModernApiService::success(
                [
                    'avatar_url' => asset('storage/' . $avatarPath),
                    'avatar_path' => $avatarPath
                ],
                'Avatar uploaded successfully'
            );

        } catch (\Exception $e) {
            return ModernApiService::handleException($e, 'Upload Avatar');
        }
    }

    /**
     * Get coordinator statistics with caching
     */
    public function getStats(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return ModernApiService::unauthorized('User not authenticated');
            }

            // Ensure user is a coordinator
            if ($user->role !== 'coordinator') {
                return ModernApiService::error('Unauthorized access', 403);
            }

            // Cache stats for 5 minutes
            $cacheKey = "user_stats_{$user->id}_coordinator";
            
            $stats = ModernApiService::cacheResponse($cacheKey, function () use ($user) {
                return $this->calculateCoordinatorStats($user);
            }, 300);

            return ModernApiService::success(
                $stats,
                'Statistics retrieved successfully',
                200,
                [
                    'role' => $user->role,
                    'cached' => true
                ]
            );

        } catch (\Exception $e) {
            return ModernApiService::handleException($e, 'Get Stats');
        }
    }

    /**
     * Transform profile data for coordinator
     */
    private function transformProfileData(User $user): array
    {
        $baseData = [
            'id' => $user->id,
            'fname' => $user->fname,
            'mname' => $user->mname,
            'lname' => $user->lname,
            'extension_name' => $user->extension_name,
            'full_name' => $user->full_name,
            'email' => $user->email,
            'username' => $user->username,
            'role' => $user->role,
            'status' => $user->status,
            'avatar' => $user->avatar ? asset('storage/' . $user->avatar) : null,
            'force_password_reset' => $user->force_password_reset ?? false,
            'created_at' => $user->created_at->toISOString(),
            'updated_at' => $user->updated_at->toISOString(),
        ];

        // Add coordinator-specific data
        $baseData['coordinator_detail'] = [
            'sector_id' => $user->sector_id,
            'sector' => $user->sector ? [
                'id' => $user->sector->id,
                'sector_name' => $user->sector->sector_name,
                'status' => $user->sector->status,
            ] : null,
            'assigned_at' => $user->created_at->toISOString(),
        ];

        return $baseData;
    }

    /**
     * Calculate coordinator statistics
     */
    private function calculateCoordinatorStats(User $user): array
    {
        // Programs created by this coordinator
        $totalPrograms = SubsidyProgram::where('created_by', $user->id)->count();
        
        // Active programs (pending or ongoing, and approved)
        $activePrograms = SubsidyProgram::where('created_by', $user->id)
            ->whereIn('status', ['pending', 'ongoing'])
            ->where('approval_status', 'approved')
            ->count();
        
        // Completed programs
        $completedPrograms = SubsidyProgram::where('created_by', $user->id)
            ->where('status', 'completed')
            ->count();
        
        // Total unique beneficiaries assigned to this coordinator
        $totalBeneficiaries = CoordinatorBeneficiary::where('coordinator_id', $user->id)
            ->distinct('enrollment_id')
            ->count('enrollment_id');
        
        // Total distributions made by this coordinator
        $totalDistributions = ProgramBeneficiaryItem::where('distributed_by', $user->id)
            ->where('status', 'distributed')
            ->count();
        
        // Pending distributions (items assigned to coordinator's programs but not yet distributed)
        $pendingDistributions = ProgramBeneficiaryItem::whereHas('programBeneficiary.subsidyProgram', function($q) use ($user) {
                $q->where('created_by', $user->id);
            })
            ->where('status', 'pending')
            ->count();
        
        // Total value of distributions
        $totalDistributionValue = ProgramBeneficiaryItem::where('distributed_by', $user->id)
            ->where('status', 'distributed')
            ->sum('total_value');
        
        // Recent distribution activity (last 30 days)
        $recentDistributions = ProgramBeneficiaryItem::where('distributed_by', $user->id)
            ->where('status', 'distributed')
            ->where('distributed_at', '>=', now()->subDays(30))
            ->count();

        return [
            'programs' => [
                'total' => $totalPrograms,
                'active' => $activePrograms,
                'completed' => $completedPrograms,
            ],
            'beneficiaries' => [
                'total' => $totalBeneficiaries,
            ],
            'distributions' => [
                'total' => $totalDistributions,
                'pending' => $pendingDistributions,
                'recent_30_days' => $recentDistributions,
                'total_value' => (float) $totalDistributionValue,
            ],
            'performance' => [
                'completion_rate' => $totalPrograms > 0 
                    ? round(($completedPrograms / $totalPrograms) * 100, 2) 
                    : 0,
                'distribution_efficiency' => $totalBeneficiaries > 0 
                    ? round($totalDistributions / $totalBeneficiaries, 2) 
                    : 0,
            ],
        ];
    }
}