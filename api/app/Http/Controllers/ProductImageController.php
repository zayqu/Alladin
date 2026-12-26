<?php

namespace App\Http\Controllers;

use App\Models\ProductImage;
use App\Services\ProductImageAttachmentService;
use App\Support\ImageUploadRules;
use App\Support\ProductColors;
use App\Support\ProductImageUrls;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProductImageController extends Controller
{
    public function __construct(
        private readonly ProductImageAttachmentService $imageAttachmentService,
    ) {}

    // ─────────────────────────────────────────────────────────────────────────
    // POST /admin/uploadProductImage
    // ─────────────────────────────────────────────────────────────────────────
    public function uploadProductImage(Request $request)
    {
        try {
            $data = $request->validate(array_merge(
                [
                    'product_id' => 'required|integer|exists:products,id',
                    'sort_order' => 'nullable|integer|min:0',
                    'is_primary' => 'nullable',
                ],
                ImageUploadRules::productImageField()
            ));

            $isPrimary = filter_var($request->input('is_primary', false), FILTER_VALIDATE_BOOLEAN);

            $file = $request->file('image');
            $path = $file->store('products', 'public');
            $url = Storage::disk('public')->url($path);

            if ($isPrimary) {
                DB::table('product_images')
                    ->where('product_id', $data['product_id'])
                    ->whereNull('deleted_at')
                    ->update(['is_primary' => false]);
            }

            $maxSort = DB::table('product_images')
                ->where('product_id', $data['product_id'])
                ->whereNull('deleted_at')
                ->max('sort_order') ?? -1;

            $image = ProductImage::create([
                'product_id' => $data['product_id'],
                'path' => $path,
                'image_url' => $url,
                'sort_order' => $data['sort_order'] ?? ($maxSort + 1),
                'is_primary' => $isPrimary,
            ]);

            $image = $this->imageAttachmentService->presentImage($image);

            return response()->json([
                'message' => 'Image uploaded successfully',
                'image' => $image,
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('uploadProductImage: '.$e->getMessage());

            return response()->json(['error' => 'Error uploading image'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /admin/addProductImageUrls
    // ─────────────────────────────────────────────────────────────────────────
    public function addProductImageUrls(Request $request)
    {
        try {
            $data = $request->validate([
                'product_id' => 'required|integer|exists:products,id',
                'image_urls' => 'required|string|max:8000',
            ]);

            $urls = ProductImageUrls::parseList($data['image_urls']);
            if ($urls === []) {
                return response()->json([
                    'message' => 'Validation failed',
                    'errors' => ['image_urls' => ['Enter at least one image URL']],
                ], 422);
            }

            $result = $this->imageAttachmentService->attachUrls((int) $data['product_id'], $urls);

            return response()->json([
                'message' => 'Image URLs saved',
                'added' => $result['added'],
                'skipped' => $result['skipped'],
                'warnings' => $result['warnings'],
                'images' => $result['images'],
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('addProductImageUrls: '.$e->getMessage());

            return response()->json(['error' => 'Error saving image URLs'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DELETE /admin/deleteProductImage/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function deleteProductImage(int $id)
    {
        try {
            $image = ProductImage::find($id);
            if (! $image) {
                return response()->json(['error' => 'Image not found'], 404);
            }

            if ($image->path && Storage::disk('public')->exists($image->path)) {
                Storage::disk('public')->delete($image->path);
            }

            $image->delete();

            return response()->json(['message' => 'Image deleted successfully'], 200);
        } catch (Exception $e) {
            Log::error('deleteProductImage: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting image'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PUT /admin/setProductImageColor/{id} — the colour this photo shows; empty removes it
    // ─────────────────────────────────────────────────────────────────────────
    public function setProductImageColor(Request $request, int $id)
    {
        $data = $request->validate(['color' => 'nullable|string|max:40']);
        $image = ProductImage::find($id);
        if (! $image) {
            return response()->json(['error' => 'Image not found'], 404);
        }

        $color = Str::squish((string) ($data['color'] ?? ''));
        $image->color = null;
        $image->save();
        // "gold" and "Gold" are one colour: keep the spelling the product already uses.
        $image->color = $color === '' ? null : (ProductColors::match($image->product_id, $color) ?? $color);
        $image->save();

        return response()->json(['message' => 'Photo colour saved', 'color' => $image->color], 200);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PUT /admin/setProductImagePrimary/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function setProductImagePrimary(int $id)
    {
        try {
            $image = ProductImage::find($id);
            if (! $image) {
                return response()->json(['error' => 'Image not found'], 404);
            }

            DB::table('product_images')
                ->where('product_id', $image->product_id)
                ->whereNull('deleted_at')
                ->update(['is_primary' => false]);

            $image->is_primary = true;
            $image->save();

            return response()->json(['message' => 'Primary image updated'], 200);
        } catch (Exception $e) {
            Log::error('setProductImagePrimary: '.$e->getMessage());

            return response()->json(['error' => 'Error updating primary image'], 500);
        }
    }
}
