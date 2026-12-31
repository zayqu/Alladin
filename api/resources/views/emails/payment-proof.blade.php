@use('App\Support\Words')
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{ $order->order_number }}</title>
</head>
<body style="margin:0; padding:0; background:#f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#1a1a1a;">
  <div style="max-width:560px; margin:0 auto; padding:24px 16px;">
    <div style="background:#ffffff; border-radius:12px; padding:24px; font-size:15px; line-height:1.6;">
      @if ($forOwner)
      <h1 style="margin:0 0 12px; font-size:22px;">A customer says the money is sent</h1>
      <p style="margin:0 0 16px;">{{ $order->customer_name }}, order {{ $order->order_number }}, {{ $amount }}.</p>
      @if ($proof->message)<p style="margin:0 0 16px; padding:14px; background:#f5f5f5; border-radius:8px; white-space:pre-line; overflow-wrap:anywhere;">{{ $proof->message }}</p>@endif
      <p style="margin:0 0 20px;">{{ $proof->file_path ? 'The receipt is attached. ' : '' }}<strong>A receipt can be faked.</strong> First see if this amount is in your bank account. Then open the order and confirm it, or say that it did not arrive.</p>
      @else
      <h1 style="margin:0 0 12px; font-size:22px;">{{ Words::say('Your payment has not arrived yet') }}</h1>
      <p style="margin:0 0 16px;">{{ Words::say('Hello {0}!', $order->customer_name) }} {{ Words::say('We looked for {0} for order {1}, but it is not in our bank account.', $amount, $order->order_number) }}</p>
      <p style="margin:0 0 16px; padding:14px; background:#f5f5f5; border-radius:8px; white-space:pre-line; overflow-wrap:anywhere;">{{ $proof->answer }}</p>
      <p style="margin:0 0 20px;">{{ Words::say('Your order is still saved. Open it to see our bank details or to send another receipt.') }}</p>
      @endif
      <a href="{{ $url }}" style="display:block; background:#EAAE36; color:#0A0A0A; font-weight:700; text-align:center; text-decoration:none; padding:14px; border-radius:8px; font-size:16px;">{{ Words::say('Open the order') }}</a>
    </div>
  </div>
</body>
</html>
