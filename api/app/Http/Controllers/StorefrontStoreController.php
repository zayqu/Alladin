<?php

namespace App\Http\Controllers;

use App\Models\StoreSetting;
use App\Support\StorefrontPage;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class StorefrontStoreController extends Controller
{
    /** GET /storefront/page?path=/products/x&page=1: what the shop's page.php puts into the first page. */
    public function page(Request $request, StorefrontPage $pages)
    {
        $data = $request->validate(['path' => 'required|string|max:300', 'page' => 'nullable|integer|min:1|max:1000']);

        return response()->json($pages->for($data['path'], (int) ($data['page'] ?? 1)));
    }

    /** GET /storefront/sitemap */
    public function sitemap()
    {
        $urls = collect(StorefrontPage::all())->map(fn ($page) => '<url><loc>'.e($page[0]).'</loc>'.($page[1] ? '<lastmod>'.e($page[1]).'</lastmod>' : '').'</url>');

        return response('<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n".$urls->implode("\n")."\n</urlset>\n")
            ->header('Content-Type', 'application/xml; charset=UTF-8');
    }

    public function getStoreThemePublic()
    {
        try {
            $settings = StoreSetting::current();

            return response()->json([
                'message' => 'OK',
                'theme' => $settings->toThemePayload(),
            ], 200);
        } catch (Exception $e) {
            Log::error('getStoreThemePublic: '.$e->getMessage());

            return response()->json(['error' => 'Could not load store theme'], 500);
        }
    }

    public function getReturnsPolicyPublic()
    {
        $settings = StoreSetting::current();

        return response()->json(['policy' => ['content' => $settings->returns_policy, 'updated_at' => $settings->returns_policy_updated_at]]);
    }

    public function getTermsPublic()
    {
        $settings = StoreSetting::current();

        return response()->json(['policy' => ['content' => $settings->terms_of_service, 'updated_at' => $settings->terms_updated_at]]);
    }

    public function getPrivacyPolicyPublic()
    {
        try {
            $settings = StoreSetting::current();

            return response()->json([
                'message' => 'OK',
                'policy' => [
                    'content' => $settings->privacy_policy,
                    'version' => (int) ($settings->privacy_policy_version ?? 0),
                    'updated_at' => $settings->privacy_policy_updated_at,
                ],
            ], 200);
        } catch (Exception $e) {
            Log::error('getPrivacyPolicyPublic: '.$e->getMessage());

            return response()->json(['error' => 'Could not load privacy policy'], 500);
        }
    }
}
