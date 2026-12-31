@use('App\Support\Words')
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Alladin</title>
</head>
<body style="margin:0; padding:0; background:#f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#1a1a1a;">
  <div style="max-width:560px; margin:0 auto; padding:24px 16px;">
    <div style="background:#ffffff; border-radius:12px; padding:24px; font-size:15px; line-height:1.6;">
      <h1 style="margin:0 0 12px; font-size:22px;">{{ $forOwner ? $conversation->user->name.' wrote to you' : Words::say('We wrote to you') }}</h1>
      @if ($conversation->order)<p style="margin:0 0 16px;">{{ Words::say('About order {0}', $conversation->order->order_number) }}</p>@endif
      @if ($chat->product)<p style="margin:0 0 16px;">{{ Words::say('About {0}', $chat->product->name) }}</p>@endif
      @if ($conversation->quoteRequest)<p style="margin:0 0 16px;">{{ Words::say('About price request {0}', $conversation->quoteRequest->number()) }}: {{ $conversation->quoteRequest->what }}</p>@endif
      @if ($chat->body)<p style="margin:0 0 16px; padding:14px; background:#f5f5f5; border-radius:8px; white-space:pre-line; overflow-wrap:anywhere;">{{ $chat->body }}</p>@endif
      @if ($chat->file_path)<p style="margin:0 0 16px;">{{ Words::say($chat->fileKind() === 'pdf' ? 'There is a PDF with this message.' : 'There is a photo with this message.') }}</p>@endif
      <a href="{{ $url }}" style="display:block; margin-top:20px; background:#EAAE36; color:#0A0A0A; font-weight:700; text-align:center; text-decoration:none; padding:14px; border-radius:8px; font-size:16px;">{{ Words::say('Read and answer') }}</a>
    </div>
    @if (! $forOwner)
    <p style="text-align:center; font-size:13px; line-height:1.5; color:#6e6e73; margin-top:20px;">{{ Words::say('We only talk with you inside your account. Someone who writes to you anywhere else and asks for money is not us.') }} {{ Words::say('This address cannot receive replies.') }}</p>
    @endif
  </div>
</body>
</html>
