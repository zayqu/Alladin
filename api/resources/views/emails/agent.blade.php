<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Shipping</title>
</head>
<body style="margin:0; padding:0; background:#f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0A0A0A;">
  <div style="max-width:560px; margin:0 auto; padding:24px 16px;">
    <div style="text-align:center; padding:8px 0 24px;"><span style="font-size:20px; font-weight:700;">Alladin</span></div>
    <div style="background:#ffffff; border-radius:12px; border:1px solid #e5e5e5; padding:24px; font-size:15px; line-height:1.6;">
      @if ($about === 'price')
      <h1 style="margin:0 0 12px; font-size:20px;">What does it cost to ship this?</h1>
      <p style="margin:0 0 16px;">Hello {{ $job->agent->name }}, order {{ $order->order_number }} goes to {{ $order->shipping_city }}, {{ $order->shipping_country }}: {{ $job->cartons }} {{ $job->cartons === 1 ? 'carton' : 'cartons' }}, {{ $job->weight_kg }} kg{{ $job->volume_m3 ? ', '.$job->volume_m3.' m³' : '' }}{{ $order->shipping_speed === 'express' ? '. The customer wants express' : '' }}. Please give us your price.</p>
      @elseif ($about === 'collect')
      <h1 style="margin:0 0 12px; font-size:20px;">The goods are ready for you</h1>
      <p style="margin:0 0 16px;">Hello {{ $job->agent->name }}, the shipping of order {{ $order->order_number }} is paid. Please collect the goods. The address of the customer is on the page of this order.</p>
      @else
      <h1 style="margin:0 0 12px; font-size:20px;">A shipping price for order {{ $order->order_number }}</h1>
      <p style="margin:0 0 16px;">{{ $job->agent->name }} asks {{ $job->currency_code }} {{ number_format($job->amount, 2) }}, {{ $job->travel_time }}. Compare the prices, then send the customer your own.</p>
      @endif
      <div style="text-align:center;"><a href="{{ $url }}" style="display:inline-block; background:#EAAE36; color:#0A0A0A; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Open the order</a></div>
    </div>
    <p style="text-align:center; font-size:12px; color:#a1a1aa; margin-top:20px;">This address cannot receive replies.</p>
  </div>
</body>
</html>
