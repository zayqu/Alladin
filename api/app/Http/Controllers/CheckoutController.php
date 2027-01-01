<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Services\OrderMailer;
use App\Services\OrderPaymentFulfillmentService;
use App\Services\OrderPaymentStarter;
use App\Services\OrderStock;
use App\Services\QuoteRequests;
use App\Support\CartPrice;
use App\Support\CheckoutGateways;
use App\Support\CheckoutRefused;
use App\Support\CouponDiscount;
use App\Support\DeliveryDetails;
use App\Support\MinimumOrderQuantity;
use App\Support\OrderedCartLines;
use App\Support\ProductColors;
use App\Support\ProductPhotos;
use App\Support\ReviewedBasket;
use App\Support\ShippingChoice;
use Exception;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class CheckoutController extends Controller
{
    private const COLOR_NOT_CHOSEN = 'colour not chosen';

    /** "Buy now": what the customer chose on the product page, instead of the cart. */
    private const CHOSEN_RULES = [
        'items' => 'nullable|array|max:50',
        'items.*.product_id' => 'required|integer',
        'items.*.color' => 'nullable|string|max:40',
        'items.*.quantity' => 'required|integer|min:1|max:1000000',
    ];

    /** The product's stock is shared by all its colours. */
    private function otherColors(Cart $cart, int $productId, string $color): int
    {
        return (int) CartItem::where('cart_id', $cart->id)->where('product_id', $productId)->where('color', '!=', $color)->sum('quantity');
    }

    private bool $combined = false;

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
            // A closed cart may still hold this token (it moved to an account at sign-in): free it, or no new cart could be made.
            Cart::onlyTrashed()->where('guest_token', $token)->update(['guest_token' => null]);
            $cart = Cart::createOrFirst(['guest_token' => $token], ['currency_id' => $currencyId]);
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

    /** Only what is on sale: the same rule for the cart page, "Buy now" and placing the order. */
    private function onSale(Builder $query): Builder
    {
        return $query->leftJoin('brands as b', 'p.brand_id', '=', 'b.id')
            ->whereNull('p.deleted_at')
            ->where('p.status', 'active')
            ->where(fn ($q) => $q->whereNull('p.brand_id')->orWhereNull('b.deleted_at'))
            ->addSelect([
                'p.name as product_name', 'p.slug as product_slug', 'p.price', 'p.currency_code', 'p.original_price',
                'p.original_price_currency', 'p.stock_quantity', 'p.minimum_order_quantity', 'p.description', 'b.name as brand_name',
            ]);
    }

    private function savedLines(Cart $cart): Collection
    {
        $lines = $this->onSale(DB::table('cart_items as ci')->join('products as p', 'ci.product_id', '=', 'p.id')->select('ci.*'))
            ->where('ci.cart_id', $cart->id)
            ->whereNull('ci.deleted_at')
            ->get();
        OrderStock::showFree($lines, 'product_id');

        return $lines;
    }

    /** Lines chosen on a product page. They look like cart lines, but nothing is saved. */
    private function chosenLines(array $chosen): Collection
    {
        $products = $this->onSale(DB::table('products as p')->select('p.id as product_id'))
            ->whereIn('p.id', array_column($chosen, 'product_id'))->get()->keyBy('product_id');
        OrderStock::showFree($products, 'product_id');

        $lines = collect();
        foreach ($chosen as $line) {
            $product = $products[$line['product_id']] ?? null;
            if (! $product) {
                throw ValidationException::withMessages(['items' => 'This product is no longer available.']);
            }
            $color = $this->colorFor((int) $product->product_id, $line['color'] ?? null);
            if ($color === null) {
                throw ValidationException::withMessages(['items' => 'This colour is no longer available. Please choose another.']);
            }
            $key = $product->product_id.'|'.$color;
            $lines[$key] ??= (object) ((array) $product + ['id' => null, 'color' => $color, 'quantity' => 0]);
            $lines[$key]->quantity += (int) $line['quantity'];
        }

        return $lines->values();
    }

    /** The product's own spelling, empty for a product without colours, null when it does not come in this colour. */
    private function colorFor(int $productId, ?string $wanted): ?string
    {
        if (filled($wanted)) {
            return ProductColors::match($productId, $wanted);
        }

        // Left out by older app versions; the line then says the colour still has to be chosen.
        return ProductColors::of($productId) === [] ? '' : self::COLOR_NOT_CHOSEN;
    }

    private function priced(Collection $lines, CartPrice $prices): Collection
    {
        return $lines->map(function ($line) use ($prices) {
            $line->price_tzs = $prices->tzs($line);
            $line->plain_name = $line->product_name;
            $line->product_name = ProductColors::label($line->product_name, $line->color);

            return $line;
        });
    }

    /** @return array<string, mixed>|null why these lines cannot be ordered */
    private function orderProblem(Collection $items): ?array
    {
        foreach ($items as $line) {
            // Its currency has no exchange rate: never count it as free.
            if (! ($line->price_tzs > 0)) {
                return ['error' => 'We can’t show a price for '.$line->product_name.' right now. Remove it, or write to us for a price.', 'code' => 'price_missing', 'product_id' => $line->product_id];
            }
            $minimum = MinimumOrderQuantity::forProduct($line);
            $units = $items->where('product_id', $line->product_id)->sum('quantity');
            if ($units < $minimum) {
                return [
                    'error' => 'Minimum order for '.$line->plain_name.' is '.$minimum.' units'.($line->color === '' ? '.' : ', all colours together.'),
                    'code' => 'minimum_order_quantity',
                    'product_id' => $line->product_id,
                    'minimum_order_quantity' => $minimum,
                ];
            }
            if ($line->stock_quantity < $units) {
                return ['error' => 'Insufficient stock for '.$line->product_name, 'code' => 'sold_out', 'product_id' => $line->product_id, 'free' => (int) $line->stock_quantity];
            }
            if ($line->color !== '' && $line->color !== self::COLOR_NOT_CHOSEN && ProductColors::match($line->product_id, $line->color) === null) {
                return [
                    'error' => $line->product_name.' is no longer available in this colour. Remove it and choose another.',
                    'code' => 'color_unavailable',
                    'product_id' => $line->product_id,
                ];
            }
        }

        return null;
    }

    /** POST /getBuyNow: what "Buy now" would order, with prices. Saves nothing and leaves the cart alone. */
    public function getBuyNow(Request $request)
    {
        $data = $request->validate(['quote_id' => 'nullable|integer', 'items' => 'required_without:quote_id|array|max:50', 'currency_id' => 'nullable|integer|exists:currencies,id'] + self::CHOSEN_RULES);
        if (! empty($data['quote_id'])) {
            $line = app(QuoteRequests::class)->line((int) $data['quote_id'], $request->user()?->id);

            return response()->json(['items' => [['id' => 'quote', 'product_image' => ProductPhotos::ofQuotes([$line->quote_id])[$line->quote_id] ?? null] + (array) $line]]);
        }
        $items = $this->priced($this->chosenLines($data['items']), new CartPrice);
        if ($problem = $this->orderProblem($items)) {
            return response()->json($problem, 422);
        }
        $items->each(function ($line) {
            $line->id = $line->product_id.'|'.$line->color;
            unset($line->description);
        });
        ProductPhotos::onLines($items, 'primary_image', 'product_image');

        return response()->json(['items' => $items]);
    }

    public function getOrCreateCart(Request $request)
    {
        try {
            $cart = $this->resolveOrCreateCart($request);
            $prices = new CartPrice;

            $items = $this->savedLines($cart);
            $units = $items->groupBy('product_id')->map->sum('quantity');
            $items = $items->map(function ($line) use ($prices, $units) {
                // The minimum counts all colours together, so each line only has to add what the others leave open.
                $line->minimum_order_quantity = max(1, MinimumOrderQuantity::forProduct($line) - ($units[$line->product_id] - $line->quantity));
                unset($line->description);
                $line->price_tzs = $prices->tzs($line);
                $line->product_name = ProductColors::label($line->product_name, $line->color);

                return $line;
            });
            ProductPhotos::onLines($items, 'primary_image', 'product_image');

            return response()->json([
                'message' => 'Cart loaded',
                'cart' => $cart,
                'guest_token' => $cart->guest_token,
                'items' => $items,
                // Things chosen before signing in just joined an older cart: the customer should look at the quantities.
                'combined' => $this->combined,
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
                'color' => 'nullable|string|max:40',
                'quantity' => 'required|integer|min:1',
                'currency_id' => 'nullable|integer|exists:currencies,id',
            ]);

            $cart = $this->resolveOrCreateCart($request);

            $product = Product::find($data['product_id']);
            if (! $product || $product->status !== 'active') {
                return response()->json(['error' => 'Product not available'], 422);
            }

            $color = $this->colorFor($product->id, $data['color'] ?? null);
            if ($color === null) {
                return response()->json(['error' => 'This colour is no longer available. Please choose another.'], 422);
            }

            $minimum = MinimumOrderQuantity::forProduct($product);
            $free = max(0, $product->stock_quantity - (OrderStock::held([$product->id])[$product->id] ?? 0));
            if ($free < max($minimum, $data['quantity'])) {
                return response()->json(['error' => 'Insufficient stock'], 422);
            }

            // With several colours the customer mixes them freely; the cart and checkout ask for the minimum in total.
            if ($color !== '') {
                $minimum = 1;
            }

            DB::transaction(function () use ($cart, $product, $data, $minimum, $color, $free) {
                $existing = CartItem::withTrashed()
                    ->where('cart_id', $cart->id)
                    ->where('product_id', $data['product_id'])
                    ->where('color', $color)
                    ->lockForUpdate()
                    ->first();

                if ($existing) {
                    if ($existing->trashed()) {
                        $existing->restore();
                        $newQty = $data['quantity'];
                    } else {
                        $newQty = $existing->quantity + $data['quantity'];
                    }

                    // The cart always holds at least the product's minimum order.
                    $newQty = max($minimum, $newQty);

                    if ($free < $newQty + $this->otherColors($cart, $product->id, $color)) {
                        throw new Exception('Insufficient stock');
                    }

                    $existing->quantity = $newQty;
                    $existing->save();
                } else {
                    $newQty = max($minimum, $data['quantity']);
                    if ($free < $newQty + $this->otherColors($cart, $product->id, $color)) {
                        throw new Exception('Insufficient stock');
                    }

                    CartItem::create([
                        'cart_id' => $cart->id,
                        'product_id' => $data['product_id'],
                        'color' => $color,
                        'quantity' => $newQty,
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
                $product = Product::find($item->product_id);
                $item->quantity = max($quantity, $product && $item->color === '' ? MinimumOrderQuantity::forProduct($product) : 1);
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

            ['coupon' => $coupon, 'discount' => $discount, 'error' => $error] = CouponDiscount::for($data['code'], (float) $data['subtotal_tzs']);
            if ($error) {
                return response()->json(['error' => $error], 422);
            }

            return response()->json([
                'message' => 'Coupon applied successfully',
                'coupon_id' => $coupon->id,
                'coupon_code' => $coupon->code,
                'discount_tzs' => $discount,
            ], 200);
        } catch (Exception $e) {
            Log::error('applyCoupon: '.$e->getMessage());

            return response()->json(['error' => 'Error applying coupon'], 500);
        }
    }

    /** Payment methods switched on in Admin → Payments → Gateways and able to take payments. */
    public function getPaymentMethodsPublic()
    {
        return response()->json([
            'payment_methods' => CheckoutGateways::available(),
            'paypal_client_id' => CheckoutGateways::isAvailable('paypal') ? CheckoutGateways::service('paypal')->clientId() : null,
        ], 200);
    }

    /** Country and region lists, and where the customer's last order went. */
    public function getDeliveryOptions(Request $request)
    {
        $orders = fn (string $by) => Order::query()->where('user_id', $request->user()->id)->where('shipping_by', $by)->latest('id');
        $last = $orders(ShippingChoice::ALLADIN)->first([
            'customer_name', 'customer_phone', 'shipping_address_line1', 'shipping_city', 'shipping_region', 'shipping_country',
        ])?->toArray();

        // Older orders may hold details that would no longer be accepted.
        if ($last && DeliveryDetails::check($last) !== []) {
            $last = null;
        }

        return response()->json([
            'countries' => array_values(config('delivery.countries')),
            'country' => DeliveryDetails::countryFromTimezone((string) $request->query('timezone'), $request->user()->country_code),
            // Older apps look here for a list of regions.
            'regions' => (object) [],
            'last' => $last,
            'last_agent' => $orders(ShippingChoice::OWN_AGENT)->first(['agent_name', 'agent_phone', 'agent_mark', 'shipping_address_line1 as agent_address', 'shipping_city as agent_city']),
        ]);
    }

    /** Places the order once: the same decision sent again, after a lost answer or by a double tap, finds the same order. */
    public function checkout(Request $request)
    {
        $sent = Validator::make($request->all(), ReviewedBasket::RULES + self::CHOSEN_RULES + ['quote_id' => 'nullable|integer', 'coupon_code' => 'nullable|string|max:64']);
        $key = $request->user() && $sent->passes() ? ReviewedBasket::key($sent->validated()) : null;
        if ($key && $order = $this->placedBefore($request, $key)) {
            return $order;
        }
        $answer = $this->placeOrder($request, $key);

        // Refused only because the first one was just saved: its pieces are taken and its cart is empty.
        return $key && $answer->status() >= 400 && ! isset($answer->getData(true)['order']) ? $this->placedBefore($request, $key) ?? $answer : $answer;
    }

    private function placedBefore(Request $request, string $key): ?JsonResponse
    {
        $order = Order::where('user_id', $request->user()->id)->where('checkout_key', $key)->first();
        if (! $order) {
            return null;
        }
        $payment = ['method' => $order->payment_method, 'checkout_url' => null, 'instructions' => null];
        if ($order->order_status === 'pending_payment' && CheckoutGateways::needsInstructions($order->payment_method)) {
            // The first try may have stopped before the invoice; every email still goes out once.
            $payment = app(OrderPaymentStarter::class)->start($order, $order->payment_method);
        }

        return response()->json(['message' => 'Order placed', 'order' => $order, 'payment' => $payment, 'already_placed' => true]);
    }

    private function placeOrder(Request $request, ?string $key): JsonResponse
    {
        try {
            $user = $request->user();
            if (! $user) {
                return response()->json([
                    'error' => 'Sign in to place an order.',
                    'code' => 'authentication_required',
                ], 401);
            }
            if (StoreSetting::current()->maintenance_mode) {
                return response()->json(['error' => 'We take no new orders right now. Your cart is saved. Please come back soon.', 'code' => 'orders_paused'], 503);
            }
            // Written into the store apps from before version 1.1.0: they know no other way to pay, and show prices wrongly.
            if ($request->input('payment_method') === 'pesapal') {
                return response()->json(['error' => 'This version of the app is too old to place orders. Nothing was ordered or paid. Please order at '.preg_replace('#^https?://(www\.)?#', '', rtrim(config('app.storefront_url'), '/')).' and sign in with the same account.', 'code' => 'app_too_old'], 422);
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
                'payment_method' => 'required|string|max:64',
                'currency_id' => 'nullable|integer|exists:currencies,id',
                'coupon_code' => 'nullable|string|max:64',
                'quote_id' => 'nullable|integer',
                'notes' => 'nullable|string|max:500',
                'privacy_policy_accepted' => 'sometimes|boolean',
            ] + self::CHOSEN_RULES + ShippingChoice::RULES + ReviewedBasket::RULES);

            $problems = ShippingChoice::check($data);
            // Older apps leave the country out.
            $data['shipping_country'] ??= DeliveryDetails::countryFromPhoneCode($user->country_code);
            $problems += DeliveryDetails::check($data);
            if ($data['shipping_by'] === ShippingChoice::OWN_AGENT && isset($problems['shipping_address_line1'])) {
                $problems['shipping_address_line1'] = ShippingChoice::AGENT_ADDRESS;
            }
            if ($problems !== []) {
                return response()->json([
                    'error' => reset($problems),
                    'code' => 'invalid_delivery_details',
                    'errors' => $problems,
                ], 422);
            }

            if (! CheckoutGateways::isAvailable($data['payment_method'])) {
                return response()->json([
                    'error' => 'This payment method is not available right now. Please choose another or try again later.',
                    'code' => 'payment_method_unavailable',
                ], 422);
            }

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

            // An accepted price request brings its own line and price; stock and coupons do not touch it.
            $quoteId = $data['quote_id'] ?? null;
            if ($quoteId) {
                $data['items'] = $data['coupon_code'] = null;
            }
            $direct = $quoteId || ! empty($data['items']);
            $cart = $direct ? null : $this->resolveCart($request);
            if (! $direct && ! $cart) {
                return response()->json(['error' => 'Cart not found. Call getCart or addCartItem first.'], 404);
            }

            $currencyId = $data['currency_id'] ?? $cart?->currency_id;
            $prices = new CartPrice;
            $items = $quoteId ? collect([app(QuoteRequests::class)->line((int) $quoteId, $user->id)])
                : $this->priced($direct ? $this->chosenLines($data['items']) : $this->savedLines($cart), $prices);

            // Before anything else: the order may only hold what the customer saw. Older apps do not say what they showed.
            $changes = $quoteId ? [] : ReviewedBasket::changes($data['reviewed'] ?? null, $items);
            if ($changes !== [] && $items->isNotEmpty()) {
                return response()->json(['error' => implode(' ', $changes).' Look at your order again, then place it.', 'code' => 'basket_changed', 'changes' => $changes], 409);
            }
            if ($items->isEmpty()) {
                return response()->json(['error' => 'Cart is empty'], 422);
            }
            if (! $quoteId && $problem = $this->orderProblem($items)) {
                return response()->json($problem, 422);
            }

            $subtotal = 0;
            foreach ($items as $line) {
                $subtotal += ((float) $line->price_tzs) * (int) $line->quantity;
            }
            if ($subtotal > Order::MOST_TZS) {
                return response()->json(['error' => 'This order is too big for one payment. Write to us, and we arrange it with you.', 'code' => 'too_big'], 422);
            }

            $order = null;

            DB::transaction(function () use ($data, $items, $currencyId, $user, $subtotal, $quoteId, $key, &$order) {
                // Checked again with the products locked: two people may order the last pieces at the same moment.
                $free = OrderStock::lockFree($items->pluck('product_id')->filter());
                if ($key && Order::where('user_id', $user->id)->where('checkout_key', $key)->exists()) {
                    throw new RuntimeException('Placed a moment ago.');
                }
                foreach ($items->whereNotNull('product_id')->groupBy('product_id') as $productId => $lines) {
                    if (($free[$productId] ?? 0) < $lines->sum('quantity')) {
                        throw ValidationException::withMessages(['items' => 'Someone else just ordered '.$lines[0]->plain_name.'. '.($free[$productId] ?? 0).' left.']);
                    }
                }

                $coupon = ['coupon' => null, 'discount' => 0, 'error' => null];
                if (! empty($data['coupon_code'])) {
                    $coupon = CouponDiscount::for($data['coupon_code'], $subtotal, lock: true);
                    // Never at another price than the one on screen.
                    if ($coupon['error']) {
                        throw new CheckoutRefused(['error' => $coupon['error'].'. Remove the coupon or use another one.', 'code' => 'coupon_problem'], 422);
                    }
                }
                // Shipping is never part of this: Alladin prices it after packing, or the customer's own agent ships.
                $total = $subtotal - $coupon['discount'];
                if (isset($data['reviewed_total_tzs']) && abs($data['reviewed_total_tzs'] - $total) >= 1) {
                    throw new CheckoutRefused([
                        'error' => 'The total is TZS '.number_format($total).' now, not TZS '.number_format($data['reviewed_total_tzs']).'. Look at your order again, then place it.',
                        'code' => 'basket_changed', 'discount_tzs' => $coupon['discount'],
                    ], 409);
                }

                $orderNumber = 'ALL-'.strtoupper(Str::random(10));

                $order = Order::create([
                    'order_number' => $orderNumber,
                    'checkout_key' => $key,
                    'user_id' => $user?->id,
                    'guest_email' => $data['guest_email'] ?? null,
                    'guest_phone' => $data['guest_phone'] ?? null,
                    'customer_name' => $data['customer_name'],
                    'customer_phone' => $data['customer_phone'],
                    'customer_email' => $data['customer_email'] ?? null,
                    'shipping_address_line1' => $data['shipping_address_line1'],
                    'shipping_city' => $data['shipping_city'],
                    'shipping_region' => $data['shipping_region'] ?? null,
                    'shipping_country' => $data['shipping_country'],
                    'shipping_notes' => $data['shipping_notes'] ?? $data['notes'] ?? null,
                    'shipping_by' => $data['shipping_by'],
                    'shipping_speed' => $data['shipping_speed'],
                    'agent_name' => $data['agent_name'],
                    'agent_phone' => $data['agent_phone'],
                    'agent_mark' => $data['agent_mark'],
                    'payment_method' => $data['payment_method'],
                    'payment_status' => 'pending',
                    'order_status' => 'pending_payment',
                    'currency_id' => $currencyId,
                    'current_shipping_location_id' => null,
                    'coupon_id' => $coupon['coupon']?->id,
                    'coupon_code' => $coupon['coupon']?->code,
                    'subtotal_tzs' => $subtotal,
                    'discount_tzs' => $coupon['discount'],
                    'total_tzs' => $total,
                    'reserved_until' => $quoteId ? null : OrderStock::holdEnds(),
                ]);

                foreach ($items as $line) {
                    $unit = (float) $line->price_tzs;
                    $qty = (int) $line->quantity;
                    OrderItem::create([
                        'order_id' => $order->id,
                        'product_id' => $line->product_id,
                        'quote_id' => $line->quote_id ?? null,
                        'product_name' => $line->product_name,
                        'color' => $line->color ?: null,
                        'sku' => '',
                        'quantity' => $qty,
                        'unit_price_tzs' => $unit,
                        'line_total_tzs' => $unit * $qty,
                    ]);
                }

                if ($quoteId) {
                    app(QuoteRequests::class)->accept((int) $quoteId, $order);
                }

                Payment::create([
                    'order_id' => $order->id,
                    'provider' => $data['payment_method'],
                    'amount_tzs' => $total,
                    'status' => 'pending',
                    'raw_payload' => OrderedCartLines::remember($items),
                ]);
            });

            // A coupon paid for everything: there is no money to wait for.
            if ((float) $order->total_tzs <= 0) {
                app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order);
                OrderMailer::queue($order->id, OrderMailer::OWNER_PAID);

                return response()->json(['message' => 'Order placed', 'order' => $order, 'payment' => ['method' => $order->payment_method, 'checkout_url' => null, 'instructions' => null]], 201);
            }

            // Stock, coupon use and the paid status are only applied once payment is confirmed.
            try {
                $payment = app(OrderPaymentStarter::class)->start($order, $data['payment_method'], $request->boolean('from_app'));
            } catch (\Throwable $e) {
                Log::error('Payment could not start: '.$e->getMessage(), ['order_id' => $order->id]);

                return response()->json(['error' => OrderPaymentStarter::FAILED, 'order' => $order], 502);
            }

            return response()->json([
                'message' => 'Order placed',
                'order' => $order,
                'payment' => $payment,
            ], 201);
        } catch (CheckoutRefused $e) {
            return response()->json($e->answer, $e->status);
        } catch (ValidationException $e) {
            return response()->json(['error' => $e->validator->errors()->first(), 'errors' => array_map(fn (array $messages) => $messages[0], $e->errors())], 422);
        } catch (Exception $e) {
            Log::error('Checkout error: '.$e->getMessage());

            return response()->json(['error' => 'Checkout failed'], 500);
        }
    }

    private function mergeGuestCartIntoUserCart(string $guestToken, int $userId): void
    {
        DB::transaction(function () use ($guestToken, $userId) {
            // Two requests arrive together right after sign-in: the second waits here, then finds nothing left to move.
            $guestCart = Cart::where('guest_token', $guestToken)->whereNull('user_id')->lockForUpdate()->first();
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

            $guestItems = CartItem::where('cart_id', $guestCart->id)->whereNull('deleted_at')->get();
            $this->combined = $guestItems->isNotEmpty() && CartItem::where('cart_id', $userCart->id)->exists();
            foreach ($guestItems as $guestItem) {
                $existing = CartItem::withTrashed()
                    ->where('cart_id', $userCart->id)
                    ->where('product_id', $guestItem->product_id)
                    ->where('color', $guestItem->color)
                    ->first();

                if ($existing) {
                    if ($existing->trashed()) {
                        $existing->restore();
                        $existing->quantity = 0;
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

            $guestCart->guest_token = null;
            $guestCart->save();
            $guestCart->delete();
        });
    }
}
