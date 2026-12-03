<?php

namespace App\Http\Controllers;

use App\Services\CustomerImportService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AdminCustomerImportController extends Controller
{
    public const CHUNK_SIZE = 50;

    public function importBatch(Request $request, CustomerImportService $importService)
    {
        try {
            $request->validate([
                'rows' => 'required|array|min:1|max:'.self::CHUNK_SIZE,
                'chunk' => 'nullable|integer|min:1',
                'total_chunks' => 'nullable|integer|min:1',
            ]);

            $result = $importService->importRows($request->input('rows'));

            return response()->json([
                'message' => 'Customer import batch processed',
                'chunk' => $request->integer('chunk') ?: null,
                'total_chunks' => $request->integer('total_chunks') ?: null,
                'created' => $result['created'],
                'updated' => $result['updated'],
                'failed' => $result['failed'],
                'images_imported' => $result['images_imported'],
                'images_skipped' => $result['images_skipped'],
                'errors' => $result['errors'],
            ], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('Customer import batch failed: '.$e->getMessage());

            return response()->json(['error' => 'Customer import batch failed'], 500);
        }
    }
}
