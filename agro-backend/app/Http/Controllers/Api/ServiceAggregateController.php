<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceAggregate;
use App\Models\ServiceEvent;
use App\Models\ServiceCatalog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ServiceAggregateController extends Controller
{
    /**
     * Get all walk-in participants for a service event
     */
    public function index($eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $aggregates = ServiceAggregate::where('service_event_id', $eventId)
            ->with(['serviceCatalog.sector'])
            ->get();

        return response()->json(['data' => $aggregates]);
    }

    /**
     * Add a walk-in participant to a service event
     */
       // app/Http/Controllers/Api/ServiceAggregateController.php

public function store(Request $request, $eventId)
{
    $user = Auth::user();
    $event = ServiceEvent::with('catalog')->findOrFail($eventId);

    if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
        return response()->json(['error' => 'Unauthorized'], 403);
    }

    if (!in_array($event->status, ['pending', 'scheduled', 'in_progress'])) {
        return response()->json([
            'error' => 'Can only add walk-ins to pending, scheduled, or in-progress service events'
        ], 422);
    }

    $validator = Validator::make($request->all(), [
        'service_catalog_id' => 'required|integer|exists:service_catalogs,id',
        'owner_name'         => 'required|string|max:100',
        'owner_contact'      => 'nullable|string|max:20',
        'target_category'    => 'required|string|max:50',
        'quantity'           => 'required|numeric|min:0.01',
        'unit'               => 'required|string|max:20',
        'remarks'            => 'nullable|string',
        
        // ✅ Accept multiple service items
        'service_items'      => 'nullable|array',
        'service_items.*.service_item_id' => 'required|integer',
        'service_items.*.inventory_id' => 'nullable|integer|exists:inventories,id',
        'service_items.*.item_name' => 'required|string|max:100',
        'service_items.*.quantity' => 'required|numeric|min:0.01',
        'service_items.*.unit' => 'required|string|max:20',
        'service_items.*.remarks' => 'nullable|string|max:500',
    ]);

    if ($validator->fails()) {
        return response()->json(['errors' => $validator->errors()], 422);
    }

    // Check for duplicates
    $exists = ServiceAggregate::where('service_event_id', $eventId)
        ->where('owner_name', $request->owner_name)
        ->where('target_category', $request->target_category)
        ->exists();

    if ($exists) {
        return response()->json([
            'error' => 'This walk-in participant with the same details is already added to this service event'
        ], 422);
    }

    DB::beginTransaction();

    try {
        // ✅ Format service items as JSON
        $serviceItemsData = null;
        if ($request->has('service_items') && is_array($request->service_items)) {
            // Store as JSON array
            $serviceItemsData = json_encode($request->service_items);
            
            // Check if JSON string fits in VARCHAR(255)
            if (strlen($serviceItemsData) > 255) {
                return response()->json([
                    'error' => 'Too many service items. Please reduce the number of items or remarks length.'
                ], 422);
            }
        }

        $aggregate = ServiceAggregate::create([
            'service_event_id'   => $eventId,
            'service_catalog_id' => $request->service_catalog_id,
            'owner_name'         => $request->owner_name,
            'owner_contact'      => $request->owner_contact,
            'service_item'       => $serviceItemsData, // ✅ Store as JSON
            'target_category'    => $request->target_category,
            'quantity'           => $request->quantity,
            'unit'               => $request->unit,
            'remarks'            => $request->remarks,
            'status'             => 'pending',
        ]);

        DB::commit();

        $aggregate->load(['serviceCatalog.sector']);

        // ✅ Parse service_item JSON for response
        $aggregate->service_items_array = $serviceItemsData ? json_decode($serviceItemsData, true) : [];

        return response()->json([
            'message' => 'Walk-in participant added successfully.',
            'data' => $aggregate,
            'items_count' => count($aggregate->service_items_array)
        ], 201);

    } catch (\Exception $e) {
        DB::rollBack();
        return response()->json([
            'error' => 'Failed to add walk-in participant',
            'details' => $e->getMessage()
        ], 500);
    }
}
    /**
     * Update a walk-in participant record
     */
    public function update(Request $request, $eventId, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if (!in_array($event->status, ['scheduled', 'in_progress'])) {
            return response()->json([
                'error' => 'Can only edit walk-ins in scheduled or in-progress service events'
            ], 422);
        }

        $aggregate = ServiceAggregate::where('service_event_id', $eventId)
            ->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'owner_name'      => 'sometimes|required|string|max:100',
            'owner_contact'   => 'nullable|string|max:20',
            'service_item'    => 'nullable|string|max:100',
            'target_category' => 'sometimes|required|string|max:50',
            'quantity'        => 'sometimes|required|numeric|min:0.01',
            'unit'            => 'sometimes|required|string|max:20',
            'remarks'         => 'nullable|string',
            'status'          => 'sometimes|in:pending,provided,cancelled,no_show',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        DB::beginTransaction();

        try {
            $aggregate->update($request->only([
                'owner_name',
                'owner_contact',
                'service_item',
                'target_category',
                'quantity',
                'unit',
                'remarks',
                'status'
            ]));

            DB::commit();

            $aggregate->load(['serviceCatalog.sector']);

            return response()->json([
                'message' => 'Walk-in participant updated successfully.',
                'data' => $aggregate
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to update walk-in participant',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove a walk-in participant from service event
     */
    public function destroy($eventId, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if (!in_array($event->status, ['scheduled', 'in_progress'])) {
            return response()->json([
                'error' => 'Can only remove walk-ins from scheduled or in-progress service events'
            ], 422);
        }

        $aggregate = ServiceAggregate::where('service_event_id', $eventId)
            ->findOrFail($id);

        DB::beginTransaction();

        try {
            $aggregate->delete();
            DB::commit();

            return response()->json([
                'message' => 'Walk-in participant removed successfully.'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to remove walk-in participant',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Bulk add walk-in participants to service event
     */
    public function bulkStore(Request $request, $eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if (!in_array($event->status, ['pending', 'scheduled', 'in_progress'])) {
            return response()->json([
                'error' => 'Can only add walk-ins to pending, scheduled, or in-progress service events'
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'participants' => 'required|array|min:1',
            'participants.*.service_catalog_id' => 'required|integer|exists:service_catalogs,id',
            'participants.*.owner_name' => 'required|string|max:100',
            'participants.*.owner_contact' => 'nullable|string|max:20',
            'participants.*.target_category' => 'required|string|max:50',
            'participants.*.quantity' => 'required|numeric|min:0.01',
            'participants.*.unit' => 'required|string|max:20',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        DB::beginTransaction();

        try {
            $added = [];
            $skipped = [];

            foreach ($request->participants as $item) {
                // Check if already exists
                $exists = ServiceAggregate::where('service_event_id', $eventId)
                    ->where('owner_name', $item['owner_name'])
                    ->where('target_category', $item['target_category'])
                    ->exists();

                if ($exists) {
                    $skipped[] = $item['owner_name'];
                    continue;
                }

                $aggregate = ServiceAggregate::create([
                    'service_event_id'   => $eventId,
                    'service_catalog_id' => $item['service_catalog_id'],
                    'owner_name'         => $item['owner_name'],
                    'owner_contact'      => $item['owner_contact'] ?? null,
                    'service_item'       => $item['service_item'] ?? null,
                    'target_category'    => $item['target_category'],
                    'quantity'           => $item['quantity'],
                    'unit'               => $item['unit'],
                    'remarks'            => $item['remarks'] ?? null,
                    'status'             => 'pending',
                ]);

                $added[] = $aggregate->id;
            }

            DB::commit();

            return response()->json([
                'message' => count($added) . ' walk-in participants added successfully.',
                'added_count' => count($added),
                'skipped_count' => count($skipped),
                'added_ids' => $added,
                'skipped_names' => $skipped,
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Failed to add walk-in participants',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mark walk-in participant as provided (Coordinator can do this)
     */
    public function markAsProvided(Request $request, $eventId, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        // Coordinator can mark as provided, admin can too
        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if (!in_array($event->status, ['scheduled', 'in_progress', 'completed'])) {
            return response()->json([
                'error' => 'Can only mark walk-ins as provided in active events'
            ], 422);
        }

        $aggregate = ServiceAggregate::where('service_event_id', $eventId)
            ->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'service_item' => 'nullable|string|max:100',
            'remarks' => 'nullable|string|max:500'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $updateData = ['status' => 'provided'];
        
        // Update service_item if provided (medicine/vaccine used)
        if ($request->has('service_item') && !empty($request->service_item)) {
            $updateData['service_item'] = $request->service_item;
        }
        
        if ($request->has('remarks') && !empty($request->remarks)) {
            $existingRemarks = $aggregate->remarks;
            if ($existingRemarks) {
                $updateData['remarks'] = $existingRemarks . "\n\nPROVIDED: " . $request->remarks;
            } else {
                $updateData['remarks'] = $request->remarks;
            }
        }

        $aggregate->update($updateData);
        $aggregate->load(['serviceCatalog.sector']);

        return response()->json([
            'message' => 'Walk-in participant marked as provided.',
            'data' => $aggregate
        ]);
    }

    /**
     * Mark walk-in participant as cancelled
     */
    public function markAsCancelled(Request $request, $eventId, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $aggregate = ServiceAggregate::where('service_event_id', $eventId)
            ->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'cancellation_reason' => 'required|string|max:500'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $aggregate->update([
            'status' => 'cancelled',
            'remarks' => ($aggregate->remarks ? $aggregate->remarks . "\n\n" : '') 
                . "CANCELLED: " . $request->cancellation_reason
        ]);

        $aggregate->load(['serviceCatalog.sector']);

        return response()->json([
            'message' => 'Walk-in participant marked as cancelled.',
            'data' => $aggregate
        ]);
    }

    /**
     * Mark walk-in participant as no-show
     */
    public function markAsNoShow(Request $request, $eventId, $id)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $aggregate = ServiceAggregate::where('service_event_id', $eventId)
            ->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'no_show_reason' => 'nullable|string|max:500'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $updateData = ['status' => 'no_show'];
        
        if ($request->has('no_show_reason') && !empty($request->no_show_reason)) {
            $existingRemarks = $aggregate->remarks;
            if ($existingRemarks) {
                $updateData['remarks'] = $existingRemarks . "\n\nNO SHOW: " . $request->no_show_reason;
            } else {
                $updateData['remarks'] = "NO SHOW: " . $request->no_show_reason;
            }
        }

        $aggregate->update($updateData);
        $aggregate->load(['serviceCatalog.sector']);

        return response()->json([
            'message' => 'Walk-in participant marked as no-show.',
            'data' => $aggregate
        ]);
    }

    /**
     * Get walk-in participant statistics for an event
     */
    public function statistics($eventId)
    {
        $user = Auth::user();
        $event = ServiceEvent::findOrFail($eventId);

        if ($user->role !== 'admin' && $event->coordinator_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $stats = [
            'total' => $event->serviceAggregates()->count(),
            'pending' => $event->serviceAggregates()->where('status', 'pending')->count(),
            'provided' => $event->serviceAggregates()->where('status', 'provided')->count(),
            'cancelled' => $event->serviceAggregates()->where('status', 'cancelled')->count(),
            'no_show' => $event->serviceAggregates()->where('status', 'no_show')->count(),
            'total_quantity' => $event->serviceAggregates()->sum('quantity'),
            'by_target_category' => $event->serviceAggregates()
                ->select('target_category', DB::raw('COUNT(*) as count'), DB::raw('SUM(quantity) as total_quantity'))
                ->groupBy('target_category')
                ->get(),
        ];

        return response()->json($stats);
    }
}