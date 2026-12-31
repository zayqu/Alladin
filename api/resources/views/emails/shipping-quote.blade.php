@use('App\Support\Words')
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{ $order->order_number }}</title>
</head>
<body style="margin:0; padding:0; background:#f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0A0A0A;">
  <div style="max-width:560px; margin:0 auto; padding:24px 16px;">
    <div style="text-align:center; padding:8px 0 24px;"><span style="font-size:20px; font-weight:700;">Alladin</span></div>
    <div style="background:#ffffff; border-radius:12px; border:1px solid #e5e5e5; padding:24px; font-size:15px; line-height:1.6;">
      @if ($forOwner)
      <h1 style="margin:0 0 12px; font-size:20px;">{{ $quote->status === 'accepted' ? 'The customer accepted the shipping price' : 'The customer refused the shipping price' }}</h1>
      <p style="margin:0 0 16px;">{{ $order->customer_name }}, order {{ $order->order_number }}, {{ $amount }}.
        {{ $quote->status === 'accepted' ? 'Look for this amount in your bank with reference '.$quote->reference.'. Then mark the shipping as paid.' : 'Message the customer, or send another price.' }}</p>
      @else
      <h1 style="margin:0 0 12px; font-size:20px;">{{ Words::say('Your order is packed') }}</h1>
      <p style="margin:0 0 16px;">{{ Words::say('Hello {0}!', $order->customer_name) }} {{ Words::say($order->shipping_speed === 'express' ? 'This is the express shipping price for order {0} to {1}.' : 'This is the shipping price for order {0} to {1}.', $order->order_number, $order->shipping_city.', '.$order->shipping_country) }}</p>
      <div style="background:#fdf5e4; border-radius:8px; padding:16px; margin-bottom:16px;">
        <p style="margin:0; font-size:22px; font-weight:700;">{{ $amount }}</p>
        @if ($quote->note)<p style="margin:8px 0 0;">{{ $quote->note }}</p>@endif
        <p style="margin:8px 0 0; color:#52525b;">{{ Words::say('Valid until {0}.', $quote->valid_until->translatedFormat('j M Y')) }} {{ Words::say('Import duties and taxes are not included unless written here.') }}</p>
      </div>
      <p style="margin:0 0 20px;">{{ Words::say('Open your order to accept or refuse. Do not send money before you accept. After that you see how to pay.') }}</p>
      @endif
      <div style="text-align:center;"><a href="{{ $url }}" style="display:inline-block; background:#EAAE36; color:#0A0A0A; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">{{ Words::say('Open the order') }}</a></div>
    </div>
    @if (! $forOwner)
    <p style="text-align:center; font-size:12px; color:#a1a1aa; margin-top:20px;">{{ Words::say('This address cannot receive replies. Questions?') }} <a href="{{ $messagesUrl }}" style="color:#52525b; font-weight:600;">{{ Words::say('Write to us in your account') }}</a>. {{ Words::say('We only talk with you there.') }}
    </p>
    @endif
  </div>
</body>
</html>
