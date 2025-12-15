<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BeneficiaryDetail;
use App\Models\RsbsaEnrollment;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class RsbsaEnrollmentController extends Controller
{
    public function __construct(
        private readonly NotificationService $notificationService
    ) {
    }

    // Barangay code mapping for Opol, Misamis Oriental
    private const BARANGAY_CODES = [
        'AWANG' => '001',
        'BAGOCBOC' => '002',
        'BARRA' => '003',
        'BONBON' => '004',
        'CAUYONAN' => '005',
        'IGPIT' => '006',
        'LIMONDA' => '007',
        'LUYONGBONBON' => '008',
        'MALANANG' => '009',
        'NANGCAON' => '010',
        'PATAG' => '011',
        'POBLACION' => '012',
        'TABOC' => '013',
        'TINGALAN' => '014',
    ];

    /**
     * Generate barangay-based reference code
     * Format: 10-43-21-XXX-YYYYYY
     * Example: 10-43-21-001-000001
     * 
     * This method ensures uniqueness by checking existing codes and retrying if needed
     */
    private function generateReferenceCode($beneficiaryId, $excludeEnrollmentId = null)
    {
        $beneficiary = BeneficiaryDetail::findOrFail($beneficiaryId);
        
        // Normalize barangay name: uppercase and remove all spaces
        $barangayName = strtoupper(trim($beneficiary->barangay ?? ''));
        $barangayName = preg_replace('/\s+/', '', $barangayName);
        
        // Get barangay code
        $barangayCode = self::BARANGAY_CODES[$barangayName] ?? '999';
        
        // Debug log if barangay not found
        if ($barangayCode === '999') {
            Log::warning('Barangay code not found', [
                'original' => $beneficiary->barangay,
                'normalized' => $barangayName,
                'available_codes' => array_keys(self::BARANGAY_CODES)
            ]);
        }

        // Get the maximum sequence number for this barangay (excluding rejected/cancelled if needed)
        $maxSequence = DB::table('rsbsa_enrollments')
            ->join('beneficiary_details', 'rsbsa_enrollments.beneficiary_id', '=', 'beneficiary_details.id')
            ->whereRaw('UPPER(REPLACE(beneficiary_details.barangay, " ", "")) = ?', [$barangayName])
            ->when($excludeEnrollmentId, function ($query) use ($excludeEnrollmentId) {
                return $query->where('rsbsa_enrollments.id', '!=', $excludeEnrollmentId);
            })
            ->max(DB::raw("CAST(SUBSTRING_INDEX(rsbsa_enrollments.application_reference_code, '-', -1) AS UNSIGNED)"));

        // Start from max sequence + 1, or 1 if no enrollments exist
        $sequence = ($maxSequence ?? 0) + 1;

        // Generate code and check for uniqueness (retry up to 10 times if conflict)
        $maxRetries = 10;
        $retryCount = 0;
        
        while ($retryCount < $maxRetries) {
            $referenceCode = sprintf(
                '10-43-21-%s-%06d',
                $barangayCode,
                $sequence
            );

            // Check if this code already exists
            $exists = RsbsaEnrollment::where('application_reference_code', $referenceCode)
                ->when($excludeEnrollmentId, function ($query) use ($excludeEnrollmentId) {
                    return $query->where('id', '!=', $excludeEnrollmentId);
                })
                ->exists();

            if (!$exists) {
                return $referenceCode;
            }

            // If code exists, increment sequence and try again
            $sequence++;
            $retryCount++;
            
            Log::warning('Reference code conflict detected, retrying', [
                'reference_code' => $referenceCode,
                'retry_count' => $retryCount,
                'new_sequence' => $sequence
            ]);
        }

        // If we've exhausted retries, throw an error
        throw new \Exception('Unable to generate unique reference code after ' . $maxRetries . ' attempts');
    }

    /**
     * Store a newly created enrollment.
     */
    public function store(Request $request): JsonResponse
    {
        DB::beginTransaction();
        
        try {
            $payload = $request->all();
            
            // Set defaults
            $payload['enrollment_year'] = $payload['enrollment_year'] ?? intval(date('Y'));
            $payload['enrollment_type'] = $payload['enrollment_type'] ?? 'new';
            $payload['application_status'] = $payload['application_status'] ?? 'pending';

            $validator = Validator::make($payload, [
                'user_id' => 'required|exists:users,id',
                'beneficiary_id' => 'required|exists:beneficiary_details,id',
                'farm_profile_id' => 'required|exists:farm_profiles,id',
                'enrollment_year' => 'required|integer|min:2020|max:' . (date('Y') + 1),
                'enrollment_type' => 'required|in:new,renewal,update',
                'application_status' => 'required|in:pending,approved,rejected,cancelled',
            ]);

            if ($validator->fails()) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $data = $validator->validated();

            // ✅ FIX: Check if there's an existing rejected enrollment for the same beneficiary and year
            // If found, we'll create a new enrollment with a unique reference code
            $existingRejected = RsbsaEnrollment::where('beneficiary_id', $data['beneficiary_id'])
                ->where('enrollment_year', $data['enrollment_year'])
                ->where('application_status', 'rejected')
                ->latest('id')
                ->first();

            if ($existingRejected) {
                Log::info('Found existing rejected enrollment for beneficiary reapplication', [
                    'existing_enrollment_id' => $existingRejected->id,
                    'beneficiary_id' => $data['beneficiary_id'],
                    'enrollment_year' => $data['enrollment_year'],
                    'existing_reference_code' => $existingRejected->application_reference_code
                ]);
            }

            // Generate unique barangay-based reference code
            // Pass null as excludeEnrollmentId since this is a new enrollment
            $data['application_reference_code'] = $this->generateReferenceCode($data['beneficiary_id']);

            // Set status timestamps
            if (($data['application_status'] ?? null) === 'approved') {
                $data['approved_at'] = now();
            }
            if (($data['application_status'] ?? null) === 'rejected') {
                $data['rejected_at'] = now();
            }

            // Set submitted_at timestamp
            $data['submitted_at'] = now();

            $enrollment = RsbsaEnrollment::create($data)->load(['user', 'beneficiaryDetail', 'farmProfile']);

            DB::commit();

            // ✅ Notify coordinators (pass null to notify all coordinators since beneficiaries don't have sector_id)
            // Beneficiaries don't have sector_id, so we notify all coordinators
            $sectorId = $enrollment->user?->sector_id ?? null;
            
            Log::info('Notifying coordinators about new enrollment', [
                'enrollment_id' => $enrollment->id,
                'application_reference_code' => $enrollment->application_reference_code,
                'beneficiary_id' => $enrollment->beneficiary_id,
                'user_id' => $enrollment->user_id,
                'sector_id' => $sectorId,
                'barangay' => $enrollment->beneficiaryDetail?->barangay,
            ]);

            try {
                $this->notificationService->notifyCoordinators(
                    $sectorId, // null = notify all coordinators
                    'rsbsa_submitted',
                    'New RSBSA Enrollment Submitted',
                    sprintf(
                        '%s submitted application %s and needs interview scheduling.',
                        $this->formatUserName($enrollment->user?->fname, $enrollment->user?->lname),
                        $enrollment->application_reference_code
                    ),
                    [
                        'enrollment_id' => $enrollment->id,
                        'beneficiary_id' => $enrollment->beneficiary_id,
                        'application_reference_code' => $enrollment->application_reference_code,
                        'barangay' => $enrollment->beneficiaryDetail?->barangay,
                    ],
                    '/coordinator/interviews'
                );
                
                Log::info('Successfully notified coordinators about enrollment', [
                    'enrollment_id' => $enrollment->id,
                ]);
            } catch (\Throwable $e) {
                // Log but don't fail the enrollment creation if notification fails
                Log::error('Failed to notify coordinators about enrollment', [
                    'enrollment_id' => $enrollment->id,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString(),
                ]);
            }

            return response()->json([
                'success' => true,
                'data' => $enrollment,
                'message' => 'RSBSA enrollment created successfully'
            ], 201);

        } catch (\Illuminate\Database\QueryException $e) {
            DB::rollBack();
            
            // Check if it's a unique constraint violation
            if ($e->getCode() == 23000 || str_contains($e->getMessage(), 'Duplicate entry')) {
                // Ensure we have validated data before retrying
                if (!isset($data) || !isset($data['beneficiary_id'])) {
                    Log::error('Cannot retry: validated data not available', [
                        'error' => $e->getMessage()
                    ]);
                    return response()->json([
                        'success' => false,
                        'message' => 'Failed to create RSBSA enrollment due to reference code conflict. Please try again.',
                        'error' => 'Reference code conflict detected but unable to retry'
                    ], 500);
                }
                
                Log::error('Duplicate reference code detected, attempting to regenerate', [
                    'error' => $e->getMessage(),
                    'beneficiary_id' => $data['beneficiary_id'] ?? null
                ]);
                
                // Retry with a new reference code
                try {
                    DB::beginTransaction();
                    
                    // Regenerate reference code
                    $data['application_reference_code'] = $this->generateReferenceCode($data['beneficiary_id']);
                    // Ensure submitted_at is set
                    if (!isset($data['submitted_at'])) {
                        $data['submitted_at'] = now();
                    }
                    
                    $enrollment = RsbsaEnrollment::create($data)->load(['user', 'beneficiaryDetail', 'farmProfile']);
                    
                    DB::commit();
                    
                    // Continue with notification logic (reuse the notification code below)
                    $sectorId = $enrollment->user?->sector_id ?? null;
                    
                    try {
                        $this->notificationService->notifyCoordinators(
                            $sectorId,
                            'rsbsa_submitted',
                            'New RSBSA Enrollment Submitted',
                            sprintf(
                                '%s submitted application %s and needs interview scheduling.',
                                $this->formatUserName($enrollment->user?->fname, $enrollment->user?->lname),
                                $enrollment->application_reference_code
                            ),
                            [
                                'enrollment_id' => $enrollment->id,
                                'beneficiary_id' => $enrollment->beneficiary_id,
                                'application_reference_code' => $enrollment->application_reference_code,
                                'barangay' => $enrollment->beneficiaryDetail?->barangay,
                            ],
                            '/coordinator/interviews'
                        );
                    } catch (\Throwable $notifError) {
                        Log::error('Failed to notify coordinators about enrollment', [
                            'enrollment_id' => $enrollment->id,
                            'error' => $notifError->getMessage(),
                        ]);
                    }
                    
                    return response()->json([
                        'success' => true,
                        'data' => $enrollment,
                        'message' => 'RSBSA enrollment created successfully (retry after conflict)'
                    ], 201);
                } catch (\Exception $retryError) {
                    DB::rollBack();
                    Log::error('Error retrying enrollment creation after conflict: ' . $retryError->getMessage());
                    
                    return response()->json([
                        'success' => false,
                        'message' => 'Failed to create RSBSA enrollment due to reference code conflict. Please try again.',
                        'error' => $retryError->getMessage()
                    ], 500);
                }
            }
            
            Log::error('Database error creating RSBSA enrollment: ' . $e->getMessage(), [
                'exception' => $e,
                'request' => $request->all()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to create RSBSA enrollment',
                'error' => $e->getMessage()
            ], 500);
        } catch (\Exception $e) {
            DB::rollBack();
            
            Log::error('Error creating RSBSA enrollment: ' . $e->getMessage(), [
                'exception' => $e,
                'request' => $request->all()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to create RSBSA enrollment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update an existing enrollment.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        try {
            $enrollment = RsbsaEnrollment::findOrFail($id);

            // Prevent editing if not pending
            if ($enrollment->application_status !== 'pending') {
                return response()->json([
                    'success' => false,
                    'message' => 'This enrollment is locked and cannot be updated.'
                ], 403);
            }

            $payload = $request->all();
            $payload['enrollment_year'] = $payload['enrollment_year'] ?? intval(date('Y'));

            $validator = Validator::make($payload, [
                'beneficiary_id' => 'sometimes|required|exists:beneficiary_details,id',
                'farm_profile_id' => 'sometimes|required|exists:farm_profiles,id',
                'enrollment_year' => 'required|integer|min:2020|max:' . (date('Y') + 1),
                'enrollment_type' => 'sometimes|required|in:new,renewal,update',
                'application_status' => 'sometimes|required|in:pending,approved,rejected,cancelled',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $data = $validator->validated();

            // Handle timestamps if status is updated
            if (($data['application_status'] ?? null) === 'approved') {
                $data['approved_at'] = now();
            }
            if (($data['application_status'] ?? null) === 'rejected') {
                $data['rejected_at'] = now();
            }

            $enrollment->update($data);

            return response()->json([
                'success' => true,
                'data' => $enrollment->fresh()->load(['user', 'beneficiaryDetail', 'farmProfile']),
                'message' => 'RSBSA enrollment updated successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Error updating RSBSA enrollment: ' . $e->getMessage(), [
                'exception' => $e,
                'id' => $id,
                'request' => $request->all()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to update RSBSA enrollment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get enrollment by user ID (latest).
     */
    public function getByUserId(string $userId): JsonResponse
    {
        try {
            $enrollment = RsbsaEnrollment::with([
                'user',
                'beneficiaryDetail.beneficiaryLivelihoods.livelihoodCategory',
                'beneficiaryDetail.beneficiaryLivelihoods.farmerActivity',
                'beneficiaryDetail.beneficiaryLivelihoods.fisherfolkActivity',
                'beneficiaryDetail.beneficiaryLivelihoods.farmworkerActivity',
                'beneficiaryDetail.beneficiaryLivelihoods.agriYouthActivity',
                'farmProfile.farmParcels.commodities'
            ])->where('user_id', $userId)->latest()->first();

            if (!$enrollment) {
                return response()->json([
                    'success' => false,
                    'message' => 'No enrollment found for this user'
                ], 404);
            }

            return response()->json([
                'success' => true,
                'data' => $enrollment,
                'message' => 'Enrollment retrieved successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching enrollment by user ID: ' . $e->getMessage(), [
                'exception' => $e,
                'user_id' => $userId
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch enrollment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get reference number for a user's latest enrollment.
     */
    public function getReferenceNumber(string $userId): JsonResponse
    {
        try {
            $enrollment = RsbsaEnrollment::where('user_id', $userId)
                ->whereNotNull('application_reference_code')
                ->latest('id')
                ->first();

            if (!$enrollment) {
                return response()->json([
                    'success' => false,
                    'message' => 'No enrollment with reference number found for this user',
                    'reference_number' => null
                ], 404);
            }

            return response()->json([
                'success' => true,
                'reference_number' => $enrollment->application_reference_code,
                'application_status' => $enrollment->application_status,
                'enrollment_year' => $enrollment->enrollment_year,
                'created_at' => $enrollment->created_at,
                'message' => 'Reference number retrieved successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching reference number: ' . $e->getMessage(), [
                'exception' => $e,
                'user_id' => $userId
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch reference number',
                'error' => $e->getMessage(),
                'reference_number' => null
            ], 500);
        }
    }

    /**
     * Check if user already has submitted enrollment (pending or approved).
     */
    public function application_status(string $userId): JsonResponse
    {
        try {
            $enrollment = RsbsaEnrollment::where('user_id', $userId)
                ->latest('id')
                ->first();

            $status = $enrollment?->application_status;
            $hasActive = in_array($status, ['pending', 'approved'], true);

            return response()->json([
                'success' => true,
                'has_active_enrollment' => $hasActive,
                'status' => $status,
                'message' => $enrollment
                    ? match ($status) {
                        'pending' => 'Application is under review.',
                        'approved' => 'Application approved.',
                        'rejected' => 'Application was rejected.',
                        'cancelled' => 'Application was cancelled.',
                        default => 'Unknown application status.'
                    }
                    : 'User can submit a new enrollment.',
                'reference_number' => $enrollment?->application_reference_code,
            ]);
        } catch (\Throwable $e) {
            Log::error('Error checking active enrollment: ' . $e->getMessage(), [
                'exception' => $e,
                'user_id' => $userId,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to check enrollment status',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Cancel a pending enrollment by the beneficiary.
     */
    public function cancel(Request $request, int $id): JsonResponse
    {
        try {
            $user = auth()->user();
            $enrollment = RsbsaEnrollment::findOrFail($id);

            if ($enrollment->user_id !== $user->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'You are not authorized to cancel this enrollment.'
                ], 403);
            }

            if ($enrollment->application_status !== 'pending') {
                return response()->json([
                    'success' => false,
                    'message' => 'Only pending applications can be cancelled.'
                ], 400);
            }

            $enrollment->application_status = 'cancelled';
            $enrollment->save();

            return response()->json([
                'success' => true,
                'message' => 'Enrollment cancelled successfully.',
                'data' => $enrollment
            ]);
        } catch (\Throwable $e) {
            Log::error('Error cancelling enrollment: ' . $e->getMessage(), [
                'exception' => $e,
                'id' => $id,
                'request' => $request->all()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to cancel enrollment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get barangay statistics (for admin dashboard)
     */
    public function getBarangayStatistics(): JsonResponse
    {
        try {
            $stats = [];

            foreach (self::BARANGAY_CODES as $barangay => $code) {
                $count = DB::table('rsbsa_enrollments')
                    ->join('beneficiary_details', 'rsbsa_enrollments.beneficiary_id', '=', 'beneficiary_details.id')
                    ->whereRaw('UPPER(REPLACE(beneficiary_details.barangay, " ", "")) = ?', [$barangay])
                    ->count();

                $stats[] = [
                    'barangay' => $barangay,
                    'code' => $code,
                    'reference_prefix' => "10-43-21-{$code}",
                    'enrollment_count' => $count,
                    'next_sequence' => str_pad($count + 1, 6, '0', STR_PAD_LEFT)
                ];
            }

            return response()->json([
                'success' => true,
                'data' => $stats,
                'total_barangays' => count($stats),
                'total_enrollments' => array_sum(array_column($stats, 'enrollment_count'))
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error fetching statistics: ' . $e->getMessage()
            ], 500);
        }
    }

    private function formatUserName(?string $firstName, ?string $lastName): string
    {
        return trim(sprintf('%s %s', $firstName ?? '', $lastName ?? '')) ?: 'Beneficiary';
    }
}