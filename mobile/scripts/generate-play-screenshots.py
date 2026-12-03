#!/usr/bin/env python3
"""Generate Google Play store screenshots from live API data + Alladin branding."""

import json
import textwrap
import urllib.request
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "play-store-screenshots"
ICON = ROOT / "assets" / "icon.png"
API = "https://api.daraja.co.tz/api/v1/getProductsPublic?page=1&per_page=8"

FALLBACK_PRODUCTS = [
    {"name": "Anker 20W USB-C fast charger", "price": "45000.00", "primary_image": "https://picsum.photos/seed/ANK-20W-USBC/600/600"},
    {"name": "Anker PowerCore 10000mAh", "price": "85000.00", "primary_image": "https://picsum.photos/seed/ANK-PB-10K/600/600"},
    {"name": "Clear case for Galaxy S24 Ultra", "price": "42000.00", "primary_image": "https://picsum.photos/seed/SAM-S24U-CLEAR/600/600"},
    {"name": "JBL Go 4 Bluetooth speaker", "price": "95000.00", "primary_image": "https://picsum.photos/seed/JBL-GO4-BK/600/600"},
    {"name": "Nokia 105 4G", "price": "65000.00", "primary_image": "https://picsum.photos/seed/NOK-105-4G/600/600"},
    {"name": "Samsung EVO Plus microSD 128GB", "price": "35000.00", "primary_image": "https://picsum.photos/seed/SAM-MICROSD-128/600/600"},
    {"name": "USB-C cable 1m braided", "price": "18000.00", "primary_image": "https://picsum.photos/seed/USBC-CABLE-1M/600/600"},
    {"name": "Wireless earbuds Pro", "price": "120000.00", "primary_image": "https://picsum.photos/seed/EARBUDS-PRO/600/600"},
]

GOLD = (234, 174, 54)
GOLD_DARK = (212, 158, 45)
BG = (255, 255, 255)
BG_MUTED = (245, 245, 245)
TEXT = (26, 26, 26)
MUTED = (115, 115, 115)
BORDER = (229, 229, 229)
TAB_BG = (255, 255, 255)


def load_font(size, bold=False):
    names = [
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for n in names:
        try:
            return ImageFont.truetype(n, size)
        except OSError:
            pass
    return ImageFont.load_default()


def fetch_json(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.loads(r.read().decode())


def load_products():
    try:
        data = fetch_json(API)
        rows = data.get("products", {}).get("data") or data.get("products") or []
        if rows:
            return rows[:8]
    except Exception as e:
        print("API fetch failed, using fallback products:", e)
    return FALLBACK_PRODUCTS


def fetch_image(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return Image.open(BytesIO(r.read())).convert("RGB")


def fmt_tzs(v):
    n = int(float(v))
    return f"TZS {n:,}"


def draw_status_bar(draw, w):
    draw.rectangle([0, 0, w, 48], fill=BG)
    draw.text((36, 14), "9:41", font=load_font(22, True), fill=TEXT)


def draw_header(canvas, draw, w, title="Alladin", y=48):
    h = 112
    draw.rectangle([0, y, w, y + h], fill=BG)
    icon = Image.open(ICON).convert("RGBA").resize((56, 56), Image.LANCZOS)
    canvas.paste(icon, (28, y + 28), icon)
    draw.text((96, y + 38), title, font=load_font(34, True), fill=TEXT)
    draw.line([(0, y + h - 1), (w, y + h - 1)], fill=BORDER, width=1)
    return y + h


def draw_tab_bar(draw, w, h, active=0):
    tabs = ["Home", "Shop", "Categories", "Cart", "Account"]
    bar_h = 96
    y0 = h - bar_h
    draw.rectangle([0, y0, w, h], fill=TAB_BG)
    draw.line([(0, y0), (w, y0)], fill=BORDER, width=2)
    slot = w / len(tabs)
    for i, label in enumerate(tabs):
        cx = int(slot * i + slot / 2)
        color = GOLD if i == active else MUTED
        draw.ellipse([cx - 10, y0 + 16, cx + 10, y0 + 36], fill=color if i == active else BORDER)
        draw.text((cx - 22, y0 + 44), label, font=load_font(16, i == active), fill=color)


def product_card(canvas, draw, x, y, w, h, product, img):
    draw.rounded_rectangle([x, y, x + w, y + h], radius=16, fill=BG, outline=BORDER, width=2)
    thumb = img.resize((w - 24, w - 24), Image.LANCZOS)
    canvas.paste(thumb, (x + 12, y + 12))
    name = product["name"]
    if len(name) > 28:
        name = name[:25] + "..."
    draw.text((x + 12, y + w - 8), name, font=load_font(20, True), fill=TEXT)
    draw.text((x + 12, y + w + 22), fmt_tzs(product["price"]), font=load_font(22, True), fill=GOLD)
    btn_y = y + h - 52
    draw.rounded_rectangle([x + 12, btn_y, x + w - 12, btn_y + 36], radius=10, fill=GOLD)
    draw.text((x + 28, btn_y + 8), "Add to cart", font=load_font(18, True), fill=TEXT)


def screen_home(size):
    w, h = size
    products = load_products()[:6]
    imgs = [fetch_image(p["primary_image"]) for p in products]

    canvas = Image.new("RGB", size, BG)
    draw = ImageDraw.Draw(canvas)
    draw_status_bar(draw, w)
    top = draw_header(canvas, draw, w)

    draw.text((36, top + 24), "Featured products", font=load_font(30, True), fill=TEXT)
    draw.text((36, top + 64), "Free shipping on orders over TZS 500,000", font=load_font(18), fill=MUTED)

    card_w = (w - 36 * 3) // 2
    card_h = card_w + 110
    y = top + 110
    idx = 0
    for row in range(3):
        for col in range(2):
            if idx >= len(products):
                break
            x = 36 + col * (card_w + 36)
            product_card(canvas, draw, x, y, card_w, card_h, products[idx], imgs[idx])
            idx += 1
        y += card_h + 28

    draw_tab_bar(draw, w, h, active=0)
    return canvas


def screen_shop(size):
    w, h = size
    products = load_products()[:8]
    imgs = [fetch_image(p["primary_image"]) for p in products]

    canvas = Image.new("RGB", size, BG)
    draw = ImageDraw.Draw(canvas)
    draw_status_bar(draw, w)
    top = draw_header(canvas, draw, w, title="Shop")

    draw.rounded_rectangle([36, top + 20, w - 36, top + 72], radius=12, fill=BG_MUTED, outline=BORDER)
    draw.text((56, top + 36), "Search products...", font=load_font(20), fill=MUTED)

    card_w = (w - 36 * 3) // 2
    card_h = card_w + 110
    y = top + 96
    idx = 0
    for row in range(4):
        for col in range(2):
            if idx >= len(products):
                break
            x = 36 + col * (card_w + 36)
            product_card(canvas, draw, x, y, card_w, card_h, products[idx], imgs[idx])
            idx += 1
        y += card_h + 24

    draw_tab_bar(draw, w, h, active=1)
    return canvas


def screen_product(size):
    w, h = size
    p = load_products()[0]
    img = fetch_image(p["primary_image"])

    canvas = Image.new("RGB", size, BG)
    draw = ImageDraw.Draw(canvas)
    draw_status_bar(draw, w)
    top = draw_header(canvas, draw, w, title="Product")

    hero = min(w - 72, 720)
    hero_img = img.resize((hero, hero), Image.LANCZOS)
    x0 = (w - hero) // 2
    canvas.paste(hero_img, (x0, top + 24))

    y = top + hero + 48
    draw.text((36, y), p["name"], font=load_font(32, True), fill=TEXT)
    draw.text((36, y + 48), fmt_tzs(p["price"]), font=load_font(36, True), fill=GOLD)
    draw.text((36, y + 104), "In stock · Ships from China to Tanzania", font=load_font(20), fill=MUTED)

    desc = "Quality accessory with fast consolidated shipping. Secure checkout in TZS."
    for i, line in enumerate(textwrap.wrap(desc, width=38)):
        draw.text((36, y + 150 + i * 28), line, font=load_font(20), fill=MUTED)

    draw.rounded_rectangle([36, h - 180, w - 36, h - 120], radius=14, fill=GOLD)
    draw.text((w // 2 - 70, h - 162), "Buy now", font=load_font(24, True), fill=TEXT)

    draw_tab_bar(draw, w, h, active=1)
    return canvas


def screen_cart(size):
    w, h = size
    items = load_products()[:2]
    imgs = [fetch_image(p["primary_image"]) for p in items]

    canvas = Image.new("RGB", size, BG)
    draw = ImageDraw.Draw(canvas)
    draw_status_bar(draw, w)
    top = draw_header(canvas, draw, w, title="Cart")

    y = top + 32
    total = 0
    for p, img in zip(items, imgs):
        draw.rounded_rectangle([36, y, w - 36, y + 140], radius=14, fill=BG, outline=BORDER, width=2)
        thumb = img.resize((108, 108), Image.LANCZOS)
        canvas.paste(thumb, (52, y + 16))
        draw.text((180, y + 24), p["name"][:32], font=load_font(22, True), fill=TEXT)
        draw.text((180, y + 58), fmt_tzs(p["price"]), font=load_font(22, True), fill=GOLD)
        draw.text((180, y + 92), "Qty: 1", font=load_font(18), fill=MUTED)
        total += int(float(p["price"]))
        y += 156

    draw.rounded_rectangle([36, h - 260, w - 36, h - 180], radius=14, fill=BG_MUTED)
    draw.text((56, h - 240), "Subtotal", font=load_font(22), fill=MUTED)
    draw.text((w - 220, h - 244), fmt_tzs(total), font=load_font(26, True), fill=TEXT)
    draw.rounded_rectangle([36, h - 160, w - 36, h - 100], radius=14, fill=GOLD)
    draw.text((w // 2 - 90, h - 142), "Checkout", font=load_font(24, True), fill=TEXT)

    draw_tab_bar(draw, w, h, active=3)
    return canvas


def save(img, name):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / name
    img.save(path, "PNG", optimize=True)
    print("saved", path, img.size)


def main():
    phone = (1080, 2400)
    tab7 = (1200, 1920)
    tab10 = (1600, 2560)

    save(screen_home(phone), "phone-01-home.png")
    save(screen_shop(phone), "phone-02-shop.png")
    save(screen_product(phone), "phone-03-product.png")
    save(screen_cart(phone), "phone-04-cart.png")

    save(screen_home(tab7), "tablet-7in-01-home.png")
    save(screen_shop(tab7), "tablet-7in-02-shop.png")

    save(screen_home(tab10), "tablet-10in-01-home.png")
    save(screen_shop(tab10), "tablet-10in-02-shop.png")


if __name__ == "__main__":
    main()
