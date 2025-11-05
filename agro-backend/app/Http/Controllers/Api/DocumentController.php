<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Document;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class DocumentController extends Controller
{
    /**
     * Upload a document
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|max:10240', // 10MB max
            'document_type' => 'required|string|max:255',
            'beneficiary_id' => 'nullable|exists:beneficiary_details,id',
            'related_type' => 'nullable|string',
            'related_id' => 'nullable|integer',
            'description' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $file = $request->file('file');
        $user = Auth::user();

        // Generate unique filename
        $originalName = $file->getClientOriginalName();
        $extension = $file->getClientOriginalExtension();
        $fileName = Str::slug(pathinfo($originalName, PATHINFO_FILENAME)) . '_' . time() . '.' . $extension;

        // Store file in storage/app/public/documents
        $filePath = $file->storeAs('documents', $fileName, 'public');

        // Create document record
        $document = Document::create([
            'file_name' => $originalName,
            'file_path' => $filePath,
            'file_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'document_type' => $request->document_type,
            'user_id' => $user->id,
            'beneficiary_id' => $request->beneficiary_id,
            'related_type' => $request->related_type,
            'related_id' => $request->related_id,
            'description' => $request->description,
        ]);

        $document->load(['uploader:id,fname,mname,lname', 'beneficiary']);

        return response()->json([
            'message' => 'Document uploaded successfully.',
            'data' => $document
        ], 201);
    }

    /**
     * Get documents for a specific related entity
     */
    public function getByRelated(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'related_type' => 'required|string',
            'related_id' => 'required|integer',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $documents = Document::where('related_type', $request->related_type)
            ->where('related_id', $request->related_id)
            ->with(['uploader:id,fname,mname,lname', 'beneficiary'])
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($documents);
    }

    /**
     * Download a document
     */
    public function download($id)
    {
        $document = Document::findOrFail($id);

        if (!Storage::disk('public')->exists($document->file_path)) {
            return response()->json(['error' => 'File not found'], 404);
        }

        return Storage::disk('public')->download($document->file_path, $document->file_name);
    }

    /**
     * Delete a document
     */
    public function destroy($id)
    {
        $user = Auth::user();
        $document = Document::findOrFail($id);

        // Only uploader or admin can delete
        if ($user->role !== 'admin' && $document->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        // Delete physical file
        if (Storage::disk('public')->exists($document->file_path)) {
            Storage::disk('public')->delete($document->file_path);
        }

        $document->delete();

        return response()->json(['message' => 'Document deleted successfully.']);
    }
}