<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeValue;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminProductAttributeController extends Controller
{
    public function getAttributes(Request $request)
    {
        try {
            $attrs = ProductAttribute::query()
                ->orderBy('sort_order')
                ->orderBy('name')
                ->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

            $attrs->getCollection()->transform(function (ProductAttribute $a) {
                $used = (int) DB::table('product_attribute_values')
                    ->where('product_attribute_id', $a->id)
                    ->distinct()
                    ->count('product_id');

                $valueSamples = DB::table('product_attribute_values')
                    ->where('product_attribute_id', $a->id)
                    ->select('value')
                    ->distinct()
                    ->limit(24)
                    ->pluck('value');

                $a->used_in_products = $used;
                $a->value_samples = $valueSamples;

                return $a;
            });

            return response()->json(['message' => 'Attributes fetched', 'attributes' => $attrs], 200);
        } catch (Exception $e) {
            Log::error('getAttributes: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching attributes'], 500);
        }
    }

    public function getAttribute(int $id)
    {
        try {
            $a = ProductAttribute::query()->find($id);
            if (! $a) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $valueSamples = DB::table('product_attribute_values')
                ->where('product_attribute_id', $a->id)
                ->select('value')
                ->distinct()
                ->orderBy('value')
                ->pluck('value');

            return response()->json([
                'message' => 'Attribute fetched',
                'attribute' => $a,
                'distinct_values' => $valueSamples,
            ], 200);
        } catch (Exception $e) {
            Log::error('getAttribute: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching attribute'], 500);
        }
    }

    public function addAttribute(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'slug' => 'nullable|string|max:191|unique:product_attributes,slug',
                'input_type' => 'nullable|string|max:24|in:text,select',
                'sort_order' => 'nullable|integer|min:0|max:65000',
            ]);

            $slug = $data['slug'] ?? Str::slug($data['name']);
            if ($slug === '') {
                $slug = 'attr-'.Str::lower(Str::random(8));
            }

            $attr = ProductAttribute::query()->create([
                'name' => $data['name'],
                'slug' => $slug,
                'input_type' => $data['input_type'] ?? 'text',
                'sort_order' => $data['sort_order'] ?? 0,
            ]);

            return response()->json(['message' => 'Attribute created', 'attribute' => $attr], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addAttribute: '.$e->getMessage());

            return response()->json(['error' => 'Error creating attribute'], 500);
        }
    }

    public function updateAttribute(Request $request, int $id)
    {
        try {
            $attr = ProductAttribute::query()->find($id);
            if (! $attr) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'name' => 'sometimes|string|max:191',
                'slug' => ['sometimes', 'string', 'max:191', Rule::unique('product_attributes', 'slug')->ignore($id)],
                'input_type' => 'nullable|string|max:24|in:text,select',
                'sort_order' => 'nullable|integer|min:0|max:65000',
            ]);

            $attr->fill($data);
            $attr->save();

            return response()->json(['message' => 'Attribute updated', 'attribute' => $attr->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateAttribute: '.$e->getMessage());

            return response()->json(['error' => 'Error updating attribute'], 500);
        }
    }

    public function deleteAttribute(int $id)
    {
        try {
            $attr = ProductAttribute::query()->find($id);
            if (! $attr) {
                return response()->json(['error' => 'Not found'], 404);
            }

            ProductAttributeValue::query()->where('product_attribute_id', $id)->delete();
            $attr->delete();

            return response()->json(['message' => 'Attribute deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteAttribute: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting attribute'], 500);
        }
    }

    /** Admin: set attribute text for one product (upsert unique pair). */
    public function setProductAttributeValue(Request $request)
    {
        try {
            $data = $request->validate([
                'product_id' => 'required|integer|exists:products,id',
                'product_attribute_id' => 'required|integer|exists:product_attributes,id',
                'value' => 'nullable|string|max:255',
            ]);

            $p = Product::query()->whereNull('deleted_at')->find($data['product_id']);
            if (! $p) {
                return response()->json(['error' => 'Product not found'], 404);
            }

            $trimmed = isset($data['value']) ? trim((string) $data['value']) : '';
            if ($trimmed === '') {
                ProductAttributeValue::query()
                    ->where('product_id', $data['product_id'])
                    ->where('product_attribute_id', $data['product_attribute_id'])
                    ->delete();

                return response()->json(['message' => 'Value cleared'], 200);
            }

            ProductAttributeValue::query()->updateOrCreate(
                [
                    'product_id' => $data['product_id'],
                    'product_attribute_id' => $data['product_attribute_id'],
                ],
                ['value' => $trimmed]
            );

            return response()->json(['message' => 'Value saved'], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('setProductAttributeValue: '.$e->getMessage());

            return response()->json(['error' => 'Error saving value'], 500);
        }
    }
}
