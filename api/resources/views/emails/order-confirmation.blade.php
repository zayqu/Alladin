@use('App\Support\Words')
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{ Words::say($bankDetails ? 'Invoice' : ($order->stock_short ? 'Payment received' : 'Order confirmed')) }}</title>
</head>
<body style="margin:0; padding:0; background:#f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0A0A0A;">
  <div style="max-width:560px; margin:0 auto; padding:24px 16px;">
    <div style="text-align:center; padding:8px 0 24px;">
      <span style="font-size:20px; font-weight:700; letter-spacing:0.5px;">Alladin</span>
    </div>

    <div style="background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e5e5e5;">
      <div style="background:#0A0A0A; color:#ffffff; padding:20px 24px;">
        <p style="margin:0; font-size:13px; color:#EAAE36; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">{{ Words::say($bankDetails ? 'Invoice' : ($order->stock_short ? 'Payment received' : 'Order confirmed')) }}</p>
        <h1 style="margin:6px 0 0; font-size:20px;">{{ $order->customer_name ? Words::say('Thank you, {0}!', $order->customer_name) : Words::say('Thank you!') }}</h1>
      </div>

      <div style="padding:24px;">
        <p style="margin:0 0 16px; font-size:14px; color:#52525b;">
          @if ($bankDetails)
          {{ Words::say('Your order is saved. Send {0} to the bank account below. We prepare your order once the money arrives.', $format($order->total_tzs)) }}
          @elseif ($order->stock_short)
          {{ Words::say('We have received your payment, and your money is safe. Some pieces of this order are sold out right now. We check if we can get them and write to you in your account. If you would rather have your money back, write to us about this order. Please do not pay again.') }}
          @else
          {{ Words::say('We have received your payment and your order is now being prepared.') }}
          @endif
        </p>

        @if ($bankDetails)
        <div style="background:#fdf5e4; border-radius:8px; padding:16px; margin-bottom:20px; font-size:14px; line-height:1.6;">
          <p style="margin:0 0 8px; font-weight:700;">{{ Words::say('Send your payment to') }}</p>
          {!! nl2br(e($bankDetails)) !!}
          <p style="margin:12px 0 0;">{{ Words::say('Payment reference') }}: <strong style="font-size:16px;">{{ $order->order_number }}</strong></p>
          <p style="margin:4px 0 0; color:#52525b;">{{ Words::say('Write this reference when you pay, so we can find your payment.') }}</p>
        </div>
        @endif

        <table style="width:100%; border-collapse:collapse; font-size:14px; margin-bottom:16px;">
          <tr>
            <td style="padding:4px 0; color:#71717a;">{{ Words::say('Order number') }}</td>
            <td style="padding:4px 0; text-align:right; font-weight:600;">{{ $order->order_number }}</td>
          </tr>
          <tr>
            <td style="padding:4px 0; color:#71717a;">{{ Words::say('Order date') }}</td>
            <td style="padding:4px 0; text-align:right;">{{ optional($order->created_at)->translatedFormat('j M Y') }}</td>
          </tr>
          <tr>
            <td style="padding:4px 0; color:#71717a;">{{ Words::say('Payment') }}</td>
            <td style="padding:4px 0; text-align:right;">{{ Words::say($bankDetails ? 'Waiting for your transfer' : 'Paid') }}</td>
          </tr>
          <tr>
            <td style="padding:4px 0; color:#71717a;">{{ Words::say('Customer') }}</td>
            <td style="padding:4px 0; text-align:right;">{{ $order->customer_name }}{{ $order->customer_phone ? ', '.$order->customer_phone : '' }}</td>
          </tr>
        </table>

        <table style="width:100%; border-collapse:collapse; font-size:14px;">
          <thead>
            <tr>
              <th style="text-align:left; padding:8px 0; border-bottom:1px solid #e5e5e5; color:#71717a; font-weight:500;">{{ Words::say('Item') }}</th>
              <th style="text-align:center; padding:8px 0; border-bottom:1px solid #e5e5e5; color:#71717a; font-weight:500;">{{ Words::say('Qty') }}</th>
              <th style="text-align:right; padding:8px 0; border-bottom:1px solid #e5e5e5; color:#71717a; font-weight:500;">{{ Words::say('Total') }}</th>
            </tr>
          </thead>
          <tbody>
            @foreach ($items as $item)
            <tr>
              <td style="padding:10px 0; border-bottom:1px solid #f4f4f5;">{{ $item->product_name }}<br><span style="color:#71717a; font-size:12px;">{{ Words::say('{0} each', $format($item->unit_price_tzs)) }}</span></td>
              <td style="padding:10px 0; border-bottom:1px solid #f4f4f5; text-align:center;">{{ $item->quantity }}</td>
              <td style="padding:10px 0; border-bottom:1px solid #f4f4f5; text-align:right; white-space:nowrap;">{{ $format($item->line_total_tzs) }}</td>
            </tr>
            @endforeach
          </tbody>
        </table>

        <table style="width:100%; border-collapse:collapse; font-size:14px; margin-top:12px;">
          <tr>
            <td style="padding:3px 0; color:#71717a;">{{ Words::say('Subtotal') }}</td>
            <td style="padding:3px 0; text-align:right;">{{ $format($order->subtotal_tzs) }}</td>
          </tr>
          @if ((float) $order->discount_tzs > 0)
          <tr>
            <td style="padding:3px 0; color:#71717a;">{{ Words::say('Discount') }}</td>
            <td style="padding:3px 0; text-align:right;">-{{ $format($order->discount_tzs) }}</td>
          </tr>
          @endif
          <tr>
            <td style="padding:3px 0; color:#71717a;">{{ Words::say('Shipping') }}</td>
            <td style="padding:3px 0; text-align:right;">{{ $order->shipping_by === 'own_agent' ? Words::say('By your own agent') : ((float) $order->shipping_fee_tzs > 0 ? $format($order->shipping_fee_tzs) : Words::say('Not included')) }}</td>
          </tr>
          <tr>
            <td style="padding:10px 0 0; font-weight:700; border-top:1px solid #e5e5e5;">{{ Words::say('Total') }}</td>
            <td style="padding:10px 0 0; text-align:right; font-weight:700; border-top:1px solid #e5e5e5;">{{ $format($order->total_tzs) }}</td>
          </tr>
        </table>

        <p style="margin:16px 0 0; font-size:13px; line-height:1.5; color:#52525b;">
          @if ($order->shipping_by === 'own_agent')
          {{ Words::say('We hand your goods to your agent: {0}.', implode(', ', array_filter([$order->agent_name, $order->agent_phone, $order->agent_mark ? Words::say('shipping mark {0}', $order->agent_mark) : null]))) }} {{ Words::say('You pay your agent for shipping.') }}
          @elseif ((float) $order->shipping_fee_tzs <= 0 && ! (! $bankDetails && $order->stock_short))
          {{ Words::say($order->shipping_speed === 'express' ? 'After packing we send you the express shipping price. You accept and pay it before we ship.' : 'After packing we send you the shipping price. You accept and pay it before we ship.') }}
          @endif
        </p>

        <div style="text-align:center; margin-top:28px;">
          <a href="{{ $storefrontUrl }}/account/orders/{{ $order->id }}" style="display:inline-block; background:#EAAE36; color:#0A0A0A; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px; font-size:14px;">
            {{ Words::say('View your order') }}
          </a>
        </div>
      </div>
    </div>

    <p style="text-align:center; font-size:12px; color:#a1a1aa; margin-top:20px;">
      {{ Words::say($order->shipping_by === 'own_agent' ? 'Your agent’s address' : 'Shipping to') }}: {{ $order->shipping_address_line1 }}, {{ $order->shipping_city }}@if($order->shipping_region), {{ $order->shipping_region }}@endif, {{ $order->shipping_country }}
    </p>
    <p style="text-align:center; font-size:12px; color:#a1a1aa; margin-top:6px;">
      {{ Words::say('This address cannot receive replies. Questions?') }} <a href="{{ $storefrontUrl }}/account/messages/{{ $order->id }}" style="color:#52525b; font-weight:600;">{{ Words::say('Write to us in your account') }}</a>. {{ Words::say('We only talk with you there.') }}
    </p>
  </div>
</body>
</html>
