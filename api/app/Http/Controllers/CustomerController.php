<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\CustomerNotice;
use App\Models\Order;
use App\Models\ProductReview;
use App\Models\PushDevice;
use App\Models\StoreSetting;
use App\Models\Wishlist;
use App\Services\Conversations;
use App\Services\OrderActivityService;
use App\Services\OrderMoney;
use App\Services\OrderStock;
use App\Services\QuoteRequests;
use App\Services\ShippingQuotes;
use App\Support\CheckoutGateways;
use App\Support\MinimumOrderQuantity;
use App\Support\MoneyConverter;
use App\Support\OrderRoute;
use App\Support\PhoneNumber;
use App\Support\ProductPhotos;
use App\Support\ShippingChoice;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CustomerController extends Controller
{
    // ─────────────────────────────────────────────────────────────────────────
    // POST /customer/acceptPrivacyPolicy
    // ─────────────────────────────────────────────────────────────────────────
    public function acceptPrivacyPolicy(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $currentVersion = StoreSetting::privacyPolicyVersion();
            if ($currentVersion <= 0) {
                return response()->json(['error' => 'No privacy policy is published yet'], 422);
            }

            $user->forceFill([
                'privacy_policy_accepted_version' => $currentVersion,
                'privacy_policy_accepted_at' => now(),
            ])->save();

            return response()->json([
                'message' => 'Privacy policy accepted',
                'user' => $user->fresh(),
            ], 200);
        } catch (Exception $e) {
            Log::error('acceptPrivacyPolicy: '.$e->getMessage());

            return response()->json(['error' => 'Could not record acceptance'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /customer/getMyOrders
    // ─────────────────────────────────────────────────────────────────────────
    public function getMyOrders(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $query = DB::table('orders as o')
                ->leftJoin('currencies as cur', 'o.currency_id', '=', 'cur.id')
                ->leftJoin('shipping_locations as sl', 'o.current_shipping_location_id', '=', 'sl.id')
                ->where('o.user_id', $user->id)
                ->whereNull('o.deleted_at')
                ->select(
                    'o.*',
                    'cur.code as currency_code',
                    'cur.symbol as currency_symbol',
                    'sl.name as current_location_name',
                    DB::raw('(SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) as item_count'),
                    DB::raw('(SELECT oi.product_name FROM order_items oi WHERE oi.order_id = o.id ORDER BY oi.id LIMIT 1) as first_item'),
                    DB::raw('(SELECT oi.product_id FROM order_items oi WHERE oi.order_id = o.id ORDER BY oi.id LIMIT 1) as product_id'),
                    DB::raw('(SELECT oi.color FROM order_items oi WHERE oi.order_id = o.id ORDER BY oi.id LIMIT 1) as color')
                )
                ->orderByDesc('o.created_at');

            $groups = [
                'attention' => ['pending_payment'],
                'progress' => ['awaiting_fulfillment', 'processing', 'shipped'],
                'completed' => ['delivered'],
                'cancelled' => ['cancelled', 'refunded'],
            ];
            if ($statuses = $groups[$request->input('group')] ?? null) {
                $query->whereIn('o.order_status', $statuses);
            }

            $orders = $query->paginate($request->per_page ?? 15);
            ProductPhotos::onLines($orders->items(), 'photo');
            array_map(self::hideStock(...), $orders->items());
            foreach ($orders->items() as $order) {
                // Says in the list when the customer has to answer or pay the shipping.
                $order->shipping_quote = $order->order_status === 'processing' && ($quote = ShippingQuotes::current($order->id)) ? ['status' => $quote['status']] : null;
            }

            return response()->json([
                'message' => 'Orders fetched successfully',
                'orders' => $orders,
            ], 200);
        } catch (Exception $e) {
            Log::error('getMyOrders: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching orders'], 500);
        }
    }

    /** The customer reads that we look for the missing pieces, never how our stock is kept. */
    private static function hideStock(object $order): void
    {
        $order->stock_review = (bool) $order->stock_short && $order->payment_status === 'paid' && in_array($order->order_status, ['awaiting_fulfillment', 'processing'], true);
        unset($order->stock_short, $order->checkout_key, $order->goods_checked_at, $order->goods_checked_by_user_id);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /customer/getMyOrder/{id}
    // ─────────────────────────────────────────────────────────────────────────
    public function getMyOrder(Request $request, int $id)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $order = DB::table('orders as o')
                ->leftJoin('currencies as cur', 'o.currency_id', '=', 'cur.id')
                ->leftJoin('shipping_locations as sl', 'o.current_shipping_location_id', '=', 'sl.id')
                ->where('o.id', $id)
                ->where('o.user_id', $user->id)
                ->whereNull('o.deleted_at')
                ->select(
                    'o.*',
                    'cur.code as currency_code',
                    'cur.symbol as currency_symbol',
                    'sl.name as current_location_name'
                )
                ->first();

            if (! $order) {
                return response()->json(['error' => 'Order not found'], 404);
            }

            $items = DB::table('order_items')->where('order_id', $id)->get();
            ProductPhotos::onLines($items, 'product_image');
            $reviewed = DB::table('product_reviews')->where('user_id', $user->id)->whereIn('product_id', $items->pluck('product_id')->filter())->whereNull('deleted_at')->pluck('product_id');
            $slugs = DB::table('products')->whereIn('id', $items->pluck('product_id')->filter())->whereNull('deleted_at')->where('status', 'active')->pluck('slug', 'id');
            $items->each(fn ($item) => $item->product_slug = $slugs[$item->product_id] ?? null)->each(fn ($item) => $item->reviewed = $reviewed->contains($item->product_id));

            $payments = DB::table('payments')
                ->where('order_id', $id)
                ->get(['id', 'order_id', 'provider', 'amount_tzs', 'status', 'external_reference', 'created_at', 'updated_at']);

            $order->payment_instructions = $order->order_status === 'pending_payment'
                && CheckoutGateways::needsInstructions($order->payment_method)
                    ? CheckoutGateways::instructions($order->payment_method)
                    : null;

            // With its time zone, so every device shows its own local time.
            $order->reserved_until = $order->reserved_until ? Carbon::parse($order->reserved_until)->toIso8601String() : null;
            self::hideStock($order);
            $order->payment_proof = PaymentProofController::latest($id);
            $order->part_paid = OrderMoney::part(Order::findOrFail($id));

            $shipmentEvents = DB::table('order_shipment_events as ose')
                ->leftJoin('shipping_locations as sl', 'ose.shipping_location_id', '=', 'sl.id')
                ->where('ose.order_id', $id)
                ->select('ose.*', 'sl.name as location_name')
                ->orderByDesc('ose.created_at')
                ->get();

            return response()->json([
                'message' => 'Order fetched successfully',
                'order' => $order,
                'items' => $items,
                'payments' => $payments,
                'shipment_events' => $shipmentEvents,
                'activities' => OrderActivityService::customerActivitiesForOrder($id, $order->shipping_by === ShippingChoice::OWN_AGENT),
                'shipping_quote' => ShippingQuotes::current($id),
                'route' => OrderRoute::of($order),
                'handover' => HandoverController::forOrder($id),
                'problems' => OrderProblemController::forOrder($id),
            ], 200);
        } catch (Exception $e) {
            Log::error('getMyOrder: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching order'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PUT /customer/updateProfile
    // ─────────────────────────────────────────────────────────────────────────
    public function updateProfile(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $data = $request->validate([
                'name' => 'sometimes|string|max:191',
                'email' => [
                    'sometimes',
                    'required',
                    'email',
                    'max:191',
                    Rule::unique('users', 'email')->ignore($user->id)->whereNull('deleted_at'),
                ],
                'country_code' => 'sometimes|string|max:10',
                'phone' => 'sometimes|string|max:32',
            ]);

            // Sign-in looks the number up in this same form, so it must be saved that way.
            if (isset($data['phone']) || isset($data['country_code'])) {
                $data = array_merge($data, PhoneNumber::pair($data['country_code'] ?? $user->country_code, $data['phone'] ?? $user->phone));
                $taken = DB::table('users')->whereNull('deleted_at')->where('id', '!=', $user->id)
                    ->where('country_code', $data['country_code'])->where('phone', $data['phone'])->exists();
                if ($data['phone'] === '' || $taken) {
                    return response()->json(['error' => $taken ? 'Another account already uses this phone number.' : 'Enter a valid phone number.'], 422);
                }
            }

            $user->fill($data);
            $user->save();

            return response()->json([
                'message' => 'Profile updated successfully',
                'user' => $user,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json(['error' => $e->validator->errors()->first()], 422);
        } catch (Exception $e) {
            Log::error('updateProfile: '.$e->getMessage());

            return response()->json(['error' => 'Error updating profile'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PUT /customer/changePassword
    // ─────────────────────────────────────────────────────────────────────────
    public function changePassword(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $data = $request->validate([
                'current_password' => 'required|string',
                'new_password' => 'required|string|min:6|confirmed',
            ]);

            if (! Hash::check($data['current_password'], $user->password)) {
                return response()->json(['error' => 'Current password is incorrect'], 422);
            }

            $user->password = $data['new_password'];
            $user->save();
            $user->signOutOtherDevices();

            return response()->json(['message' => 'Password changed successfully'], 200);
        } catch (ValidationException $e) {
            return response()->json(['error' => $e->validator->errors()->first()], 422);
        } catch (Exception $e) {
            Log::error('changePassword: '.$e->getMessage());

            return response()->json(['error' => 'Error changing password'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GET /customer/getWishlist
    // ─────────────────────────────────────────────────────────────────────────
    public function getWishlist(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $items = DB::table('wishlists as w')
                ->join('products as p', 'w.product_id', '=', 'p.id')
                ->join('categories as c', 'p.category_id', '=', 'c.id')
                ->leftJoin('brands as b', 'p.brand_id', '=', 'b.id')
                ->where('w.user_id', $user->id)
                ->whereNull('w.deleted_at')
                ->whereNull('p.deleted_at')
                ->where('p.status', 'active')
                ->select(
                    'w.id as wishlist_id',
                    'w.created_at as wishlisted_at',
                    'p.*',
                    'c.name as category_name',
                    'b.name as brand_name'
                )
                ->orderByDesc('w.created_at')
                ->get();
            $photos = ProductPhotos::main($items->pluck('id'));
            OrderStock::showFree($items);
            $items->each(function ($product) use ($photos) {
                $product->minimum_order_quantity = MinimumOrderQuantity::forProduct($product);
                $product->price_tzs = MoneyConverter::toTzs((float) $product->price, $product->currency_code ?? 'TZS');
                $product->primary_image = $photos[$product->id] ?? null;
            });

            return response()->json([
                'message' => 'Wishlist fetched successfully',
                'items' => $items,
            ], 200);
        } catch (Exception $e) {
            Log::error('getWishlist: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching wishlist'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /customer/addToWishlist
    // ─────────────────────────────────────────────────────────────────────────
    public function addToWishlist(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $data = $request->validate([
                'product_id' => 'required|integer|exists:products,id',
            ]);

            $existing = Wishlist::withTrashed()
                ->where('user_id', $user->id)
                ->where('product_id', $data['product_id'])
                ->first();

            if ($existing) {
                if ($existing->trashed()) {
                    $existing->restore();

                    return response()->json(['message' => 'Product added to wishlist'], 201);
                }

                return response()->json(['message' => 'Product already in wishlist'], 200);
            }

            Wishlist::create([
                'user_id' => $user->id,
                'product_id' => $data['product_id'],
            ]);

            return response()->json(['message' => 'Product added to wishlist'], 201);
        } catch (Exception $e) {
            Log::error('addToWishlist: '.$e->getMessage());

            return response()->json(['error' => 'Error updating wishlist'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DELETE /customer/removeFromWishlist/{productId}
    // ─────────────────────────────────────────────────────────────────────────
    public function removeFromWishlist(Request $request, int $productId)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            Wishlist::where('user_id', $user->id)
                ->where('product_id', $productId)
                ->delete();

            return response()->json(['message' => 'Product removed from wishlist'], 200);
        } catch (Exception $e) {
            Log::error('removeFromWishlist: '.$e->getMessage());

            return response()->json(['error' => 'Error updating wishlist'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /customer/addReview
    // ─────────────────────────────────────────────────────────────────────────
    public function addReview(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $data = $request->validate([
                'product_id' => 'required|integer|exists:products,id',
                'rating' => 'required|integer|min:1|max:5',
                'title' => 'nullable|string|max:191',
                'body' => 'nullable|string',
            ]);

            $existing = ProductReview::where('user_id', $user->id)
                ->where('product_id', $data['product_id'])
                ->whereNull('deleted_at')
                ->first();

            if ($existing) {
                $existing->update([
                    'rating' => $data['rating'],
                    'title' => $data['title'] ?? $existing->title,
                    'body' => $data['body'] ?? $existing->body,
                    'is_approved' => false,
                ]);

                return response()->json(['message' => 'Review updated, pending approval'], 200);
            }

            ProductReview::create([
                'product_id' => $data['product_id'],
                'user_id' => $user->id,
                'rating' => $data['rating'],
                'title' => $data['title'] ?? null,
                'body' => $data['body'] ?? null,
                'is_approved' => false,
            ]);

            return response()->json(['message' => 'Review submitted, pending approval'], 201);
        } catch (ValidationException $e) {
            return response()->json(['error' => $e->validator->errors()->first()], 422);
        } catch (Exception $e) {
            Log::error('addReview: '.$e->getMessage());

            return response()->json(['error' => 'Error submitting review'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /customer/deleteAccount
    // Permanently deletes the signed-in customer. Confirmation password required.
    // ─────────────────────────────────────────────────────────────────────────
    public function deleteAccount(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json(['error' => 'You are not authenticated'], 401);
            }

            $data = $request->validate([
                'password' => 'required|string',
            ]);

            if (! Hash::check($data['password'], $user->password)) {
                return response()->json(['error' => 'Password is incorrect'], 422);
            }

            $roleName = DB::table('roles')->where('id', $user->role_id)->value('name');
            if ($roleName !== 'customer') {
                return response()->json(['error' => 'Only customer accounts can be deleted here'], 403);
            }

            DB::transaction(function () use ($user) {
                $user->tokens()->delete();
                DB::table('sessions')->where('user_id', $user->id)->delete();

                if (! empty($user->email)) {
                    DB::table('password_reset_tokens')->where('email', $user->email)->delete();
                }

                Conversations::forget($user);
                QuoteRequests::forget($user);
                CustomerNotice::where('user_id', $user->id)->delete();
                PushDevice::where('user_id', $user->id)->delete();
                Wishlist::where('user_id', $user->id)->forceDelete();
                ProductReview::where('user_id', $user->id)->forceDelete();

                $cartIds = Cart::withTrashed()->where('user_id', $user->id)->pluck('id');
                if ($cartIds->isNotEmpty()) {
                    DB::table('cart_items')->whereIn('cart_id', $cartIds)->delete();
                    Cart::withTrashed()->where('user_id', $user->id)->forceDelete();
                }

                DB::table('orders')
                    ->where('user_id', $user->id)
                    ->update([
                        'customer_name' => 'Deleted account',
                        'customer_email' => null,
                        'customer_phone' => 'removed',
                        'guest_email' => null,
                        'guest_phone' => null,
                        'agent_name' => null,
                        'agent_phone' => null,
                        'updated_at' => now(),
                    ]);

                $user->forceFill([
                    'name' => 'Deleted account',
                    'email' => 'deleted-'.$user->id.'@users.invalid',
                    'country_code' => null,
                    'phone' => null,
                    'password' => Str::random(40),
                    'remember_token' => null,
                ])->save();

                $user->delete();
            });

            return response()->json([
                'message' => 'Your account has been permanently deleted.',
            ], 200);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Exception $e) {
            Log::error('deleteAccount: '.$e->getMessage());

            return response()->json(['error' => 'Could not delete account'], 500);
        }
    }
}
