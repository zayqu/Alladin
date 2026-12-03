<?php

namespace App\Http\Controllers;

use App\Models\ShippingLocation;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ShippingLocationController extends Controller
{
    /**
     * Storefront: milestones the admin can attach to an order (China → Tanzania tracking).
     */
    public function getShippingLocationsPublic()
    {
        try {
            $locations = DB::table('shipping_locations')
                ->whereNull('deleted_at')
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->select('id', 'name', 'description', 'sort_order')
                ->get();

            return response()->json([
                'message' => 'Shipping milestones',
                'shipping_locations' => $locations,
            ], 200);
        } catch (Exception $e) {
            Log::error('getShippingLocationsPublic: '.$e->getMessage());

            return response()->json(['error' => 'Error loading shipping milestones'], 500);
        }
    }

    public function getShippingLocations(Request $request)
    {
        try {
            $query = DB::table('shipping_locations')->whereNull('deleted_at');

            if ($request->boolean('active_only')) {
                $query->where('is_active', true);
            }

            $locations = $query->orderBy('sort_order')->orderBy('name')->paginate(100);

            return response()->json([
                'message' => 'Shipping locations fetched successfully',
                'shipping_locations' => $locations,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error fetching shipping locations: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching shipping locations'], 500);
        }
    }

    public function addShippingLocation(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:191',
                'description' => 'nullable|string',
                'sort_order' => 'nullable|integer|min:0',
                'is_active' => 'nullable|boolean',
            ]);

            ShippingLocation::create([
                'name' => $data['name'],
                'description' => $data['description'] ?? null,
                'sort_order' => $data['sort_order'] ?? 0,
                'is_active' => $data['is_active'] ?? true,
            ]);

            return response()->json(['message' => 'Shipping location created'], 201);
        } catch (Exception $e) {
            Log::error('Error creating shipping location: '.$e->getMessage());

            return response()->json(['error' => 'Error creating shipping location'], 500);
        }
    }

    public function updateShippingLocation(Request $request, int $id)
    {
        try {
            $loc = ShippingLocation::find($id);
            if (! $loc) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'name' => 'sometimes|string|max:191',
                'description' => 'nullable|string',
                'sort_order' => 'nullable|integer|min:0',
                'is_active' => 'nullable|boolean',
            ]);

            $loc->fill($data);
            $loc->save();

            return response()->json(['message' => 'Shipping location updated'], 200);
        } catch (Exception $e) {
            Log::error('Error updating shipping location: '.$e->getMessage());

            return response()->json(['error' => 'Error updating shipping location'], 500);
        }
    }

    public function deleteShippingLocation(int $id)
    {
        try {
            $loc = ShippingLocation::find($id);
            if (! $loc) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $loc->delete();

            return response()->json(['message' => 'Shipping location deleted'], 200);
        } catch (Exception $e) {
            Log::error('Error deleting shipping location: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting shipping location'], 500);
        }
    }
}
