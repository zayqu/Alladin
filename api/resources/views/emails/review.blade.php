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
      <h1 style="margin:0 0 12px; font-size:20px;">{{ Words::say('How was your order?') }}</h1>
      <p style="margin:0 0 16px;">{{ Words::say('Hello {0}!', $order->customer_name) }} {{ Words::say('Your order {0} has arrived. Tell other customers what you think, good or bad. It takes one minute.', $order->order_number) }}</p>
      @foreach ($products as [$name, $link])
      <p style="margin:0 0 10px;"><a href="{{ $link }}" style="display:block; background:#fdf5e4; color:#0A0A0A; font-weight:600; text-decoration:none; padding:14px 16px; border-radius:8px;">{{ Words::say('Write a review: {0}', $name) }}</a></p>
      @endforeach
      @if ($google)
      <p style="margin:16px 0 0;"><a href="{{ $google }}" style="color:#0A0A0A; font-weight:600;">{{ Words::say('Review our shop on Google') }}</a></p>
      @endif
      <p style="margin:16px 0 0;">{{ Words::say('Something is wrong? Open your order and press “Report a problem”. We want to solve it.') }} <a href="{{ $url }}" style="color:#0A0A0A; font-weight:600;">{{ Words::say('Open the order') }}</a></p>
    </div>
    <p style="text-align:center; font-size:12px; color:#a1a1aa; margin-top:20px;">{{ Words::say('We ask this once for each order. You can switch emails about your orders off in your account.') }}</p>
  </div>
</body>
</html>
