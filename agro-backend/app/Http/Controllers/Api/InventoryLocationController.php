<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InventoryLocation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class InventoryLocationController extends Controller
{
    /**
     * Display a listing of inventory locations
     */
    public function index(Request $request)
    {
        $query = InventoryLocation::query();

        // Filter by type
        if ($request->filled('location_type')) {
            $query->where('location_type', $request->location_type);
        }

        // Load relationship if needed
        if ($request->get('with_batches') === 'true') {
            $query->with('inventoryBatches.inventory');
        }

        $locations = $query->latest()->get();
        return response()->json([
            'data' => $locations
        ]);
    }

    /**
     * Store a newly created inventory location
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'address' => 'nullable|string|max:255',
            'location_type' => 'required|in:warehouse,stock_room,other',
            'remarks' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $location = InventoryLocation::create($request->all());

        return response()->json([
            'message' => 'Inventory location created successfully',
            'data' => $location
        ], 201);
    }

    /**
     * Display the specified inventory location
     */
    public function show(string $id)
    {
        $location = InventoryLocation::with([
            'inventoryBatches.inventory',
            'inventoryBatches' => function($query) {
                $query->orderBy('expiry_date', 'asc');
            }
        ])->findOrFail($id);

        // Add computed properties
        $location->total_quantity = $location->total_quantity;
        $location->total_value = $location->total_value;

        return response()->json($location);
    }

    /**
     * Update the specified inventory location
     */
    public function update(Request $request, string $id)
    {
        $location = InventoryLocation::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'address' => 'nullable|string|max:255',
            'location_type' => 'sometimes|required|in:warehouse,stock_room,other',
            'remarks' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $location->update($request->only([
            'name',
            'address',
            'location_type',
            'remarks'
        ]));

        return response()->json([
            'message' => 'Inventory location updated successfully',
            'data' => $location
        ]);
    }

    /**
     * Remove the specified inventory location
     */
    public function destroy(string $id)
    {
        $location = InventoryLocation::findOrFail($id);

        // Check if location has batches
        if ($location->inventoryBatches()->exists()) {
            return response()->json([
                'error' => 'Cannot delete location that has inventory batches. Please move or delete batches first.'
            ], 422);
        }

        $location->delete();

        return response()->json([
            'message' => 'Inventory location deleted successfully'
        ]);
    }

    /**
     * Get location statistics
     */
    public function getStatistics(string $id)
    {
        $location = InventoryLocation::with('inventoryBatches')->findOrFail($id);

        $totalBatches = $location->inventoryBatches()->count();
        $totalQuantity = $location->total_quantity;
        $totalValue = $location->total_value;

        return response()->json([
            'location' => $location,
            'statistics' => [
                'total_batches' => $totalBatches,
                'total_quantity' => $totalQuantity,
                'total_value' => $totalValue,
            ]
        ]);
    }
}

