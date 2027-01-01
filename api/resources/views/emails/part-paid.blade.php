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
      <h1 style="margin:0 0 12px; font-size:22px;">{{ Words::say('{0} is still missing', $missing) }}</h1>
      <p style="margin:0 0 16px;">{{ Words::say('Hello {0}!', $order->customer_name) }} {{ Words::say('{0} arrived for order {1}. Thank you.', $received, $order->order_number) }}</p>
      <p style="margin:0 0 16px;">{{ Words::say('Please send the rest to the same bank account, with the same order number. Sometimes a bank on the way keeps a fee. If you sent the full amount, write to us.') }}</p>
      <p style="margin:0 0 20px;">{{ Words::say('We pack your order when all of the money is here.') }}</p>
      <a href="{{ $url }}" style="display:block; background:#EAAE36; color:#0A0A0A; font-weight:700; text-align:center; text-decoration:none; padding:14px; border-radius:8px; font-size:16px;">{{ Words::say('Open the order') }}</a>
    </div>
  </div>
</body>
</html>
