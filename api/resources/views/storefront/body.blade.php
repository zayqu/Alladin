{{-- Shown until the shop itself has loaded, with the same classes, so nothing jumps. --}}
@php($photo = fn ($url, $width) => \App\Support\StorefrontPage::photo($url, $width))
<div class="min-h-screen" style="background:var(--bg-base);color:var(--text-primary)">
<header class="border-b" style="background:var(--bg-elevated);border-color:var(--border)"><div class="store-container store-header-mobile flex items-center gap-2" style="min-height:3.75rem"><a href="/" class="flex items-center gap-2"><img src="{{ $logo }}" alt="" width="36" height="36" class="h-9 w-9 object-contain"><span class="text-xl font-semibold tracking-tight">{{ $store->store_name }}</span></a><nav class="ml-auto flex gap-4 text-sm"><a href="/products">Shop</a><a href="/categories">Categories</a></nav></div><div class="store-container store-header-mobile-tools md:hidden"><div style="height:2.75rem;background:var(--bg-muted);border-radius:var(--radius-sm)"></div></div></header>
<main class="store-container store-main-with-mobile-nav md:py-8">
@if ($crumbs)
<nav class="store-breadcrumb mb-3">@foreach ($crumbs as [$to, $name])<a href="{{ $to }}">{{ $name }}</a>@endforeach</nav>
@endif
<h1 class="store-page-title mb-4">{{ $heading }}</h1>
@if ($image && $type === 'product')
<div class="product-photo mb-4 border" style="background:var(--photo-bg);border-color:var(--border);border-radius:var(--radius-md)"><img src="{{ $photo($image, 540) }}" alt="{{ $heading }}" class="h-full w-full object-contain" fetchpriority="high"></div>
@endif
@if ($text)
<p class="mb-6 whitespace-pre-line" style="color:var(--text-secondary)">{{ $text }}</p>
@endif
@if ($groups->isNotEmpty())
<nav class="mb-6 flex flex-wrap gap-2">@foreach ($groups as [$to, $name])<a href="{{ $to }}" class="store-chip">{{ $name }}</a>@endforeach</nav>
@endif
@if ($products->isNotEmpty())
<div class="product-listing-grid">
@foreach ($products as $product)
<article class="product-card"><a href="/products/{{ $product->slug }}" class="block min-w-0"><div class="product-card__image-wrap">@if ($product->primary_image)<img src="{{ $photo($product->primary_image, 360) }}" alt="" class="h-full w-full object-contain" @if ($loop->index > 3) loading="lazy" @endif>@endif</div><h2 class="product-card__title">{{ $product->name }}</h2><p class="product-card__price">{{ \App\Support\StorefrontPage::price($product) }}</p>@if ($product->minimum_order_quantity > 1)<p class="product-card__note">Min. order {{ $product->minimum_order_quantity }}</p>@endif</a></article>
@endforeach
</div>
@endif
</main>
</div>
