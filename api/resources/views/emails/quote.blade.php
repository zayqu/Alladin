@use('App\Support\Words')
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{ $asked->number() }}</title>
</head>
<body style="margin:0; padding:0; background:#f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0A0A0A;">
  <div style="max-width:560px; margin:0 auto; padding:24px 16px;">
    <div style="text-align:center; padding:8px 0 24px;"><span style="font-size:20px; font-weight:700;">Alladin</span></div>
    <div style="background:#ffffff; border-radius:12px; border:1px solid #e5e5e5; padding:24px; font-size:15px; line-height:1.6;">
      @if ($quote)
      <h1 style="margin:0 0 12px; font-size:20px;">{{ Words::say($quote->version > 1 ? 'We changed your price' : 'Your price is ready') }}</h1>
      <p style="margin:0 0 16px;">{{ Words::say('Hello {0}!', $asked->user->name) }} {{ Words::say('You asked for: {0}.', number_format($asked->quantity).' '.Words::say($asked->unit).', '.$asked->what) }}</p>
      <div style="background:#fdf5e4; border-radius:8px; padding:16px; margin-bottom:16px;">
        <p style="margin:0; font-weight:600;">{{ $quote->title }}</p>
        <p style="margin:4px 0 0; font-size:22px; font-weight:700;">{{ Words::say('{0} each', 'TZS '.number_format($quote->unit_price_tzs)) }}</p>
        <p style="margin:4px 0 0;">{{ Words::say('{0} for {1}, before shipping', 'TZS '.number_format($quote->totalTzs()), number_format($quote->quantity)) }}</p>
        <p style="margin:8px 0 0; color:#52525b;">{{ Words::say('Valid until {0}.', $quote->valid_until->translatedFormat('j M Y')) }}</p>
      </div>
      <p style="margin:0 0 20px;">{{ Words::say('Open your request to accept, ask for changes, or refuse.') }}</p>
      @else
      <h1 style="margin:0 0 12px; font-size:20px;">A customer asks for a price</h1>
      <p style="margin:0 0 16px;">{{ $asked->user->name }} needs {{ number_format($asked->quantity) }} {{ $asked->unit }}: {{ $asked->what }}.<br>To {{ $asked->deliver_city }}, {{ $asked->deliver_country }}{{ $asked->needed_by ? ', needed by '.$asked->needed_by->format('d M Y') : '' }}.</p>
      @if ($asked->details)<p style="margin:0 0 16px; white-space:pre-line;">{{ $asked->details }}</p>@endif
      @endif
      <div style="text-align:center;"><a href="{{ $url }}" style="display:inline-block; background:#EAAE36; color:#0A0A0A; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">{{ Words::say('Open the request') }}</a></div>
    </div>
    @if ($quote)
    <p style="text-align:center; font-size:12px; color:#a1a1aa; margin-top:20px;">{{ Words::say('This address cannot receive replies.') }} {{ Words::say('Write to us in your account') }}. {{ Words::say('We only talk with you there.') }}</p>
    @endif
  </div>
</body>
</html>
