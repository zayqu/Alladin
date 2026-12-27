<title>{{ $title }}</title>
<meta name="description" content="{{ $description }}">
<link rel="canonical" href="{{ $url }}">
@if ($noindex)
<meta name="robots" content="noindex">
@endif
<meta property="og:type" content="{{ $type }}">
<meta property="og:site_name" content="{{ $store->store_name }}">
<meta property="og:title" content="{{ $title }}">
<meta property="og:description" content="{{ $description }}">
<meta property="og:url" content="{{ $url }}">
@if ($image)
<meta property="og:image" content="{{ \App\Support\StorefrontPage::photo($image, 1000) }}">
<meta name="twitter:card" content="summary_large_image">
@endif
@if ($schema)
<script type="application/ld+json">{!! $schema !!}</script>
@endif
