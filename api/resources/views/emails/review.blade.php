<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>How was your order?</title>
</head>
<body style="margin:0; padding:0; background:#f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0A0A0A;">
  <div style="max-width:560px; margin:0 auto; padding:24px 16px;">
    <div style="text-align:center; padding:8px 0 24px;"><span style="font-size:20px; font-weight:700;">Alladin</span></div>
    <div style="background:#ffffff; border-radius:12px; border:1px solid #e5e5e5; padding:24px; font-size:15px; line-height:1.6;">
      <h1 style="margin:0 0 12px; font-size:20px;">How was your order?</h1>
      <p style="margin:0 0 16px;">Hello {{ $order->customer_name }}, your order {{ $order->order_number }} has arrived. Tell other customers what you think, good or bad. It takes one minute.</p>
      @foreach ($products as [$name, $link])
      <p style="margin:0 0 10px;"><a href="{{ $link }}" style="display:block; background:#fdf5e4; color:#0A0A0A; font-weight:600; text-decoration:none; padding:14px 16px; border-radius:8px;">Review {{ $name }}</a></p>
      @endforeach
      @if ($google)
      <p style="margin:16px 0 0;">You can also <a href="{{ $google }}" style="color:#0A0A0A; font-weight:600;">review our shop on Google</a>.</p>
      @endif
      <p style="margin:16px 0 0;">Something is wrong? <a href="{{ $url }}" style="color:#0A0A0A; font-weight:600;">Open your order</a> and press Report a problem. We want to solve it.</p>
    </div>
    <p style="text-align:center; font-size:12px; color:#a1a1aa; margin-top:20px;">We ask this once for each order. You can switch emails about your orders off in your account.</p>
  </div>
</body>
</html>
