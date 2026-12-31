<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{ $order->order_number }}</title>
</head>
<body style="margin:0; padding:0; background:#f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#1a1a1a;">
  <div style="max-width:560px; margin:0 auto; padding:24px 16px;">
    <div style="background:#ffffff; border-radius:12px; padding:24px;">
      <h1 style="margin:0; font-size:22px;">{{ $transfer ? 'Bank transfer to check' : 'A paid order came in' }}</h1>
      <p style="margin:8px 0 20px; font-size:15px; line-height:1.5; color:#525252;">
        @if ($transfer)
        A customer chose to pay by bank transfer. Look for this amount and reference in your bank account. When the money is there, open the order and set the payment to Paid.
        @else
        {{ $order->stock_short ? 'The payment is confirmed, but the pieces were sold to someone else before the money came. Get more, or talk to the customer about a refund.' : 'The payment is confirmed. The order is ready to prepare.' }}
        @endif
      </p>

      <table style="width:100%; border-collapse:collapse; font-size:15px;">
        @foreach (array_filter([
          'Amount' => $total,
          'Reference' => $order->order_number,
          'Customer' => $order->customer_name,
          'Phone' => $order->customer_phone,
          'Email' => $order->customer_email ?: $order->guest_email,
          'Shipping' => $order->shipping_by === 'own_agent' ? 'The customer’s own agent: '.implode(', ', array_filter([$order->agent_name, $order->agent_phone, $order->agent_mark ? 'mark '.$order->agent_mark : null])) : 'Alladin'.($order->shipping_speed === 'express' ? ', EXPRESS' : '').'. Send the price after packing',
          'Deliver to' => implode(', ', array_filter([$order->shipping_address_line1, $order->shipping_city, $order->shipping_region, $order->shipping_country])),
        ]) as $label => $value)
        <tr>
          <td style="padding:9px 12px 9px 0; border-bottom:1px solid #e5e5e5; color:#6b6b6b; vertical-align:top; white-space:nowrap;">{{ $label }}</td>
          <td style="padding:9px 0; border-bottom:1px solid #e5e5e5; text-align:right; font-weight:600;">{{ $value }}</td>
        </tr>
        @endforeach
      </table>

      <p style="margin:20px 0 4px; font-size:14px; color:#6b6b6b;">Items</p>
      @foreach ($items as $item)
      <p style="margin:0; padding:4px 0; font-size:15px;">{{ $item->quantity }} × {{ $item->product_name }}</p>
      @endforeach

      <a href="{{ $adminUrl }}/orders/view/{{ $order->id }}" style="display:block; margin-top:24px; background:#EAAE36; color:#0A0A0A; font-weight:700; text-align:center; text-decoration:none; padding:14px; border-radius:8px; font-size:16px;">Open the order</a>
    </div>
  </div>
</body>
</html>
