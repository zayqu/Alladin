<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Proof of handover</title>
</head>
<body style="margin:0; padding:0; background:#f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0A0A0A;">
  <div style="max-width:560px; margin:0 auto; padding:24px 16px;">
    <div style="text-align:center; padding:8px 0 24px;"><span style="font-size:20px; font-weight:700;">Alladin</span></div>
    <div style="background:#ffffff; border-radius:12px; border:1px solid #e5e5e5; padding:24px; font-size:15px; line-height:1.6;">
      <h1 style="margin:0 0 12px; font-size:20px;">Photos and papers of your order</h1>
      <p style="margin:0 0 16px;">Hello {{ $order->customer_name }}, we added photos or papers {{ $agent ? 'about the handover to your agent ('.$agent.')' : 'about the shipping' }} to order {{ $order->order_number }}. They are kept there for you.</p>
      @if ($note)<p style="background:#fdf5e4; border-radius:8px; padding:16px; margin:0 0 16px;">{{ $note }}</p>@endif
      <div style="text-align:center;"><a href="{{ $url }}" style="display:inline-block; background:#EAAE36; color:#0A0A0A; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Open the order</a></div>
    </div>
    <p style="text-align:center; font-size:12px; color:#a1a1aa; margin-top:20px;">This address cannot receive replies. Questions? <a href="{{ $messagesUrl }}" style="color:#52525b; font-weight:600;">Write to us in your account</a>. We only talk with you there.</p>
  </div>
</body>
</html>
