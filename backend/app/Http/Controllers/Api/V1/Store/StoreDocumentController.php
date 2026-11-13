<?php

namespace App\Http\Controllers\Api\V1\Store;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Store;
use App\Models\StoreDocument;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreDocumentController extends Controller
{
    private function resolveCurrentStore(Request $request): ?Store
    {
        $store = $request->attributes->get('current_store');
        if (!$store) {
            $supermarket = $request->attributes->get('current_supermarket');
            $store = $supermarket ? Store::where('slug', $supermarket->slug)->first() : null;
        }
        return $store;
    }

    /**
     * List all compliance documents uploaded for the store.
     */
    public function index(Request $request): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $documents = $store->documents()->with('verifier:id,name')->orderBy('created_at', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => $documents
        ]);
    }

    /**
     * Upload or submit a compliance document.
     */
    public function store(Request $request): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $validated = $request->validate([
            'document_type' => 'required|in:pan_card,gst_certificate,fssai_license,trade_license,bank_passbook_or_cheque,store_exterior_image,store_interior_image,other',
            'document_number' => 'nullable|string|max:100',
            'file' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'file_name' => 'nullable|string|max:255',
            'file_path' => 'nullable|string|max:500',
        ]);

        $fileName = $validated['file_name'] ?? 'document.pdf';
        $filePath = $validated['file_path'] ?? 'documents/stores/doc.pdf';
        $mimeType = 'application/pdf';
        $fileSize = 102400;

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $fileName = $file->getClientOriginalName();
            $mimeType = $file->getClientMimeType();
            $fileSize = $file->getSize();
            $filePath = $file->store("documents/stores/{$store->uuid}", 'public');
        }

        $document = StoreDocument::create([
            'store_id' => $store->id,
            'document_type' => $validated['document_type'],
            'document_number' => $validated['document_number'] ?? null,
            'file_name' => $fileName,
            'file_path' => $filePath,
            'mime_type' => $mimeType,
            'file_size_bytes' => $fileSize,
            'status' => 'pending',
        ]);

        AuditLog::record('store.document_uploaded', $document, null, [
            'store_id' => $store->id,
            'document_type' => $document->document_type,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Document submitted for verification successfully.',
            'data' => $document
        ], 201);
    }

    /**
     * Delete an unapproved document.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $store = $this->resolveCurrentStore($request);
        if (!$store) {
            return response()->json(['success' => false, 'message' => 'No active supermarket context.'], 404);
        }

        $doc = $store->documents()->where(fn ($q) => $q->where('uuid', $id)->orWhere('id', $id))->first();
        if (!$doc) {
            return response()->json(['success' => false, 'message' => 'Forbidden: Document not found or belongs to another store.'], 403);
        }

        if ($doc->status === 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete an already approved compliance document. Contact OdiaMart Admin.'
            ], 422);
        }

        $doc->delete();

        AuditLog::record('store.document_deleted', $doc);

        return response()->json([
            'success' => true,
            'message' => 'Document removed successfully.'
        ]);
    }
}
