<?php

namespace App\Http\Controllers;

use App\Support\PublicMediaUrl;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Search by photo. The comparing happens on the customer's own device and customers' photos are never
 * sent here: this only keeps and hands out one short code per product photo (see shared/photo/engine.js).
 */
class PhotoSearchController extends Controller
{
    /** GET getPhotoCodesPublic: the codes of every product photo customers can see. */
    public function codes(Request $request)
    {
        $photos = $this->photos()
            ->join('product_photo_codes as pc', 'pc.product_image_id', '=', 'pi.id')
            ->join('categories as c', 'c.id', '=', 'p.category_id')
            ->leftJoin('brands as b', 'b.id', '=', 'p.brand_id')
            ->where('p.status', 'active')->where('c.is_active', true)->whereNull('c.deleted_at')
            ->where(fn ($q) => $q->whereNull('p.brand_id')->orWhereNull('b.deleted_at'))
            ->orderBy('pi.id')->get(['pi.product_id', 'pc.code']);

        // The list is long and rarely changes: whoever has it already gets an empty "not modified" answer.
        $answer = response()->json(['photos' => $photos])->header('Cache-Control', 'public, max-age=300');
        $answer->setEtag(md5($answer->getContent()));
        $answer->isNotModified($request);

        return $answer;
    }

    /** GET admin/getPhotosToRead?version=1: photos that have no code of this version yet. */
    public function toRead(Request $request)
    {
        $data = $request->validate(['version' => 'required|integer|min:1', 'after' => 'nullable|integer|min:0']);
        $photos = $this->photos()
            ->leftJoin('product_photo_codes as pc', 'pc.product_image_id', '=', 'pi.id')
            ->where(fn ($q) => $q->whereNull('pc.code')->orWhere('pc.code', 'not like', $data['version'].':%'))
            ->where('pi.id', '>', (int) ($data['after'] ?? 0))
            ->orderBy('pi.id')->limit(20)->get(['pi.id', 'pi.image_url', 'pi.path'])
            ->map(fn ($photo) => ['id' => $photo->id, 'url' => PublicMediaUrl::resolve($photo->image_url ?: $photo->path)]);

        return response()->json(['photos' => $photos]);
    }

    /** POST admin/savePhotoCode */
    public function save(Request $request)
    {
        $data = $request->validate([
            'id' => 'required|integer|exists:product_images,id',
            'code' => ['required', 'string', 'max:4000', 'regex:/^\d+:[A-Za-z0-9+\/]+={0,2}$/'],
        ]);
        // Two open admin pages may send the same photo at the same moment.
        DB::table('product_photo_codes')->upsert([['product_image_id' => $data['id'], 'code' => $data['code'], 'updated_at' => now()]], ['product_image_id'], ['code', 'updated_at']);

        return response()->json(['message' => 'Photo saved for search']);
    }

    private function photos()
    {
        return DB::table('product_images as pi')->join('products as p', 'p.id', '=', 'pi.product_id')
            ->whereNull('pi.deleted_at')->whereNull('p.deleted_at');
    }
}
