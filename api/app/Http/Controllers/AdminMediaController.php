<?php

namespace App\Http\Controllers;

use App\Support\ImageUploadRules;
use App\Support\PublicMediaUrl;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AdminMediaController extends Controller
{
    private const ALLOWED_FOLDERS = ['categories', 'brands', 'store', 'banners'];

    public function uploadMediaImage(Request $request)
    {
        try {
            $data = $request->validate(array_merge(
                ImageUploadRules::imageField(),
                ['folder' => 'required|string|in:'.implode(',', self::ALLOWED_FOLDERS)]
            ));

            $path = $request->file('image')->store($data['folder'], 'public');

            return response()->json([
                'message' => 'Image uploaded',
                'path' => $path,
                'url' => PublicMediaUrl::resolve($path),
            ], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('uploadMediaImage: '.$e->getMessage());

            return response()->json(['error' => 'Error uploading image'], 500);
        }
    }
}
