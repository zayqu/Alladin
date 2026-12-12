<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Services\PesapalGateway;
use App\Support\MinimumOrderQuantity;
use App\Support\MoneyConverter;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class CheckoutController extends Controller
{
    private function resolveOrCreateCart(Request $request): Cart
    {
        $user = $request->user();
        $currencyId = $request->input('currency_id');

        if ($user) {
            $guestToken = $request->header('X-Guest-Token') ?? $request->input('guest_token');
            if ($guestToken) {
                $this->mergeGuestCartIntoUserCart($guestToken, (int) $user->id);
            }

            $cart = Cart::where('user_id', $user->id)->first();
            if (! $cart) {
                $cart = Cart::create([
                    'user_id' => $user->id,
                    'currency_id' => $currencyId,
                ]);
            } elseif ($currencyId) {
                $cart->currency_id = $currencyId;
                $cart->save();
            }

            return $cart;
        }

        $token = $request->header('X-Guest-Token') ?? $request->input('guest_token');
        if (! $token) {
            $token = Str::random(40);
        }

        $cart = Cart::where('guest_token', $token)->first();
        if (! $cart) {
            $cart = Cart::create([
                'guest_token' => $token,
                'currency_id' => $currencyId,
            ]);
        } elseif ($currencyId) {
            $cart->currency_id = $currencyId;
            $cart->save();
        }

        return $cart;
    }

    private function resolveCart(Request $request): ?Cart
    {
        $user = $request->user();
        if ($user) {
            return Cart::where('user_id', $user->id)->first();
        }

        $token = $request->header('X-Guest-Token') ?? $request->input('guest_token');
        if ($token) {
            return Cart::where('guest_token', $token)->first();
        }

        return null;
    }

    public function getOrCreateCart(Request $request)
    {
        try {
            $cart = $this->resolveOrCreateCart($request);

            $items = DB::table('cart_items as ci')
                ->join('products as p', 'ci.product_id', '=', 'p.id')
                ->leftJoin('brands as b', 'p.brand_id', '=', 'b.id')
                ->leftJoin('product_images as pi', function ($join) {
                    $join->on('p.id', '=', 'pi.product_id')
                        ->where('pi.is_primary', '=', true)
                        ->whereNull('pi.deleted_at');
                })
                ->where('ci.cart_id', $cart->id)
                ->whereNull('ci.deleted_at')
                ->whereNull('p.deleted_at')
                ->where(function ($q) {
                    $q->whereNull('p.brand_id')->orWhereNull('b.deleted_at');
                })
                ->select(
                    'ci.*',
                    'p.name as product_name',
                    'p.slug as product_slug',
                    'p.price',
                    'p.currency_code',
                    'p.original_price',
                    'p.original_price_currency',
                    'p.stock_quantity',
                    'p.minimum_order_quantity',
                    'p.description',
                    'b.name as brand_name',
                    DB::raw('COALESCE(pi.image_url, pi.path) as primary_image'),
                    DB::raw('COALESCE(pi.image_url, pi.path) as product_image')
                )
                ->get()
                ->map(function ($line) {
                    $line->minimum_order_quantity = MinimumOrderQuantity::forProduct($line);
                    unset($line->description);
                    $line->price_tzs = MoneyConverter::toTzs(
                        (float) $line->price,
                        $line->currency_code ?? 'TZS'
                    );

                    return $line;
                });

            return response()->json([
                'message' => 'Cart loaded',
                'cart' => $cart,
                'guest_token' => $cart->guest_token,
                'items' => $items,
            ], 200);
        } catch (Exception $e) {
            Log::error('Error loading cart: '.$e->getMessage());

            return response()->json(['error' => 'Error loading cart'], 500);
        }
    }

    public function addCartItem(Request $request)
    {
        try {
            $data = $request->validate([
                'product_id' => 'required|integer|exists:products,id',
                'quantity' => 'required|integer|min:1',
                'currency_id' => 'nullable|integer|exists:currencies,id',
            ]);

            $cart = $this->resolveOrCreateCart($request);

            $product = Product::find($data['product_id']);
            if (! $product || $product->status !== 'active') {
                return response()->json(['error' => 'Product not available'], 422);
            }

            if ($product->stock_quantity < $data['quantity']) {
                return response()->json(['error' => 'Insufficient stock'], 422);
            }

            DB::transaction(function () use ($cart, $product, $data) {
                $existing = CartItem::withTrashed()
                    ->where('cart_id', $cart->id)
                    ->where('product_id', $data['product_id'])
                    ->lockForUpdate()
                    ->first();

                if ($existing) {
                    if ($existing->trashed()) {
                        $existing->restore();
                        $newQty = $data['quantity'];
                    } else {
                        $newQty = $existing->quantity + $data['quantity'];
                    }

                    if ($product->stock_quantity < $newQty) {
                        throw new Exception('Insufficient stock');
                    }

                    $existing->quantity = $newQty;
                    $existing->save();
                } else {
                    CartItem::create([
                        'cart_id' => $cart->id,
                        'product_id' => $data['product_id'],
                        'quantity' => $data['quantity'],
                    ]);
                }
            });

            if (! empty($data['currency_id'])) {
                $cart->currency_id = $data['currency_id'];
                $cart->save();
            }

            return $this->getOrCreateCart($request);
        } catch (Exception $e) {
            if ($e->getMessage() === 'Insufficient stock') {
                return response()->json(['error' => 'Insufficient stock'], 422);
            }
            Log::error('Error adding cart item: '.$e->getMessage());

            return response()->json(['error' => 'Error updating cart'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /updateCartItem — update quantity (0 = remove)
    // ─────────────────────────────────────────────────────────────────────────
    public function updateCartItem(Request $request)
    {
        $data = $request->validate([
            'cart_item_id' => 'required|integer',
            'quantity' => 'required|integer|min:0',
        ]);

        try {
            $cart = $this->resolveCart($request);
            $item = $cart ? CartItem::where('cart_id', $cart->id)->find($data['cart_item_id']) : null;
            if (! $item) {
                return response()->json(['error' => 'Cart item not found'], 404);
            }

            $quantity = (int) $data['quantity'];
            if ($quantity === 0) {
                $item->delete();
            } else {
                $item->quantity = $quantity;
                $item->save();
            }

            return $this->getOrCreateCart($request);
        } catch (Exception $e) {
            Log::error('updateCartItem: '.$e->getMessage());

            return response()->json(['error' => 'Error updating cart item'], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POST /applyCoupon — validate coupon and return discount amount
    // ─────────────────────────────────────────────────────────────────────────
    public function applyCoupon(Request $request)
    {
        try {
            $data = $request->validate([
                'code' => 'required|string|max:64',
                'subtotal_tzs' => 'required|numeric|min:0',
            ]);

            $coupon = Coupon::where('code', strtoupper($data['code']))
                ->where('is_active', true)
                ->whereNull('deleted_at')
                ->first();

            if (! $coupon) {
                return response()->json(['error' => 'Invalid or expired coupon code'], 422);
            }

            if ($coupon->expires_at && $coupon->expires_at->isPast()) {
                return response()->json(['error' => 'This coupon has expired'], 422);
            }

            if ($coupon->usage_limit && $coupon->usage_count >= $coupon->usage_limit) {
                return response()->json(['error' => 'This coupon has reached its usage limit'], 422);
            }

            $subtotal = (float) $data['subtotal_tzs'];

            if ($subtotal < (float) $coupon->minimum_order_tzs) {
                return response()->json([
                    'error' => 'Order minimum for this coupon is TZS '.number_format((float) $coupon->minimum_order_tzs),
                ], 422);
            }

            $discount = 0;
            if ($coupon->type === 'percentage') {
                $discount = $subtotal * ((float) $coupon->value / 100);
                if ($coupon->maximum_discount_tzs) {
                    $discount = min($discount, (float) $coupon->maximum_discount_tzs);
                }
            } else {
                $discount = (float) $coupon->value;
            }

            return response()->json([
                'message' => 'Coupon applied successfully',
                'coupon_id' => $coupon->id,
                'coupon_code' => $coupon->code,
                'discount_tzs' => round($discount, 2),
            ], 200);
        } catch (Exception $e) {
            Log::error('applyCoupon: '.$e->getMessage());

            return response()->json(['error' => 'Error applying coupon'], 500);
        }
    }

    public function checkout(Request $request)
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json([
                    'error' => 'Sign in to place an order.',
                    'code' => 'authentication_required',
                ], 401);
            }

            $data = $request->validate([
                'customer_name' => 'required|string|max:191',
                'customer_phone' => 'required|string|max:32',
                'customer_email' => 'nullable|email',
                'guest_email' => 'nullable|email',
                'guest_phone' => 'nullable|string|max:32',
                'shipping_address_line1' => 'required|string',
                'shipping_city' => 'required|string|max:128',
                'shipping_region' => 'nullable|string|max:128',
                'shipping_country' => 'nullable|string|max:128',
                'shipping_notes' => 'nullable|string',
                'payment_method' => 'required|string|in:pesapal',
                'shipping_fee_tzs' => 'nullable|numeric|min:0',
                'currency_id' => 'nullable|integer|exists:currencies,id',
                'coupon_code' => 'nullable|string|max:64',
                'notes' => 'nullable|string|max:500',
                'privacy_policy_accepted' => 'sometimes|boolean',
            ]);

            // Privacy policy gate — nobody places an order without accepting the
            // current published policy version.
            $policyVersion = StoreSetting::privacyPolicyVersion();
            if ($policyVersion > 0) {
                $policyUser = $request->user();
                $acceptedInRequest = (bool) ($data['privacy_policy_accepted'] ?? false);

                if ($policyUser) {
                    if ((int) $policyUser->privacy_policy_accepted_version < $policyVersion) {
                        if ($acceptedInRequest) {
                            $policyUser->forceFill([
                                'privacy_policy_accepted_version' => $policyVersion,
                                'privacy_policy_accepted_at' => now(),
                            ])->save();
                        } else {
                            return response()->json([
                                'error' => 'You must accept the privacy policy before placing an order.',
                                'code' => 'privacy_policy_required',
                            ], 422);
                        }
                    }
                } elseif (! $acceptedInRequest) {
                    return response()->json([
                        'error' => 'You must accept the privacy policy before placing an order.',
                        'code' => 'privacy_policy_required',
                    ], 422);
                }
            }

            $cart = $this->resolveCart($request);
            if (! $cart) {
                return response()->json(['error' => 'Cart not found. Call getCart or addCartItem first.'], 404);
            }

            $items = DB::table('cart_items as ci')
                ->join('products as p', 'ci.product_id', '=', 'p.id')
                ->where('ci.cart_id', $cart->id)
                ->whereNull('ci.deleted_at')
                ->whereNull('p.deleted_at')
                ->where('p.status', 'active')
                ->select('ci.*', 'p.name as product_name', 'p.price', 'p.currency_code', 'p.stock_quantity', 'p.minimum_order_quantity', 'p.description')
                ->get()
                ->map(function ($line) {
                    $line->price_tzs = MoneyConverter::toTzs(
                        (float) $line->price,
                        $line->currency_code ?? 'TZS'
                    );

                    return $line;
                });

            if ($items->isEmpty()) {
                return response()->json(['error' => 'Cart is empty'], 422);
            }

            foreach ($items as $line) {
                $minimum = MinimumOrderQuantity::forProduct($line);
                if ($line->quantity < $minimum) {
                    return response()->json([
                        'error' => 'Minimum order for '.$line->product_name.' is '.$minimum.' units.',
                        'code' => 'minimum_order_quantity',
                        'product_id' => $line->product_id,
                        'minimum_order_quantity' => $minimum,
                    ], 422);
                }
                if ($line->stock_quantity < $line->quantity) {
                    return response()->json([
                        'error' => 'Insufficient stock for '.$line->product_name,
                    ], 422);
                }
            }

            $subtotal = 0;
            foreach ($items as $line) {
                $subtotal += ((float) $line->price_tzs) * (int) $line->quantity;
            }

            $shippingFee = (float) ($data['shipping_fee_tzs'] ?? 0);

            $coupon = null;
            $discountTzs = 0;
            if (! empty($data['coupon_code'])) {
                $coupon = Coupon::where('code', strtoupper($data['coupon_code']))
                    ->where('is_active', true)
                    ->whereNull('deleted_at')
                    ->first();

                if ($coupon && (! $coupon->expires_at || ! $coupon->expires_at->isPast())) {
                    if (! $coupon->usage_limit || $coupon->usage_count < $coupon->usage_limit) {
                        if ($subtotal >= (float) $coupon->minimum_order_tzs) {
                            if ($coupon->type === 'percentage') {
                                $discountTzs = $subtotal * ((float) $coupon->value / 100);
                                if ($coupon->maximum_discount_tzs) {
                                    $discountTzs = min($discountTzs, (float) $coupon->maximum_discount_tzs);
                                }
                            } else {
                                $discountTzs = (float) $coupon->value;
                            }
                        }
                    }
                }
            }

            $total = $subtotal + $shippingFee - $discountTzs;

            $user = $request->user();

            $order = null;

            $isOnlinePayment = $data['payment_method'] === 'pesapal';

            DB::transaction(function () use ($request, $data, $items, $cart, $user, $subtotal, $shippingFee, $discountTzs, $total, $coupon, $isOnlinePayment, &$order) {
                $orderNumber = 'ALL-'.strtoupper(Str::random(10));

                $currencyId = $data['currency_id'] ?? $cart->currency_id;

                $order = Order::create([
                    'order_number' => $orderNumber,
                    'user_id' => $user?->id,
                    'guest_email' => $data['guest_email'] ?? null,
                    'guest_phone' => $data['guest_phone'] ?? null,
                    'customer_name' => $data['customer_name'],
                    'customer_phone' => $data['customer_phone'],
                    'customer_email' => $data['customer_email'] ?? null,
                    'shipping_address_line1' => $data['shipping_address_line1'],
                    'shipping_city' => $data['shipping_city'],
                    'shipping_region' => $data['shipping_region'] ?? null,
                    'shipping_country' => $data['shipping_country'] ?? 'Tanzania',
                    'shipping_notes' => $data['shipping_notes'] ?? $data['notes'] ?? null,
                    'payment_method' => $data['payment_method'],
                    'payment_status' => $isOnlinePayment ? 'pending' : 'paid',
                    'order_status' => $isOnlinePayment ? 'pending_payment' : 'awaiting_fulfillment',
                    'currency_id' => $currencyId,
                    'current_shipping_location_id' => null,
                    'coupon_id' => $coupon?->id,
                    'coupon_code' => $coupon?->code,
                    'subtotal_tzs' => $subtotal,
                    'shipping_fee_tzs' => $shippingFee,
                    'discount_tzs' => $discountTzs,
                    'total_tzs' => $total,
                ]);

                if ($coupon && ! $isOnlinePayment) {
                    $coupon->increment('usage_count');
                }

                foreach ($items as $line) {
                    $unit = (float) $line->price_tzs;
                    $qty = (int) $line->quantity;
                    OrderItem::create([
                        'order_id' => $order->id,
                        'product_id' => $line->product_id,
                        'product_name' => $line->product_name,
                        'sku' => '',
                        'quantity' => $qty,
                        'unit_price_tzs' => $unit,
                        'line_total_tzs' => $unit * $qty,
                    ]);

                    if (! $isOnlinePayment) {
                        Product::where('id', $line->product_id)->decrement('stock_quantity', $qty);
                    }
                }

                if ($data['payment_method'] === 'cash_on_delivery') {
                    Payment::create([
                        'order_id' => $order->id,
                        'provider' => 'cash_on_delivery',
                        'amount_tzs' => $total,
                        'status' => 'completed',
                    ]);
                } elseif ($data['payment_method'] === 'manual_transfer') {
                    Payment::create([
                        'order_id' => $order->id,
                        'provider' => 'manual_transfer',
                        'amount_tzs' => $total,
                        'status' => 'completed',
                    ]);
                } else {
                    $guestCartToken = $request->header('X-Guest-Token') ?? $request->input('guest_token');
                    Payment::create([
                        'order_id' => $order->id,
                        'provider' => 'pesapal',
                        'amount_tzs' => $total,
                        'status' => 'pending',
                        'raw_payload' => $guestCartToken ? ['guest_cart_token' => $guestCartToken] : null,
                    ]);
                }

                if (! $isOnlinePayment) {
                    CartItem::where('cart_id', $cart->id)->delete();
                    $cart->delete();
                }
            });

            $pesapalPayload = null;
            if ($data['payment_method'] === 'pesapal') {
                $gateway = app(PesapalGateway::class);
                if (! $gateway->isConfigured()) {
                    return response()->json([
                        'error' => 'Pesapal is not configured. Set PESAPAL_* in the API environment.',
                    ], 503);
                }

                try {
                    $session = $gateway->submitOrder($order);
                    $payment = Payment::query()->where('order_id', $order->id)->whereNull('deleted_at')->first();
                    if ($payment && ! empty($session['order_tracking_id'])) {
                        $payment->external_reference = $session['order_tracking_id'];
                        $existing = is_array($payment->raw_payload) ? $payment->raw_payload : [];
                        $guestCartToken = $existing['guest_cart_token'] ?? null;
                        $payment->raw_payload = array_merge(
                            $guestCartToken ? ['guest_cart_token' => $guestCartToken] : [],
                            is_array($session['raw']) ? $session['raw'] : ['response' => $session['raw']]
                        );
                        $payment->save();
                    }

                    $pesapalPayload = [
                        'message' => $session['redirect_url']
                            ? 'Redirect to Pesapal to complete payment.'
                            : 'Pesapal session not started — verify integration.',
                        'order_id' => $order->id,
                        'order_number' => $order->order_number,
                        'amount_tzs' => $total,
                        'checkout_url' => $session['redirect_url'],
                        'order_tracking_id' => $session['order_tracking_id'],
                    ];
                } catch (\Throwable $e) {
                    Log::error('Pesapal checkout start failed: '.$e->getMessage());

                    return response()->json([
                        'error' => $e->getMessage(),
                        'order' => $order,
                    ], 502);
                }
            }

            return response()->json([
                'message' => 'Order placed',
                'order' => $order,
                'pesapal' => $pesapalPayload,
            ], 201);
        } catch (Exception $e) {
            Log::error('Checkout error: '.$e->getMessage());

            return response()->json(['error' => 'Checkout failed'], 500);
        }
    }

    private function mergeGuestCartIntoUserCart(string $guestToken, int $userId): void
    {
        $guestCart = Cart::where('guest_token', $guestToken)->whereNull('user_id')->first();
        if (! $guestCart) {
            return;
        }

        $userCart = Cart::where('user_id', $userId)->first();
        if (! $userCart) {
            $guestCart->user_id = $userId;
            $guestCart->guest_token = null;
            $guestCart->save();

            return;
        }

        DB::transaction(function () use ($guestCart, $userCart) {
            $guestItems = CartItem::where('cart_id', $guestCart->id)->whereNull('deleted_at')->get();
            foreach ($guestItems as $guestItem) {
                $existing = CartItem::withTrashed()
                    ->where('cart_id', $userCart->id)
                    ->where('product_id', $guestItem->product_id)
                    ->first();

                if ($existing) {
                    if ($existing->trashed()) {
                        $existing->restore();
                    }
                    $existing->quantity += $guestItem->quantity;
                    $existing->save();
                    $guestItem->delete();
                } else {
                    $guestItem->cart_id = $userCart->id;
                    $guestItem->save();
                }
            }

            if (! $userCart->currency_id && $guestCart->currency_id) {
                $userCart->currency_id = $guestCart->currency_id;
                $userCart->save();
            }

            $guestCart->delete();
        });
    }
}
