<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class StorefrontMediaController extends Controller
{
    /** Serve uploaded public-disk files when direct /storage/ access is blocked on the host. */
    public function show(string $path): Response
    {
        $path = ltrim(str_replace(['..', '\\'], '', $path), '/');

        if ($path === '' || ! Storage::disk('public')->exists($path)) {
            abort(404);
        }

        return Storage::disk('public')->response($path);
    }
}
