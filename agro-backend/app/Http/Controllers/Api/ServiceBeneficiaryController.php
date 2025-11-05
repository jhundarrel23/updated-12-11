<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceBeneficiary;
use App\Models\ServiceEvent;
use App\Models\RsbsaEnrollment;
use App\Models\BeneficiaryDetail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class ServiceBeneficiaryController extends Controller
{
    /**
     * Get all beneficiaries for a service event
     */
    public function index($eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $beneficiaries = ServiceBeneficiary::where('service_event_id', $eventId)
            ->with([
                'enrollment.beneficiaryDetail.user:id,fname,mname,lname,email',
                'enrollment.beneficiaryDetail'
            ])
            ->get();

        return response()->json(['data' => $beneficiaries]);
    }

    /**
     * Add a beneficiary to a service event
     * Allow for pending AND scheduled events (during creation)
     */
    public function store(Request $request, $eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::with('catalog')->findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ Allow adding beneficiaries to pending OR scheduled events
        if (!in_array($event->status, ['pending', 'scheduled'])) {
            return response()->json([
                'error' => 'Can only add beneficiaries to pending or scheduled service events.'
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'service_event_id' => 'sometimes|integer|exists:service_events,id',
            'beneficiary_id'   => 'required|integer',
            'species'          => 'nullable|string|max:100',
            'breed'            => 'nullable|string|max:100',
            'quantity'         => 'required|numeric|min:0.01',
            'remarks'          => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // ✅ CRITICAL FIX: Determine if we need to convert beneficiary_detail_id to enrollment_id
        $beneficiaryIdToUse = $request->beneficiary_id;

        Log::info('ServiceBeneficiary Store - Input', [
            'original_beneficiary_id' => $request->beneficiary_id,
            'event_id' => $eventId
        ]);

        // Try to find in BeneficiaryDetail first
        $beneficiaryDetail = BeneficiaryDetail::find($request->beneficiary_id);
        
        if ($beneficiaryDetail) {
            // This is a beneficiary_detail_id, need to find corresponding enrollment
            Log::info('Found BeneficiaryDetail', ['detail_id' => $beneficiaryDetail->id]);
            
            // ✅ FIXED: Use beneficiary_id column (not beneficiary_detail_id)
            $enrollment = RsbsaEnrollment::where('beneficiary_id', $beneficiaryDetail->id)->first();
            
            if (!$enrollment) {
                Log::error('No enrollment found for beneficiary_detail', ['detail_id' => $beneficiaryDetail->id]);
                return response()->json([
                    'error' => 'No RSBSA enrollment found for this beneficiary. Please ensure the beneficiary has an active enrollment.'
                ], 422);
            }
            
            // Use the enrollment ID instead
            $beneficiaryIdToUse = $enrollment->id;
            Log::info('Converted to enrollment_id', [
                'beneficiary_detail_id' => $beneficiaryDetail->id,
                'enrollment_id' => $beneficiaryIdToUse
            ]);
        } else {
            // Check if it's already an enrollment ID
            $enrollment = RsbsaEnrollment::find($request->beneficiary_id);
            
            if (!$enrollment) {
                Log::error('Beneficiary not found', ['id' => $request->beneficiary_id]);
                return response()->json([
                    'error' => 'Beneficiary not found. Invalid beneficiary_id provided.'
                ], 422);
            }
            
            Log::info('Using enrollment_id directly', ['enrollment_id' => $beneficiaryIdToUse]);
        }

        // Check for duplicates (same beneficiary + species + breed in same event)
        $exists = ServiceBeneficiary::where('service_event_id', $eventId)
            ->where('beneficiary_id', $beneficiaryIdToUse)
            ->where('species', $request->species ?? '')
            ->where('breed', $request->breed ?? '')
            ->exists();

        if ($exists) {
            return response()->json([
                'error' => 'This beneficiary with the same species and breed is already added to this service event'
            ], 422);
        }

        DB::beginTransaction();

        try {
            $beneficiary = ServiceBeneficiary::create([
                'service_event_id' => $eventId,
                'beneficiary_id'   => $beneficiaryIdToUse, // ✅ Use the enrollment ID
                'species'          => $request->species,
                'breed'            => $request->breed,
                'quantity'         => $request->quantity,
                'remarks'          => $request->remarks,
                'status'           => 'pending',
            ]);

            DB::commit();

            Log::info('ServiceBeneficiary created successfully', [
                'id' => $beneficiary->id,
                'beneficiary_id' => $beneficiaryIdToUse
            ]);

            $beneficiary->load([
                'beneficiary.user:id,fname,mname,lname,email'
            ]);

            return response()->json([
                'message' => 'Beneficiary added successfully.',
                'data' => $beneficiary
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to create ServiceBeneficiary', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'error' => 'Failed to add beneficiary',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update a beneficiary record
     * Allow for pending AND scheduled events
     */
    public function update(Request $request, $eventId, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ Allow editing beneficiaries in pending OR scheduled events
        if (!in_array($event->status, ['pending', 'scheduled'])) {
            return response()->json([
                'error' => 'Can only edit beneficiaries in pending or scheduled service events'
            ], 422);
        }

        $beneficiary = ServiceBeneficiary::where('service_event_id', $eventId)
            ->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'species'   => 'nullable|string|max:100',
            'breed'     => 'nullable|string|max:100',
            'quantity'  => 'sometimes|required|numeric|min:0.01',
            'remarks'   => 'nullable|string',
            'status'    => 'sometimes|in:pending,provided,cancelled',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        DB::beginTransaction();

        try {
            $beneficiary->update($request->only([
                'species',
                'breed',
                'quantity',
                'remarks',
                'status'
            ]));

            DB::commit();

            return response()->json([
                'message' => 'Beneficiary updated successfully.',
                'data' => $beneficiary
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to update beneficiary',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove a beneficiary from service event
     * Allow for pending AND scheduled events
     */
    public function destroy($eventId, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ Allow removing beneficiaries from pending OR scheduled events
        if (!in_array($event->status, ['pending', 'scheduled'])) {
            return response()->json([
                'error' => 'Can only remove beneficiaries from pending or scheduled service events'
            ], 422);
        }

        $beneficiary = ServiceBeneficiary::where('service_event_id', $eventId)
            ->findOrFail($id);

        DB::beginTransaction();

        try {
            $beneficiary->delete();
            DB::commit();

            return response()->json([
                'message' => 'Beneficiary removed successfully.'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to remove beneficiary',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Bulk add beneficiaries to service event
     * Allow for pending AND scheduled events
     */
    public function bulkStore(Request $request, $eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ Allow bulk adding beneficiaries to pending OR scheduled events
        if (!in_array($event->status, ['pending', 'scheduled'])) {
            return response()->json([
                'error' => 'Can only add beneficiaries to pending or scheduled service events'
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'beneficiaries' => 'required|array|min:1',
            'beneficiaries.*.beneficiary_id' => 'required|integer',
            'beneficiaries.*.species' => 'nullable|string|max:100',
            'beneficiaries.*.breed' => 'nullable|string|max:100',
            'beneficiaries.*.quantity' => 'required|numeric|min:0.01',
            'beneficiaries.*.remarks' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        DB::beginTransaction();

        try {
            $added = [];
            $skipped = [];
            $errors = [];

            foreach ($request->beneficiaries as $item) {
                // ✅ Convert beneficiary_detail_id to enrollment_id if needed
                $beneficiaryIdToUse = $item['beneficiary_id'];
                
                $beneficiaryDetail = BeneficiaryDetail::find($item['beneficiary_id']);
                
                if ($beneficiaryDetail) {
                    // ✅ FIXED: Use beneficiary_id column (not beneficiary_detail_id)
                    $enrollment = RsbsaEnrollment::where('beneficiary_id', $beneficiaryDetail->id)->first();
                    
                    if (!$enrollment) {
                        $errors[] = "No enrollment found for beneficiary ID {$item['beneficiary_id']}";
                        continue;
                    }
                    
                    $beneficiaryIdToUse = $enrollment->id;
                } else {
                    $enrollment = RsbsaEnrollment::find($item['beneficiary_id']);
                    
                    if (!$enrollment) {
                        $errors[] = "Beneficiary ID {$item['beneficiary_id']} not found";
                        continue;
                    }
                }

                // Check if already exists
                $exists = ServiceBeneficiary::where('service_event_id', $eventId)
                    ->where('beneficiary_id', $beneficiaryIdToUse)
                    ->where('species', $item['species'] ?? '')
                    ->where('breed', $item['breed'] ?? '')
                    ->exists();

                if ($exists) {
                    $skipped[] = $beneficiaryIdToUse;
                    continue;
                }

                $beneficiary = ServiceBeneficiary::create([
                    'service_event_id' => $eventId,
                    'beneficiary_id'   => $beneficiaryIdToUse,
                    'species'          => $item['species'] ?? null,
                    'breed'            => $item['breed'] ?? null,
                    'quantity'         => $item['quantity'],
                    'remarks'          => $item['remarks'] ?? null,
                    'status'           => 'pending',
                ]);

                $added[] = $beneficiary->id;
            }

            DB::commit();

            $response = [
                'message' => count($added) . ' beneficiaries added successfully.',
                'added_count' => count($added),
                'skipped_count' => count($skipped),
                'added_ids' => $added,
                'skipped_ids' => $skipped,
            ];

            if (count($errors) > 0) {
                $response['errors'] = $errors;
            }

            return response()->json($response, 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Bulk store failed', ['error' => $e->getMessage()]);
            return response()->json([
                'error' => 'Failed to add beneficiaries',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mark beneficiary as provided
     * Allow for scheduled/completed events
     */
    public function markAsProvided(Request $request, $eventId, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ Allow for scheduled/completed events (service delivery)
        if (!in_array($event->status, ['scheduled', 'completed', 'ongoing'])) {
            return response()->json([
                'error' => 'Can only mark beneficiaries as provided in active events'
            ], 422);
        }

        $beneficiary = ServiceBeneficiary::where('service_event_id', $eventId)
            ->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'remarks' => 'nullable|string|max:500'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $updateData = ['status' => 'provided'];
        
        if ($request->has('remarks') && !empty($request->remarks)) {
            $existingRemarks = $beneficiary->remarks;
            if ($existingRemarks) {
                $updateData['remarks'] = $existingRemarks . "\n\nPROVIDED: " . $request->remarks;
            } else {
                $updateData['remarks'] = $request->remarks;
            }
        }

        $beneficiary->update($updateData);

        return response()->json([
            'message' => 'Beneficiary marked as provided.',
            'data' => $beneficiary
        ]);
    }

    /**
     * Mark beneficiary as cancelled
     * Allow for scheduled/completed events
     */
    public function markAsCancelled(Request $request, $eventId, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $beneficiary = ServiceBeneficiary::where('service_event_id', $eventId)
            ->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'cancellation_reason' => 'required|string|max:500'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $beneficiary->update([
            'status' => 'cancelled',
            'remarks' => ($beneficiary->remarks ? $beneficiary->remarks . "\n\n" : '') 
                . "CANCELLED: " . $request->cancellation_reason
        ]);

        return response()->json([
            'message' => 'Beneficiary marked as cancelled.',
            'data' => $beneficiary
        ]);
    }

    /**
     * Get beneficiary statistics for an event
     */
    public function statistics($eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $stats = [
            'total' => $event->beneficiaries()->count(),
            'pending' => $event->beneficiaries()->where('status', 'pending')->count(),
            'provided' => $event->beneficiaries()->where('status', 'provided')->count(),
            'cancelled' => $event->beneficiaries()->where('status', 'cancelled')->count(),
            'total_quantity' => $event->beneficiaries()->sum('quantity'),
            'by_species' => $event->beneficiaries()
                ->select('species', DB::raw('COUNT(*) as count'), DB::raw('SUM(quantity) as total_quantity'))
                ->groupBy('species')
                ->get(),
            'by_breed' => $event->beneficiaries()
                ->select('species', 'breed', DB::raw('COUNT(*) as count'), DB::raw('SUM(quantity) as total_quantity'))
                ->whereNotNull('breed')
                ->groupBy(['species', 'breed'])
                ->get(),
        ];

        return response()->json($stats);
    }
}