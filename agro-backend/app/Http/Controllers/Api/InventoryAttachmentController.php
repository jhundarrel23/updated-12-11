<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InventoryAttachment;
use App\Models\InventoryStock;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class InventoryAttachmentController extends Controller
{
    /**
     * Display a listing of attachments for a stock
     */
    public function index(Request $request)
    {
        $query = InventoryAttachment::query();

        if ($request->filled('inventory_stock_id')) {
            $query->where('inventory_stock_id', $request->inventory_stock_id);
        }

        $attachments = $query->latest()->get();
        
        // Ensure URLs are included
        $attachments->transform(function ($attachment) {
            return [
                'id' => $attachment->id,
                'inventory_stock_id' => $attachment->inventory_stock_id,
                'file_name' => $attachment->file_name,
                'file_path' => $attachment->file_path,
                'file_type' => $attachment->file_type,
                'url' => $attachment->url,
                'created_at' => $attachment->created_at,
                'updated_at' => $attachment->updated_at,
            ];
        });

        return response()->json([
            'data' => $attachments
        ]);
    }

    /**
     * Store a newly created attachment
     */
    public function store(Request $request)
    {
        try {
            \Log::info('Attachment upload request received', [
                'has_file' => $request->hasFile('file'),
                'inventory_stock_id' => $request->input('inventory_stock_id'),
                'all_input' => $request->all()
            ]);

            $validator = Validator::make($request->all(), [
                'inventory_stock_id' => 'required|exists:inventory_stocks,id',
                'file' => 'required|file|mimes:jpg,jpeg,png,webp,pdf,doc,docx|max:5120', // 5MB max
            ]);

            if ($validator->fails()) {
                \Log::error('Attachment validation failed', ['errors' => $validator->errors()]);
                return response()->json(['errors' => $validator->errors()], 422);
            }

            // Verify stock exists
            $stock = InventoryStock::findOrFail($request->inventory_stock_id);
            \Log::info("Stock found: ID {$stock->id}");

            // Store the file
            $file = $request->file('file');
            $originalName = $file->getClientOriginalName();
            $mimeType = $file->getMimeType();
            $fileSize = $file->getSize();
            
            \Log::info("File details: name={$originalName}, type={$mimeType}, size={$fileSize} bytes");
            
            // Store in public disk with proper path
            $path = $file->store('inventory/attachments/stock_' . $stock->id, 'public');
            \Log::info("File stored at: {$path}");
            
            // Create attachment record with correct path
            $attachment = InventoryAttachment::create([
                'inventory_stock_id' => $stock->id,
                'file_name' => $originalName,
                'file_path' => $path, // Store relative path without 'storage/' prefix
                'file_type' => $mimeType,
            ]);

            \Log::info("Attachment created successfully: ID {$attachment->id}, URL: {$attachment->url}");

            return response()->json([
                'message' => 'Attachment uploaded successfully',
                'data' => [
                    'id' => $attachment->id,
                    'inventory_stock_id' => $attachment->inventory_stock_id,
                    'file_name' => $attachment->file_name,
                    'file_path' => $attachment->file_path,
                    'file_type' => $attachment->file_type,
                    'url' => $attachment->url,
                    'created_at' => $attachment->created_at,
                    'updated_at' => $attachment->updated_at,
                ]
            ], 201);
        } catch (\Exception $e) {
            \Log::error('Error uploading attachment', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'error' => 'Failed to upload attachment',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Display the specified attachment
     */
    public function show(string $id)
    {
        $attachment = InventoryAttachment::with('stock')->findOrFail($id);
        return response()->json([
            'data' => [
                'id' => $attachment->id,
                'inventory_stock_id' => $attachment->inventory_stock_id,
                'file_name' => $attachment->file_name,
                'file_path' => $attachment->file_path,
                'file_type' => $attachment->file_type,
                'url' => $attachment->url,
                'created_at' => $attachment->created_at,
                'updated_at' => $attachment->updated_at,
                'stock' => $attachment->stock,
            ]
        ]);
    }

    /**
     * Remove the specified attachment
     */
    public function destroy(string $id)
    {
        $attachment = InventoryAttachment::findOrFail($id);
        
        // Delete the file from storage (file_path is already relative to public disk)
        if (Storage::disk('public')->exists($attachment->file_path)) {
            Storage::disk('public')->delete($attachment->file_path);
        }
        
        $attachment->delete();

        return response()->json([
            'message' => 'Attachment deleted successfully'
        ]);
    }

    /**
     * Get attachments for a specific stock
     */
    public function getByStock(string $stockId)
    {
        $attachments = InventoryAttachment::where('inventory_stock_id', $stockId)
            ->latest()
            ->get();
        
        // Ensure URLs are included
        $attachments->transform(function ($attachment) {
            return [
                'id' => $attachment->id,
                'inventory_stock_id' => $attachment->inventory_stock_id,
                'file_name' => $attachment->file_name,
                'file_path' => $attachment->file_path,
                'file_type' => $attachment->file_type,
                'url' => $attachment->url,
                'created_at' => $attachment->created_at,
                'updated_at' => $attachment->updated_at,
            ];
        });
        
        return response()->json([
            'data' => $attachments
        ]);
    }
}