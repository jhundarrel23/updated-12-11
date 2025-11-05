<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceCatalog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;

class ServiceCatalogController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $query = ServiceCatalog::with('sector');

        // ✅ ADDED: Filter by user's sector for non-admins
        if ($user->role !== 'admin' && $user->sector_id) {
            $query->where('sector_id', $user->sector_id);
        }

        // ✅ Filter options
        if ($request->has('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        } else {
            // Default: only active
            $query->where('is_active', true);
        }

        if ($request->has('sector_id')) {
            $query->where('sector_id', $request->sector_id);
        }

        if ($request->has('search')) {
            $query->where('name', 'like', "%{$request->search}%");
        }

        // ✅ ADDED: Only show catalogs from valid sectors (1-5)
        $query->whereIn('sector_id', [1, 2, 3, 4, 5]);

        return response()->json($query->orderBy('name')->get());
    }

    public function store(Request $request)
    {
        $user = Auth::user();

        $validator = Validator::make($request->all(), [
            'name'        => 'required|string|max:150|unique:service_catalogs,name',
            'unit'        => 'required|string|max:50',
            'description' => 'nullable|string',
            'sector_id'   => 'nullable|exists:sectors,id|in:1,2,3,4,5', // ✅ UPDATED: Only allow sectors 1-5
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // ✅ UPDATED: Auto-assign user's sector if not provided
        $sectorId = $request->sector_id;
        if (!$sectorId && $user->role !== 'admin') {
            $sectorId = $user->sector_id;
        }

        // ✅ ADDED: Validate sector
        if (!$sectorId || !in_array($sectorId, [1, 2, 3, 4, 5])) {
            return response()->json([
                'error' => 'Valid sector is required (Rice, Corn, HVC, Fisheries, or Livestock).'
            ], 422);
        }

        // ✅ Check permissions
        if ($user->role !== 'admin' && $sectorId != $user->sector_id) {
            return response()->json([
                'error' => 'Can only create services for your own sector'
            ], 403);
        }

        $catalog = ServiceCatalog::create([
            'name'        => $request->name,
            'unit'        => $request->unit,
            'description' => $request->description,
            'sector_id'   => $sectorId, // ✅ UPDATED: Use validated sector ID
            'is_active'   => true,
        ]);

        return response()->json([
            'message' => 'Service catalog created successfully.',
            'data'    => $catalog->load('sector')
        ], 201);
    }

    public function show($id)
    {
        $catalog = ServiceCatalog::with(['sector', 'events' => function($q) {
            $q->latest()->limit(5);
        }])->findOrFail($id);
        
        return response()->json($catalog);
    }

    public function update(Request $request, $id)
    {
        $catalog = ServiceCatalog::findOrFail($id);
        $user = Auth::user();

        if ($user->role !== 'admin' && $catalog->sector_id !== $user->sector_id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validator = Validator::make($request->all(), [
            'name'        => 'sometimes|required|string|max:150|unique:service_catalogs,name,' . $id,
            'unit'        => 'sometimes|required|string|max:50',
            'description' => 'nullable|string',
            'is_active'   => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $catalog->update($request->only(['name', 'unit', 'description', 'is_active']));

        return response()->json([
            'message' => 'Service catalog updated successfully.',
            'data'    => $catalog->load('sector')
        ]);
    }

    public function destroy($id)
    {
        $catalog = ServiceCatalog::findOrFail($id);
        $user = Auth::user();

        if ($user->role !== 'admin' && $catalog->sector_id !== $user->sector_id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // ✅ Check if catalog is being used
        if ($catalog->events()->exists()) {
            return response()->json([
                'error' => 'Cannot delete service catalog that has existing events. Deactivate it instead.'
            ], 422);
        }

        $catalog->delete();
        return response()->json(['message' => 'Service catalog deleted successfully.']);
    }

    // ✅ Toggle active status
    public function toggleActive($id)
    {
        $catalog = ServiceCatalog::findOrFail($id);
        $user = Auth::user();

        if ($user->role !== 'admin' && $catalog->sector_id !== $user->sector_id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $catalog->update(['is_active' => !$catalog->is_active]);

        return response()->json([
            'message' => 'Service catalog status updated.',
            'data' => $catalog
        ]);
    }
}