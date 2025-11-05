<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceEvent;
use App\Models\ServiceCatalog;
use App\Models\ServiceBeneficiary;
use App\Models\ServiceAggregate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ServiceEventController extends Controller
{
    /**
     * Display a listing of service events with filters
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        $query = ServiceEvent::with([
            'catalog.sector',
            'coordinator:id,fname,mname,lname,email',
            // ✅ FIXED: Changed beneficiary.user to enrollment.beneficiaryDetail.user
            'beneficiaries' => function($q) {
                $q->with('enrollment.beneficiaryDetail.user:id,fname,mname,lname,email');
            },
            'serviceAggregates' => function($q) {
                $q->with('serviceCatalog.sector');
            },
            'stocks' => function($q) {
                $q->with('inventory:id,item_name,unit,description')
                  ->withPivot('id', 'quantity_used', 'remarks', 'created_at');
            }
        ]);

        // Role-based filtering
        if ($user && $user->role !== 'admin') {
            $query->where('coordinator_id', $user->id);
        }

        // Filters
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('service_catalog_id')) {
            $query->where('service_catalog_id', $request->service_catalog_id);
        }

        if ($request->has('barangay')) {
            $query->where('barangay', $request->barangay);
        }

        if ($request->has('date_from') && $request->has('date_to')) {
            $query->whereBetween('service_date', [
                $request->date_from,
                $request->date_to
            ]);
        }

        if ($request->has('search')) {
            $query->where(function($q) use ($request) {
                $q->where('barangay', 'like', "%{$request->search}%")
                  ->orWhereHas('catalog', function($sq) use ($request) {
                      $sq->where('name', 'like', "%{$request->search}%");
                  });
            });
        }

        // Sorting
        $sortBy = $request->input('sort_by', 'service_date');
        $sortOrder = $request->input('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $perPage = $request->input('per_page', 15);
        $events = $query->paginate($perPage);

        // Transform the data to include counts and better structure
        $events->getCollection()->transform(function ($event) {
            $event->beneficiaries_count = $event->beneficiaries->count();
            $event->walk_ins_count = $event->serviceAggregates->count();
            $event->stocks_count = $event->stocks->count();
            $event->total_beneficiary_quantity = $event->beneficiaries->sum('quantity');
            $event->total_walk_in_quantity = $event->serviceAggregates->sum('quantity');
            $event->pending_beneficiaries = $event->beneficiaries->where('status', 'pending')->count();
            $event->provided_beneficiaries = $event->beneficiaries->where('status', 'provided')->count();
            $event->pending_walk_ins = $event->serviceAggregates->where('status', 'pending')->count();
            $event->provided_walk_ins = $event->serviceAggregates->where('status', 'provided')->count();
            
            return $event;
        });

        return response()->json($events);
    }

    /**
     * Store a new service event
     */
    public function store(Request $request)
    {
        $user = Auth::user();

        $validator = Validator::make($request->all(), [
            'service_catalog_id' => 'required|exists:service_catalogs,id',
            'barangay'           => 'required|string|max:100',
            'service_date'       => 'required|date|after_or_equal:today',
            'remarks'            => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Get catalog with sector information
        $catalog = ServiceCatalog::with('sector')->find($request->service_catalog_id);
        
        if (!$catalog) {
            return response()->json([
                'error' => 'Service catalog not found'
            ], 404);
        }

        if (!$catalog->is_active) {
            return response()->json([
                'error' => 'Cannot create event for inactive service catalog'
            ], 422);
        }

        // Sector permission checking for sectors 1-5
        if ($user->role !== 'admin') {
            if (!$user->sector_id) {
                return response()->json([
                    'error' => 'Your account is not assigned to any sector. Please contact administrator.'
                ], 403);
            }

            if (!$catalog->sector_id) {
                return response()->json([
                    'error' => 'This service catalog is not assigned to any sector. Please contact administrator.'
                ], 403);
            }

            if (!in_array($catalog->sector_id, [1, 2, 3, 4, 5])) {
                return response()->json([
                    'error' => 'Invalid sector for this service catalog'
                ], 403);
            }

            if ($catalog->sector_id !== $user->sector_id) {
                $sectorNames = [
                    1 => 'Rice',
                    2 => 'Corn', 
                    3 => 'HVC',
                    4 => 'Fisheries',
                    5 => 'Livestock'
                ];
                
                return response()->json([
                    'error' => "You can only create service events for your own sector ({$sectorNames[$user->sector_id]}). This service belongs to {$sectorNames[$catalog->sector_id]} sector."
                ], 403);
            }
        }

        // Determine initial status based on service date
        $serviceDate = \Carbon\Carbon::parse($request->service_date);
        $today = \Carbon\Carbon::today();

        $initialStatus = $serviceDate->isSameDay($today) || $serviceDate->isPast() ? 'scheduled' : 'pending';

        try {
            $event = ServiceEvent::create([
                'service_catalog_id' => $request->service_catalog_id,
                'coordinator_id'     => $user->id,
                'barangay'           => $request->barangay,
                'service_date'       => $request->service_date,
                'remarks'            => $request->remarks,
                'status'             => $initialStatus,
            ]);

            // ✅ FIXED: Load relationships with correct path
            $event->load([
                'catalog.sector', 
                'coordinator',
                'beneficiaries.enrollment.beneficiaryDetail.user',
                'serviceAggregates.serviceCatalog.sector',
                'stocks' => function($q) {
                    $q->with('inventory')->withPivot('id', 'quantity_used', 'remarks');
                }
            ]);

            return response()->json([
                'message' => "Service event created successfully with {$initialStatus} status.",
                'data' => $event
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to create service event',
                'details' => $e->getMessage()
            ], 500);
        }
    }     

    /**
     * Display a specific service event with full details
     */
    public function show($id)
    {
        $user = Auth::user();
        
        $event = ServiceEvent::with([
            'catalog.sector',
            'coordinator:id,fname,mname,lname,email',
            // ✅ FIXED
            'beneficiaries' => function($q) {
                $q->with('enrollment.beneficiaryDetail.user:id,fname,mname,lname,email');
            },
            'serviceAggregates' => function($q) {
                $q->with('serviceCatalog.sector');
            },
            'stocks' => function($q) {
                $q->with('inventory:id,item_name,unit,description')
                  ->withPivot('id', 'quantity_used', 'remarks', 'created_at');
            }
        ])->findOrFail($id);

        // Authorization check
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Add computed statistics
        $stats = [
            'total_beneficiaries' => $event->beneficiaries()->count(),
            'pending_beneficiaries' => $event->beneficiaries()->where('status', 'pending')->count(),
            'provided_beneficiaries' => $event->beneficiaries()->where('status', 'provided')->count(),
            'cancelled_beneficiaries' => $event->beneficiaries()->where('status', 'cancelled')->count(),
            'total_walk_ins' => $event->serviceAggregates()->count(),
            'pending_walk_ins' => $event->serviceAggregates()->where('status', 'pending')->count(),
            'provided_walk_ins' => $event->serviceAggregates()->where('status', 'provided')->count(),
            'cancelled_walk_ins' => $event->serviceAggregates()->where('status', 'cancelled')->count(),
            'total_stocks_linked' => $event->stocks()->count(),
        ];

        return response()->json([
            'data' => $event,
            'stats' => $stats
        ]);
    }

    /**
     * Update service event details
     */
    public function update(Request $request, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($id);

        // Authorization check
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Cannot edit completed events
        if ($event->status === 'completed') {
            return response()->json([
                'error' => 'Cannot edit completed events'
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'barangay'     => 'sometimes|required|string|max:100',
            'service_date' => 'sometimes|required|date',
            'remarks'      => 'nullable|string',
            'status'       => 'sometimes|required|in:pending,scheduled,ongoing,completed,cancelled',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $event->update($request->only(['barangay', 'service_date', 'remarks', 'status']));

        // ✅ FIXED
        return response()->json([
            'message' => 'Service event updated successfully.',
            'data' => $event->load([
                'catalog.sector',
                'coordinator',
                'beneficiaries.enrollment.beneficiaryDetail.user',
                'serviceAggregates.serviceCatalog.sector',
                'stocks.inventory'
            ])
        ]);
    }

    // ========================================
    // BENEFICIARY MANAGEMENT METHODS
    // ========================================

    /**
     * Get beneficiaries for a specific event
     */
    public function getBeneficiaries($eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        // Authorization check
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ FIXED
        $beneficiaries = $event->beneficiaries()->with('enrollment.beneficiaryDetail.user')->get();

        return response()->json([
            'data' => $beneficiaries
        ]);
    }

    /**
     * Add registered beneficiary to service event
     */
    public function addBeneficiary(Request $request, $eventId)
    {
        $validator = Validator::make($request->all(), [
            'beneficiary_id' => 'required|exists:rsbsa_enrollments,id',
            'species' => 'nullable|string|max:100',
            'quantity' => 'required|numeric|min:0.01',
            'remarks' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $event = ServiceEvent::findOrFail($eventId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Check if event is editable
        if ($event->status === 'completed') {
            return response()->json(['error' => 'Cannot add beneficiaries to completed events'], 422);
        }

        // Check for duplicate beneficiary with same species
        $exists = $event->beneficiaries()
            ->where('beneficiary_id', $request->beneficiary_id)
            ->where('species', $request->species)
            ->exists();

        if ($exists) {
            return response()->json([
                'error' => 'This beneficiary is already registered for this species in this event'
            ], 422);
        }

        DB::beginTransaction();

        try {
            // Create beneficiary record
            $beneficiary = $event->beneficiaries()->create([
                'beneficiary_id' => $request->beneficiary_id,
                'species' => $request->species,
                'quantity' => $request->quantity,
                'remarks' => $request->remarks,
                'status' => 'pending'
            ]);

            DB::commit();

            // ✅ FIXED
            return response()->json([
                'message' => 'Beneficiary added successfully',
                'data' => $beneficiary->load('enrollment.beneficiaryDetail.user')
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to add beneficiary',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update beneficiary details
     */
    public function updateBeneficiary(Request $request, $eventId, $beneficiaryId)
    {
        $validator = Validator::make($request->all(), [
            'species' => 'sometimes|nullable|string|max:100',
            'quantity' => 'sometimes|required|numeric|min:0.01',
            'remarks' => 'nullable|string',
            'status' => 'sometimes|required|in:pending,provided,cancelled'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $event = ServiceEvent::findOrFail($eventId);
        $beneficiary = $event->beneficiaries()->findOrFail($beneficiaryId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Check if event allows updates
        if ($event->status === 'completed' && !$request->has('status')) {
            return response()->json(['error' => 'Cannot update beneficiary details in completed events'], 422);
        }

        $beneficiary->update($request->only(['species', 'quantity', 'remarks', 'status']));

        // ✅ FIXED
        return response()->json([
            'message' => 'Beneficiary updated successfully',
            'data' => $beneficiary->load('enrollment.beneficiaryDetail.user')
        ]);
    }

    /**
     * Remove beneficiary from service event
     */
    public function removeBeneficiary($eventId, $beneficiaryId)
    {
        $event = ServiceEvent::findOrFail($eventId);
        $beneficiary = $event->beneficiaries()->findOrFail($beneficiaryId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Check if event allows deletions
        if ($event->status === 'completed') {
            return response()->json(['error' => 'Cannot remove beneficiaries from completed events'], 422);
        }

        $beneficiary->delete();

        return response()->json([
            'message' => 'Beneficiary removed successfully'
        ]);
    }

    /**
     * Mark beneficiary as provided
     */
    public function markBeneficiaryAsProvided(Request $request, $eventId, $beneficiaryId)
    {
        $event = ServiceEvent::findOrFail($eventId);
        $beneficiary = $event->beneficiaries()->findOrFail($beneficiaryId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($beneficiary->status !== 'pending') {
            return response()->json(['error' => 'Can only mark pending beneficiaries as provided'], 422);
        }

        // Update remarks if provided
        $updateData = ['status' => 'provided'];
        if ($request->has('remarks') && !empty($request->remarks)) {
            $updateData['remarks'] = $request->remarks;
        }

        $beneficiary->update($updateData);

        return response()->json([
            'message' => 'Beneficiary marked as provided',
            'data' => $beneficiary
        ]);
    }

    /**
     * Mark beneficiary as cancelled
     */
    public function markBeneficiaryAsCancelled(Request $request, $eventId, $beneficiaryId)
    {
        $validator = Validator::make($request->all(), [
            'cancellation_reason' => 'required|string|max:500'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $event = ServiceEvent::findOrFail($eventId);
        $beneficiary = $event->beneficiaries()->findOrFail($beneficiaryId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($beneficiary->status === 'provided') {
            return response()->json(['error' => 'Cannot cancel beneficiaries that have already been provided service'], 422);
        }

        $beneficiary->update([
            'status' => 'cancelled',
            'remarks' => ($beneficiary->remarks ? $beneficiary->remarks . "\n\n" : '') . "CANCELLED: " . $request->cancellation_reason
        ]);

        return response()->json([
            'message' => 'Beneficiary cancelled successfully',
            'data' => $beneficiary
        ]);
    }

    // ========================================
    // WALK-IN SERVICE MANAGEMENT METHODS
    // ========================================

    /**
     * Get walk-ins for a specific event
     */
    public function getWalkIns($eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        // Authorization check
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $walkIns = $event->serviceAggregates()->with('serviceCatalog.sector')->get();

        return response()->json([
            'data' => $walkIns
        ]);
    }

    /**
     * Add walk-in service record
     */
    public function addWalkIn(Request $request, $eventId)
    {
        $validator = Validator::make($request->all(), [
            'owner_name' => 'required|string|max:255',
            'owner_contact' => 'required|string|max:20',
            'service_item' => 'nullable|string|max:255',
            'target_category' => 'required|string|max:100',
            'target_breed' => 'nullable|string|max:100',
            'quantity' => 'required|numeric|min:0.01',
            'unit' => 'required|string|max:50',
            'age_months' => 'nullable|numeric|min:0',
            'sex' => 'nullable|string|max:20',
            'remarks' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $event = ServiceEvent::findOrFail($eventId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Check if event is editable
        if ($event->status === 'completed') {
            return response()->json(['error' => 'Cannot add walk-ins to completed events'], 422);
        }

        DB::beginTransaction();

        try {
            // Create walk-in record
            $walkIn = $event->serviceAggregates()->create([
                'service_catalog_id' => $event->service_catalog_id,
                'owner_name' => $request->owner_name,
                'owner_contact' => $request->owner_contact,
                'service_item' => $request->service_item,
                'target_category' => $request->target_category,
                'target_breed' => $request->target_breed,
                'quantity' => $request->quantity,
                'unit' => $request->unit,
                'age_months' => $request->age_months,
                'sex' => $request->sex,
                'remarks' => $request->remarks,
                'status' => 'pending'
            ]);

            DB::commit();

            return response()->json([
                'message' => 'Walk-in service added successfully',
                'data' => $walkIn->load('serviceCatalog.sector')
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to add walk-in service',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update walk-in service details
     */
    public function updateWalkIn(Request $request, $eventId, $walkInId)
    {
        $validator = Validator::make($request->all(), [
            'owner_name' => 'sometimes|required|string|max:255',
            'owner_contact' => 'sometimes|required|string|max:20',
            'service_item' => 'sometimes|nullable|string|max:255',
            'target_category' => 'sometimes|required|string|max:100',
            'target_breed' => 'sometimes|nullable|string|max:100',
            'quantity' => 'sometimes|required|numeric|min:0.01',
            'unit' => 'sometimes|required|string|max:50',
            'age_months' => 'sometimes|nullable|numeric|min:0',
            'sex' => 'sometimes|nullable|string|max:20',
            'remarks' => 'nullable|string',
            'status' => 'sometimes|required|in:pending,provided,cancelled,no_show'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $event = ServiceEvent::findOrFail($eventId);
        $walkIn = $event->serviceAggregates()->findOrFail($walkInId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Check if event allows updates
        if ($event->status === 'completed' && !$request->has('status')) {
            return response()->json(['error' => 'Cannot update walk-in details in completed events'], 422);
        }

        $walkIn->update($request->only([
            'owner_name', 'owner_contact', 'service_item', 'target_category',
            'target_breed', 'quantity', 'unit', 'age_months', 'sex', 'remarks', 'status'
        ]));

        return response()->json([
            'message' => 'Walk-in service updated successfully',
            'data' => $walkIn->load('serviceCatalog.sector')
        ]);
    }

    /**
     * Remove walk-in service record
     */
    public function removeWalkIn($eventId, $walkInId)
    {
        $event = ServiceEvent::findOrFail($eventId);
        $walkIn = $event->serviceAggregates()->findOrFail($walkInId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Check if event allows deletions
        if ($event->status === 'completed') {
            return response()->json(['error' => 'Cannot remove walk-ins from completed events'], 422);
        }

        $walkIn->delete();

        return response()->json([
            'message' => 'Walk-in service removed successfully'
        ]);
    }

    /**
     * Mark walk-in as provided
     */
    public function markWalkInAsProvided(Request $request, $eventId, $walkInId)
    {
        $event = ServiceEvent::findOrFail($eventId);
        $walkIn = $event->serviceAggregates()->findOrFail($walkInId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($walkIn->status !== 'pending') {
            return response()->json(['error' => 'Can only mark pending walk-ins as provided'], 422);
        }

        // Update remarks if provided
        $updateData = ['status' => 'provided'];
        if ($request->has('remarks') && !empty($request->remarks)) {
            $updateData['remarks'] = $request->remarks;
        }

        $walkIn->update($updateData);

        return response()->json([
            'message' => 'Walk-in marked as provided',
            'data' => $walkIn
        ]);
    }

    /**
     * Mark walk-in as cancelled
     */
    public function markWalkInAsCancelled(Request $request, $eventId, $walkInId)
    {
        $validator = Validator::make($request->all(), [
            'cancellation_reason' => 'required|string|max:500'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $event = ServiceEvent::findOrFail($eventId);
        $walkIn = $event->serviceAggregates()->findOrFail($walkInId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($walkIn->status === 'provided') {
            return response()->json(['error' => 'Cannot cancel walk-ins that have already been provided service'], 422);
        }

        $walkIn->update([
            'status' => 'cancelled',
            'remarks' => ($walkIn->remarks ? $walkIn->remarks . "\n\n" : '') . "CANCELLED: " . $request->cancellation_reason
        ]);

        return response()->json([
            'message' => 'Walk-in cancelled successfully',
            'data' => $walkIn
        ]);
    }

    /**
     * Mark walk-in as no-show
     */
    public function markWalkInAsNoShow(Request $request, $eventId, $walkInId)
    {
        $event = ServiceEvent::findOrFail($eventId);
        $walkIn = $event->serviceAggregates()->findOrFail($walkInId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($walkIn->status === 'provided') {
            return response()->json(['error' => 'Cannot mark as no-show walk-ins that have already been provided service'], 422);
        }

        // Update remarks if provided
        $updateData = ['status' => 'no_show'];
        if ($request->has('no_show_reason') && !empty($request->no_show_reason)) {
            $updateData['remarks'] = ($walkIn->remarks ? $walkIn->remarks . "\n\n" : '') . "NO SHOW: " . $request->no_show_reason;
        }

        $walkIn->update($updateData);

        return response()->json([
            'message' => 'Walk-in marked as no-show',
            'data' => $walkIn
        ]);
    }

    // ========================================
    // STOCK MANAGEMENT METHODS
    // ========================================

    /**
     * Get stocks linked to event
     */
    public function getStocks($eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        // Authorization check
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $stocks = $event->stocks()->with('inventory')->withPivot('id', 'quantity_used', 'remarks', 'created_at')->get();

        return response()->json([
            'data' => $stocks
        ]);
    }

    /**
     * Link inventory stock to event
     */
    public function addStock(Request $request, $eventId)
    {
        $validator = Validator::make($request->all(), [
            'inventory_stock_id' => 'required|exists:inventory_stocks,id',
            'quantity_used' => 'required|numeric|min:0.01',
            'remarks' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $event = ServiceEvent::findOrFail($eventId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Check if already linked
        if ($event->stocks()->where('inventory_stock_id', $request->inventory_stock_id)->exists()) {
            return response()->json(['error' => 'This inventory item is already linked to this event'], 422);
        }

        DB::beginTransaction();

        try {
            $event->stocks()->attach($request->inventory_stock_id, [
                'quantity_used' => $request->quantity_used,
                'remarks' => $request->remarks
            ]);

            DB::commit();

            $stock = $event->stocks()->with('inventory')->where('inventory_stock_id', $request->inventory_stock_id)->first();

            return response()->json([
                'message' => 'Inventory stock linked successfully',
                'data' => $stock
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to link inventory stock',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove stock link from event
     */
    public function removeStock($eventId, $stockId)
    {
        $event = ServiceEvent::findOrFail($eventId);
        
        // Authorization check
        $user = Auth::user();
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $event->stocks()->detach($stockId);

        return response()->json([
            'message' => 'Inventory stock unlinked successfully'
        ]);
    }

    // ========================================
    // EVENT STATUS MANAGEMENT METHODS
    // ========================================

    /**
     * Manually mark event as scheduled (for coordinators and admins)
     */
    public function markAsScheduled($id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($id);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($event->status !== 'pending') {
            return response()->json([
                'error' => 'Can only schedule pending events'
            ], 422);
        }

        $event->update(['status' => 'scheduled']);

        return response()->json([
            'message' => 'Service event marked as scheduled.',
            'data' => $event
        ]);
    }

    /**
     * Manually schedule an event (alias for markAsScheduled)
     */
    public function scheduleEvent($id)
    {
        return $this->markAsScheduled($id);
    }

    /**
     * Mark event as completed
     */
    public function markAsCompleted(Request $request, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($id);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if (!in_array($event->status, ['scheduled', 'ongoing'])) {
            return response()->json([
                'error' => 'Can only complete scheduled or ongoing events'
            ], 422);
        }

        DB::beginTransaction();

        try {
            $event->update(['status' => 'completed']);

            // Optionally mark all pending beneficiaries as provided
            if ($request->boolean('auto_provide_beneficiaries', false)) {
                $event->beneficiaries()
                    ->where('status', 'pending')
                    ->update(['status' => 'provided']);
            }

            // Optionally mark all pending walk-ins as provided
            if ($request->boolean('auto_provide_walk_ins', false)) {
                $event->serviceAggregates()
                    ->where('status', 'pending')
                    ->update(['status' => 'provided']);
            }

            DB::commit();

            return response()->json([
                'message' => 'Service event marked as completed.',
                'data' => $event->load(['beneficiaries', 'serviceAggregates'])
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to complete service event',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Auto-schedule events that are pending and have reached their service date
     * This method should be called by a scheduled task (cron job)
     */
    public function autoScheduleEvents()
    {
        $user = Auth::user();
        
        // Only admins can trigger auto-scheduling
        if ($user->role !== 'admin') {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $today = \Carbon\Carbon::today();
        
        // Find all pending events where service_date is today or in the past
        $eventsToSchedule = ServiceEvent::where('status', 'pending')
            ->whereDate('service_date', '<=', $today)
            ->get();

        $scheduledCount = 0;
        $errors = [];

        foreach ($eventsToSchedule as $event) {
            try {
                $event->update(['status' => 'scheduled']);
                $scheduledCount++;
            } catch (\Exception $e) {
                $errors[] = "Failed to schedule event ID {$event->id}: " . $e->getMessage();
            }
        }

        return response()->json([
            'message' => "Auto-scheduling completed. {$scheduledCount} events scheduled.",
            'scheduled_count' => $scheduledCount,
            'total_found' => $eventsToSchedule->count(),
            'errors' => $errors
        ]);
    }

    /**
     * Check if a specific event should be scheduled
     */
    public function checkEventScheduling($id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($id);

        // Authorization check
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $today = \Carbon\Carbon::today();
        $serviceDate = \Carbon\Carbon::parse($event->service_date);
        
        $shouldBeScheduled = $event->status === 'pending' && 
                           ($serviceDate->isSameDay($today) || $serviceDate->isPast());

        return response()->json([
            'event_id' => $event->id,
            'current_status' => $event->status,
            'service_date' => $event->service_date,
            'today' => $today->toDateString(),
            'should_be_scheduled' => $shouldBeScheduled,
            'can_auto_schedule' => $shouldBeScheduled
        ]);
    }

    /**
     * Cancel a service event
     */
    public function cancel(Request $request, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($id);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($event->status === 'completed') {
            return response()->json([
                'error' => 'Cannot cancel completed events'
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'cancellation_reason' => 'required|string|max:500'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        DB::beginTransaction();

        try {
            $event->update([
                'status' => 'cancelled',
                'remarks' => ($event->remarks ? $event->remarks . "\n\n" : '') 
                    . "CANCELLED: " . $request->cancellation_reason
            ]);

            // Mark all pending beneficiaries as cancelled
            $event->beneficiaries()
                ->where('status', 'pending')
                ->update(['status' => 'cancelled']);

            // Mark all pending walk-ins as cancelled
            $event->serviceAggregates()
                ->where('status', 'pending')
                ->update(['status' => 'cancelled']);

            DB::commit();

            return response()->json([
                'message' => 'Service event cancelled.',
                'data' => $event
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to cancel service event',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get summary statistics for service events
     */
    public function statistics(Request $request)
    {
        $user = Auth::user();
        $query = ServiceEvent::query();

        // Role-based filtering
        if ($user && $user->role !== 'admin') {
            $query->where('coordinator_id', $user->id);
        }

        // Date range filter
        if ($request->has('date_from') && $request->has('date_to')) {
            $query->whereBetween('service_date', [
                $request->date_from,
                $request->date_to
            ]);
        }

        $stats = [
            'total_events' => $query->count(),
            'pending' => (clone $query)->where('status', 'pending')->count(),
            'scheduled' => (clone $query)->where('status', 'scheduled')->count(),
            'completed' => (clone $query)->where('status', 'completed')->count(),
            'cancelled' => (clone $query)->where('status', 'cancelled')->count(),
            'total_beneficiaries' => DB::table('service_beneficiaries')
                ->whereIn('service_event_id', $query->pluck('id'))
                ->count(),
            'total_provided_beneficiaries' => DB::table('service_beneficiaries')
                ->whereIn('service_event_id', $query->pluck('id'))
                ->where('status', 'provided')
                ->count(),
            'total_walk_ins' => DB::table('service_aggregates')
                ->whereIn('service_event_id', $query->pluck('id'))
                ->count(),
            'total_provided_walk_ins' => DB::table('service_aggregates')
                ->whereIn('service_event_id', $query->pluck('id'))
                ->where('status', 'provided')
                ->count(),
        ];

        return response()->json($stats);
    }

    /**
     * Delete service event
     */
    public function destroy($id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($id);

        // Authorization
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Can only delete pending events
        if ($event->status !== 'pending') {
            return response()->json([
                'error' => 'Can only delete pending service events'
            ], 422);
        }

        DB::beginTransaction();

        try {
            // Detach stocks first
            $event->stocks()->detach();

            // Remove all beneficiaries linked to this event
            $event->beneficiaries()->delete();

            // Remove all walk-ins linked to this event
            $event->serviceAggregates()->delete();

            // Delete the event itself
            $event->delete();
            
            DB::commit();

            return response()->json([
                'message' => 'Service event and all linked participants deleted successfully.'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to delete service event',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get summary monitoring data for a service event (stats only, no lists)
     * Route: GET /api/service-events/{id}/monitor
     */
    public function monitor($id)
    {
        $user = Auth::user();
        
        $event = ServiceEvent::with([
            'catalog.sector',
            'coordinator:id,fname,mname,lname,email'
        ])->findOrFail($id);

        // Authorization check
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Beneficiary statistics
        $beneficiaryStats = [
            'total' => $event->beneficiaries()->count(),
            'pending' => $event->beneficiaries()->where('status', 'pending')->count(),
            'provided' => $event->beneficiaries()->where('status', 'provided')->count(),
            'cancelled' => $event->beneficiaries()->where('status', 'cancelled')->count(),
            'total_quantity' => $event->beneficiaries()->sum('quantity'),
        ];
        $beneficiaryStats['completion_rate'] = $beneficiaryStats['total'] > 0 
            ? round(($beneficiaryStats['provided'] / $beneficiaryStats['total']) * 100, 2)
            : 0;

        // Walk-in statistics
        $walkInStats = [
            'total' => $event->serviceAggregates()->count(),
            'pending' => $event->serviceAggregates()->where('status', 'pending')->count(),
            'provided' => $event->serviceAggregates()->where('status', 'provided')->count(),
            'cancelled' => $event->serviceAggregates()->where('status', 'cancelled')->count(),
            'no_show' => $event->serviceAggregates()->where('status', 'no_show')->count(),
            'total_quantity' => $event->serviceAggregates()->sum('quantity'),
        ];
        $walkInStats['completion_rate'] = $walkInStats['total'] > 0
            ? round(($walkInStats['provided'] / $walkInStats['total']) * 100, 2)
            : 0;

        // Stock statistics
        $stocks = $event->stocks()->with('inventory:id,item_name,unit,unit_value')->get();
        $stockStats = [
            'total_items' => $stocks->count(),
            'total_cost' => $stocks->sum(function($stock) {
                return ($stock->inventory->unit_value ?? 0) * $stock->pivot->quantity_used;
            }),
        ];

        // Overall progress
        $totalParticipants = $beneficiaryStats['total'] + $walkInStats['total'];
        $totalProvided = $beneficiaryStats['provided'] + $walkInStats['provided'];
        $overallProgress = $totalParticipants > 0 
            ? round(($totalProvided / $totalParticipants) * 100, 2)
            : 0;

        return response()->json([
            'event' => [
                'id' => $event->id,
                'service_name' => $event->catalog->name,
                'sector' => $event->catalog->sector->name ?? null,
                'barangay' => $event->barangay,
                'service_date' => $event->service_date,
                'status' => $event->status,
                'coordinator' => [
                    'id' => $event->coordinator->id,
                    'name' => $event->coordinator->fname . ' ' . $event->coordinator->lname,
                    'email' => $event->coordinator->email,
                ],
                'remarks' => $event->remarks,
            ],
            'beneficiaries' => $beneficiaryStats,
            'walk_ins' => $walkInStats,
            'stocks' => $stockStats,
            'overall' => [
                'total_participants' => $totalParticipants,
                'total_served' => $totalProvided,
                'progress_percentage' => $overallProgress,
                'status_summary' => [
                    'ready_for_completion' => $overallProgress >= 100 && $event->status !== 'completed',
                    'needs_attention' => $beneficiaryStats['pending'] > 0 || $walkInStats['pending'] > 0,
                    'has_no_shows' => $walkInStats['no_show'] > 0,
                ]
            ],
            'timestamps' => [
                'created_at' => $event->created_at,
                'updated_at' => $event->updated_at,
            ]
        ]);
    }

    /**
     * Get detailed monitoring data with full participant lists
     * Route: GET /api/service-events/{id}/monitor/details
     */
    public function monitorDetails($id)
    {
        $user = Auth::user();
        
        $event = ServiceEvent::with([
            'catalog.sector',
            'coordinator:id,fname,mname,lname,email',
            // ✅ FIXED
            'beneficiaries' => function($q) {
                $q->with('enrollment.beneficiaryDetail.user:id,fname,mname,lname,email,contact_number')
                  ->orderByRaw("FIELD(status, 'pending', 'provided', 'cancelled')")
                  ->orderBy('created_at', 'desc');
            },
            'serviceAggregates' => function($q) {
                $q->with('serviceCatalog.sector')
                  ->orderByRaw("FIELD(status, 'pending', 'provided', 'cancelled', 'no_show')")
                  ->orderBy('created_at', 'desc');
            },
            'stocks' => function($q) {
                $q->with('inventory:id,item_name,unit,unit_value,description,assistance_category,item_type')
                  ->withPivot('id', 'quantity_used', 'remarks', 'created_at');
            }
        ])->findOrFail($id);

        // Authorization check
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ FIXED: Format beneficiaries list with correct relationship path
        $beneficiariesList = $event->beneficiaries->map(function($b) {
            $enrollment = $b->enrollment;
            $beneficiaryDetail = $enrollment?->beneficiaryDetail;
            $user = $beneficiaryDetail?->user;
            
            return [
                'id' => $b->id,
                'beneficiary' => [
                    'id' => $enrollment?->id,
                    'rsbsa_number' => $beneficiaryDetail?->rsbsa_number,
                    'name' => $user ? ($user->fname . ' ' . 
                             ($user->mname ? $user->mname . ' ' : '') . 
                             $user->lname) : 'N/A',
                    'email' => $user?->email,
                    'contact' => $user?->contact_number,
                ],
                'species' => $b->species,
                'breed' => $b->breed,
                'quantity' => (float)$b->quantity,
                'status' => $b->status,
                'remarks' => $b->remarks,
                'created_at' => $b->created_at,
                'updated_at' => $b->updated_at,
            ];
        });

        // Group beneficiaries by status
        $beneficiariesByStatus = [
            'pending' => $beneficiariesList->where('status', 'pending')->values(),
            'provided' => $beneficiariesList->where('status', 'provided')->values(),
            'cancelled' => $beneficiariesList->where('status', 'cancelled')->values(),
        ];

        // Format walk-ins list
        $walkInsList = $event->serviceAggregates->map(function($w) {
            return [
                'id' => $w->id,
                'owner_name' => $w->owner_name,
                'owner_contact' => $w->owner_contact,
                'service_item' => $w->service_item,
                'target_category' => $w->target_category,
                'quantity' => (float)$w->quantity,
                'unit' => $w->unit,
                'status' => $w->status,
                'remarks' => $w->remarks,
                'created_at' => $w->created_at,
                'updated_at' => $w->updated_at,
            ];
        });

        // Group walk-ins by status
        $walkInsByStatus = [
            'pending' => $walkInsList->where('status', 'pending')->values(),
            'provided' => $walkInsList->where('status', 'provided')->values(),
            'cancelled' => $walkInsList->where('status', 'cancelled')->values(),
            'no_show' => $walkInsList->where('status', 'no_show')->values(),
        ];

        // Format stocks list
        $stocksList = $event->stocks->map(function($stock) {
            $unitCost = (float)($stock->inventory->unit_value ?? 0);
            $quantityUsed = (float)$stock->pivot->quantity_used;
            $totalCost = $unitCost * $quantityUsed;

            // Get current balance
            $currentBalance = \App\Models\InventoryStock::where('inventory_id', $stock->inventory_id)
                ->where('status', 'approved')
                ->where('is_verified', true)
                ->orderByDesc('id')
                ->value('running_balance') ?? 0.0;

            return [
                'pivot_id' => $stock->pivot->id,
                'movement_id' => $stock->id,
                'inventory' => [
                    'id' => $stock->inventory->id,
                    'item_name' => $stock->inventory->item_name,
                    'description' => $stock->inventory->description,
                    'unit' => $stock->inventory->unit,
                    'category' => $stock->inventory->assistance_category,
                    'item_type' => $stock->inventory->item_type,
                    'current_stock' => (float)$currentBalance,
                ],
                'quantity_used' => $quantityUsed,
                'unit_cost' => $unitCost,
                'total_cost' => $totalCost,
                'movement' => [
                    'reference' => $stock->reference,
                    'transaction_date' => $stock->transaction_date,
                    'status' => $stock->status,
                ],
                'remarks' => $stock->pivot->remarks,
                'linked_at' => $stock->pivot->created_at,
            ];
        });

        // Calculate totals
        $totalStockCost = $stocksList->sum('total_cost');

        // Statistics
        $beneficiaryStats = [
            'total' => $beneficiariesList->count(),
            'pending' => $beneficiariesByStatus['pending']->count(),
            'provided' => $beneficiariesByStatus['provided']->count(),
            'cancelled' => $beneficiariesByStatus['cancelled']->count(),
            'total_quantity' => $beneficiariesList->sum('quantity'),
            'completion_rate' => $beneficiariesList->count() > 0 
                ? round(($beneficiariesByStatus['provided']->count() / $beneficiariesList->count()) * 100, 2)
                : 0,
        ];

        $walkInStats = [
            'total' => $walkInsList->count(),
            'pending' => $walkInsByStatus['pending']->count(),
            'provided' => $walkInsByStatus['provided']->count(),
            'cancelled' => $walkInsByStatus['cancelled']->count(),
            'no_show' => $walkInsByStatus['no_show']->count(),
            'total_quantity' => $walkInsList->sum('quantity'),
            'completion_rate' => $walkInsList->count() > 0
                ? round(($walkInsByStatus['provided']->count() / $walkInsList->count()) * 100, 2)
                : 0,
        ];

        $totalParticipants = $beneficiaryStats['total'] + $walkInStats['total'];
        $totalProvided = $beneficiaryStats['provided'] + $walkInStats['provided'];
        $overallProgress = $totalParticipants > 0 
            ? round(($totalProvided / $totalParticipants) * 100, 2)
            : 0;

        return response()->json([
            'event' => [
                'id' => $event->id,
                'service_name' => $event->catalog->name,
                'sector' => [
                    'id' => $event->catalog->sector->id ?? null,
                    'name' => $event->catalog->sector->name ?? null,
                ],
                'barangay' => $event->barangay,
                'service_date' => $event->service_date,
                'status' => $event->status,
                'coordinator' => [
                    'id' => $event->coordinator->id,
                    'name' => $event->coordinator->fname . ' ' . $event->coordinator->lname,
                    'email' => $event->coordinator->email,
                ],
                'remarks' => $event->remarks,
                'created_at' => $event->created_at,
                'updated_at' => $event->updated_at,
            ],
            'statistics' => [
                'beneficiaries' => $beneficiaryStats,
                'walk_ins' => $walkInStats,
                'stocks' => [
                    'total_items' => $stocksList->count(),
                    'total_cost' => $totalStockCost,
                ],
                'overall' => [
                    'total_participants' => $totalParticipants,
                    'total_served' => $totalProvided,
                    'progress_percentage' => $overallProgress,
                    'status_summary' => [
                        'ready_for_completion' => $overallProgress >= 100 && $event->status !== 'completed',
                        'needs_attention' => $beneficiaryStats['pending'] > 0 || $walkInStats['pending'] > 0,
                        'has_no_shows' => $walkInStats['no_show'] > 0,
                    ]
                ],
            ],
            'beneficiaries' => [
                'all' => $beneficiariesList,
                'by_status' => $beneficiariesByStatus,
            ],
            'walk_ins' => [
                'all' => $walkInsList,
                'by_status' => $walkInsByStatus,
            ],
            'stocks' => [
                'items' => $stocksList,
                'summary' => [
                    'total_items' => $stocksList->count(),
                    'total_cost' => $totalStockCost,
                ]
            ],
        ]);
    }
}