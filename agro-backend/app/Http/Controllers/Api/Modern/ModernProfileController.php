<?php

namespace App\Http\Controllers\Api\Modern;

use App\Http\Controllers\Controller;
use App\Services\ModernApiService;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/**
 * Modern Profile Controller
 * Clean, modern API controller with proper error handling and response formatting
 */
class ModernProfileController extends Controller
{
    /**
     * Get user profile with modern response format
     */
    public function getProfile(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return ModernApiService::unauthorized('User not authenticated');
            }

            // Load relationships efficiently
            $user->load(['sector', 'beneficiaryDetail']);

            // Transform profile data based on user role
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
     * Update user profile with validation
     */
    public function updateProfile(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return ModernApiService::unauthorized('User not authenticated');
            }

            // Validate request based on user role
            $validationRules = $this->getValidationRules($user->role);
            $validatedData = ModernApiService::validateRequest($request, $validationRules);

            // Update user profile
            $user->update($validatedData);

            // Load updated relationships
            $user->load(['sector', 'beneficiaryDetail']);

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
     * Get user statistics with caching
     */
    public function getStats(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return ModernApiService::unauthorized('User not authenticated');
            }

            // Cache stats for 5 minutes
            $cacheKey = "user_stats_{$user->id}_{$user->role}";
            
            $stats = ModernApiService::cacheResponse($cacheKey, function () use ($user) {
                return $this->calculateUserStats($user);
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
     * Transform profile data based on user role
     */
    private function transformProfileData(User $user): array
    {
        $baseData = [
            'id' => $user->id,
            'fname' => $user->fname,
            'mname' => $user->mname,
            'lname' => $user->lname,
            'extension_name' => $user->extension_name,
            'email' => $user->email,
            'username' => $user->username,
            'role' => $user->role,
            'status' => $user->status,
            'avatar' => $user->avatar ? asset('storage/' . $user->avatar) : null,
            'force_password_reset' => $user->force_password_reset ?? false,
            'created_at' => $user->created_at->toISOString(),
            'updated_at' => $user->updated_at->toISOString(),
        ];

        // Add role-specific data
        switch ($user->role) {
            case 'beneficiary':
                if ($user->beneficiaryDetail) {
                    $baseData['beneficiary_detail'] = [
                        'rsbsa_number' => $user->beneficiaryDetail->rsbsa_number,
                        'barangay' => $user->beneficiaryDetail->barangay,
                        'municipality' => $user->beneficiaryDetail->municipality,
                        'province' => $user->beneficiaryDetail->province,
                        'region' => $user->beneficiaryDetail->region,
                        'contact_number' => $user->beneficiaryDetail->contact_number,
                        'emergency_contact_number' => $user->beneficiaryDetail->emergency_contact_number,
                        'birth_date' => $user->beneficiaryDetail->birth_date,
                        'place_of_birth' => $user->beneficiaryDetail->place_of_birth,
                        'sex' => $user->beneficiaryDetail->sex,
                        'civil_status' => $user->beneficiaryDetail->civil_status,
                        'highest_education' => $user->beneficiaryDetail->highest_education,
                        'religion' => $user->beneficiaryDetail->religion,
                        'is_pwd' => $user->beneficiaryDetail->is_pwd,
                        'is_association_member' => $user->beneficiaryDetail->is_association_member,
                        'association_name' => $user->beneficiaryDetail->association_name,
                        'is_household_head' => $user->beneficiaryDetail->is_household_head,
                    ];
                }
                break;

            case 'coordinator':
                $baseData['coordinator_detail'] = [
                    'sector_id' => $user->sector_id,
                    'sector' => $user->sector ? [
                        'id' => $user->sector->id,
                        'sector_name' => $user->sector->sector_name
                    ] : null,
                    'full_name' => trim($user->fname . ' ' . ($user->mname ? $user->mname . ' ' : '') . $user->lname . ($user->extension_name ? ' ' . $user->extension_name : '')),
                    'assigned_at' => $user->created_at->toISOString(),
                ];
                break;

            case 'admin':
                $baseData['admin_detail'] = [
                    'is_super_admin' => $user->is_super_admin ?? false,
                    'permissions' => $user->permissions ?? [],
                ];
                break;
        }

        return $baseData;
    }

    /**
     * Get validation rules based on user role
     */
    private function getValidationRules(string $role): array
    {
        $baseRules = [
            'fname' => 'sometimes|string|max:255',
            'mname' => 'sometimes|nullable|string|max:255',
            'lname' => 'sometimes|string|max:255',
            'extension_name' => 'sometimes|nullable|string|max:255',
            'email' => 'sometimes|email|max:255|unique:users,email,' . request()->user()->id,
        ];

        switch ($role) {
            case 'beneficiary':
                return array_merge($baseRules, [
                    'beneficiary_detail.contact_number' => 'sometimes|string|max:20',
                    'beneficiary_detail.emergency_contact_number' => 'sometimes|nullable|string|max:20',
                ]);
            case 'coordinator':
                return array_merge($baseRules, [
                    'sector_id' => 'sometimes|nullable|exists:sectors,id',
                ]);
            default:
                return $baseRules;
        }
    }

    /**
     * Calculate user statistics
     */
    private function calculateUserStats(User $user): array
    {
        $stats = [
            'total_programs' => 0,
            'total_beneficiaries' => 0,
            'total_distributions' => 0,
        ];

        switch ($user->role) {
            case 'coordinator':
                $stats['total_programs'] = \App\Models\SubsidyProgram::where('created_by', $user->id)->count();
                $stats['total_beneficiaries'] = \App\Models\CoordinatorBeneficiary::where('coordinator_id', $user->id)->distinct('enrollment_id')->count();
                $stats['total_distributions'] = \App\Models\ProgramBeneficiaryItem::where('distributed_by', $user->id)->where('status', 'distributed')->count();
                break;

            case 'beneficiary':
                $stats['total_programs'] = \App\Models\ProgramBeneficiary::whereHas('beneficiary', function($q) use ($user) {
                    $q->where('user_id', $user->id);
                })->count();
                $stats['total_beneficiaries'] = 1;
                $stats['total_distributions'] = \App\Models\ProgramBeneficiaryItem::whereHas('programBeneficiary.beneficiary', function($q) use ($user) {
                    $q->where('user_id', $user->id);
                })->where('status', 'distributed')->count();
                break;

            case 'admin':
                $stats['total_programs'] = \App\Models\SubsidyProgram::count();
                $stats['total_beneficiaries'] = \App\Models\BeneficiaryDetail::count();
                $stats['total_distributions'] = \App\Models\ProgramBeneficiaryItem::where('status', 'distributed')->count();
                break;
        }

        return $stats;
    }
}
