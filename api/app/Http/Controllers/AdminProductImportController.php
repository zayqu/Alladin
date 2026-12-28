<?php

namespace App\Http\Controllers;

use App\Services\ProductImportService;
use Exception;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AdminProductImportController extends Controller
{
    public const CHUNK_SIZE = 50;

    public function importBatch(Request $request, ProductImportService $importService)
    {
        try {
            $request->validate([
                'rows' => 'required|array|min:1|max:'.self::CHUNK_SIZE,
                'chunk' => 'nullable|integer|min:1',
                'total_chunks' => 'nullable|integer|min:1',
                'preview' => 'sometimes|boolean',
            ]);

            $result = $request->boolean('preview') ? $importService->preview($request->input('rows')) : $importService->importRows($request->input('rows'));

            return response()->json([
                'message' => 'Import batch processed',
                'chunk' => $request->integer('chunk') ?: null,
                'total_chunks' => $request->integer('total_chunks') ?: null,
                'created' => $result['created'],
                'updated' => $result['updated'],
                'unchanged' => $result['unchanged'],
                'failed' => $result['failed'],
                'categories_created' => $result['categories_created'],
                'brands_created' => $result['brands_created'],
                'images_imported' => $result['images_imported'],
                'images_skipped' => $result['images_skipped'],
                'images_kept' => $result['images_kept'],
                'image_warnings' => $result['image_warnings'],
                'errors' => $result['errors'],
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (QueryException $e) {
            Log::error('Product import batch failed: '.$e->getMessage());

            if (str_contains($e->getMessage(), "Unknown column 'price'")) {
                return response()->json([
                    'error' => 'Production database is missing the latest product pricing columns. Run php artisan migrate on the server, or apply sql/patches/2026_06_15_product_multi_currency.sql in phpMyAdmin.',
                ], 500);
            }

            return response()->json(['error' => 'Product import batch failed — database error'], 500);
        } catch (Exception $e) {
            Log::error('Product import batch failed: '.$e->getMessage());

            return response()->json(['error' => 'Product import batch failed'], 500);
        }
    }
}
