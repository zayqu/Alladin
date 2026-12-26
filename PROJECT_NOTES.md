# Alladin project notes

Read this first, before any work. Update it after every job. Owner: Maziku.

## Rules from the owner

1. All work happens on GitHub, in the `maziku` branch. Never `main`.
2. The server (cPanel) is only for putting finished files live. No installs, builds or tests there. Read `SERVER_RULES.md` on the server before each release.
3. Check whether a thing already exists and fix that first. Write new code only when it is missing.
4. When one problem is reported, check and fix the same problem everywhere.
5. Finish what was started before starting something new. Test before saying done. Say how the customer will see it, and say so when an idea does not add up.
6. Nothing hard-coded: currency, payment methods, support number and texts come from the admin.
7. Payments: bank transfer only for now (owner, 27 Dec). PayPal and AzamPay stay in the code but switched off; do not offer or mention them until the owner says so.
8. The shop is worldwide and shows the customer's own currency. Checkout stays easy.
9. Colours: gold #EAAE36, black #0A0A0A, white, neutral greys. Minimal.
10. Sign-in screens: no tabs, Google and Apple first when connected, then "Continue with email", privacy link at the bottom.
10b. Every action looks like a button and uses the shared styles, never its own: website `btn-primary`, `btn-outline`, `btn-soft`, `btn-outline is-danger`; app `primaryButtonStyle`, `outlineButtonStyle`, `tintButtonStyle`, `dangerButtonStyle` (`mobile/src/theme/ui.js`); admin `admin-btn-*`.
11. Never write passwords, keys or tokens in this repository.
12. Before starting or switching work, read [TODO.md](TODO.md) and [feedback.md](feedback.md). Reconcile feedback into the existing milestone queue, preserve FIFO within priority and finish/test/verify the active task before advancing. Record acceptance evidence or a real blocker in the feedback register. New feedback is not permission to jump the queue.

## Live

- 2.0 design in the admin and the shop
- Colour choice per product; the minimum order counts all colours together
- Report a problem with an order; forgot password
- Sourcing providers page (a list only, nothing connected)
- Support number for customers (Admin > General Settings > Support Phone)
- Sign out in the shop
- "Download from" store icons in the footer instead of the app message on the profile page; links in Admin > General Settings
- A main category also shows the products of its sub-categories
- Tick and delete many: customers, customer groups, warehouses, purchase orders
- Deleting a customer can no longer delete an admin or staff account
- GitHub tests and builds every push to `maziku`
- Admin on phones: every list shows its rows as cards, nothing to drag sideways (`useTableCards.js`)
- Big banner at the top of the home page (shop and app), text and photo from Admin > Marketing > Banners
- The customer gets an invoice by email when they choose bank transfer: items, total, bank details, order number as reference. Then a receipt once it is marked Paid
- Emails come from no-reply@alladinevents.com and show the support WhatsApp number. At the release, change MAIL_FROM_ADDRESS on the server
- The owner gets an email for each bank transfer order (amount, reference, customer, link) and for each order paid online. It goes to every administrator account
- A category or brand that still has products cannot be deleted
- Product page (app and shop): a number for each colour, so one order can hold several colours in one go
- Product photos are shown whole, never cut
- Categories (app and shop): large photo, name and number of products; without its own picture a category shows one of its products
- Recently viewed (app and shop) shows the product photos: the server now sends the main photo with each product
- Shop in the Figma design ("Alladin Adaptive Design"): colours, header, Home with the banner, results with colour and price filters, product page, cart, sign-in, checkout, payment, order placed, orders, order tracking. Built from "Alladin Adaptive Design" and "Alladin-Customer-App-Import" (43 screens) together
- The quantity can be typed; customers only see categories that have products
- Sign-in as in Figma: "Continue with email" first, phone number as a second choice (app and shop)
- Bottom menu as in Figma: Shop, Categories, Cart, Orders, Account, with Figma's own icons (`shared/menuIcons.js`, `mobile/assets/tabs`)
- A customer can cancel an order that is not paid yet. A paid order: the customer contacts us
- Categories as wide cards; the whole product photo fits the screen on every phone and laptop; small photos in cart, checkout, orders and search are whole too

- App compared with Figma "Alladin Adaptive Design" (26 Dec, update 27): Shop page (title, search, country and currency line, banner, category buttons, one row per category, "Can't find what you need?"), results with one "Sort and filter" page (sort, colour, price, category, brand), product page header, orders with photos and groups. The camera in Figma's search box comes with search by image

- Admin compared with Figma "Workspace · Administration" (27 Dec, update 28): the final gold and grey look, "Needs your action" on the dashboard, one set of status words on every page (`StatusBadge`), and a new order page with "Mark as paid" and "Message customer". The older "Admin · Light/Dark" pages in Figma use an old brown and are not followed
- Cart fault fixed (27 Dec, update 29): after signing in and out, the same phone could never load a cart again. After every release, read the ERROR lines in the server log
- Money (feedback FB-002, FB-003, FB-004): a refund needs the reference of the real transfer; confirmation pages only speak of a payment the server confirmed; the amount to pay is always given in exact shillings

- Tablet menu and home banner (27 Dec, update 34, FB-017): tab bar below 1,024 px, header menu from there. Banner: words on a dark area, photo beside it (`hero-banner`, `HeroSlide`); best is a square product photo on white
- Shipping choice (27 Dec, update 33, FB-006): "Alladin ships it" or "My own agent in China". Products are paid first, shipping apart: pack, set the order to Preparing, send the price on the order page, the customer accepts, the money arrives with reference order number + "-S", "Shipping money arrived", ship. Words in `shared/shipping.js`, rules in `ShippingQuotes` and `ShippingChoice`
- "Buy now" (27 Dec, update 32, FB-007 and FB-008): checks out only what is chosen on the product page and never touches the cart (`/checkout?buy=now`, `getBuyNow`, `items` in `checkout`). An order takes only its own lines out of the cart (`OrderedCartLines`). Totals are always the price shown times the quantity (`CartPrice`)
- Search by photo (27 Dec, update 31), website first. How it works:
  - The camera in the search box opens "Search with a photo", then a frame to drag around the product, then the results. If nothing is close enough it says so
  - All reading happens on the customer's own device (`shared/photo/engine.js`, a 2.3 MB file, loaded only when someone uses it). The photo is never sent to us and the server does no image work
  - Every product photo has one short code in `product_photo_codes`. **The admin makes them by itself, in the owner's browser**, when the admin is open (`usePhotoReader`). So after adding products, open the admin for a minute and they can be found by photo
  - Photos linked from another website that does not share them cannot be read; upload those as files
  - The match limit (0.63) was set with real photos of our chairs: other photos of the same type scored 0.65 or more, unrelated pictures 0.58 or less. Test it again when tables, décor or lights are added
  - App: the same screens are ready, but the camera is a built-in part, so it appears only in a newly installed app (`canSearchByPhoto`). Make one with "New test app" on expo.dev. Keep version 1.0.8 until the store update, so both test apps keep getting updates
  - The website's `photo-engine.html` is used by the app, hidden. The deploy must copy it next to `index.html`

## Finished, waiting to go live

- Nothing

## How an update goes live

1. The change goes to `maziku`: straight on the GitHub website in the owner's signed-in Chrome (github.com/zayqu/Alladin/upload/maziku takes many files with their folders in one commit). ChatGPT is not needed.
2. GitHub tests, builds and makes the release `build-<commit>`.
3. On the server: check the load, download the release, verify `SHA256SUMS`, back up, copy the files, check the shop.

## Next, in this order

The design comes from ALL the Alladin Figma files together. "Alladin Adaptive Design" is not complete: where a screen is missing something, look in the other Alladin files. The banner stays at the top of the home page (owner, 26 Dec).

One thing at a time. New small requests go at the end of "Small list", unless the owner says now. The design stays first.

1. Finish the full 2.0 design: compare with the Figma file "Alladin Adaptive Design" and fix the differences. Done: see above. The shop, the app and the admin are done
2. (Done 26 Dec, live) Only five main categories: Chairs, Tables, Furniture sets, Decor and table styling, Lighting, with all 427 products linked. The old state is saved on the server in `~/alladin-categories-backup-20261226.json`
3. Search by image: website done (update 31); app waits for a newly installed test app and a try on a real phone
4. Supplier quotes: a customer sends a photo, Alladin finds it in China. CJdropshipping is a candidate (owner sent https://developers.cjdropshipping.com, 26 Dec): it has products, stock, freight, orders, tracking and an image search. Free points: 50,000 a day; one image search costs 1,000, so about 50 image searches a day. No purchase on CJ for 30 days suspends the access until it is reactivated by hand. The owner saved his CJ API key in Admin > Sourcing > Providers (26 Dec, stored encrypted); it is not used by anything yet and has not been tested. To build: a CJ search page in the admin (words or photo), CJ price, stock and shipping cost, and "Add to shop" as a draft with the owner's own price. CJ takes only an API key, so remove the API secret field for it. See [FB-001](feedback.md)
5. App update to the stores
6. Shipping agents (owner, 27 Dec): each agent gets a page customers can see and an own dashboard. They then offer their price in `order_shipping_quotes`, which already keeps several prices per order and who made them; still to add: the agent on the price and on the order, sign-in and rights for agents, and only their own orders visible
7. Warehouses (owner, 27 Dec): the same, a page and an own dashboard per warehouse: goods in, storage, goods out. A `warehouses` table and stock per warehouse exist in the admin
8. Later: messages, logistics

## From the independent review (feedback.md), in this order after search by image

Read `feedback.md` at the start of every session. Write the answer under each number there.

1. FB-008 and FB-007: done (update 32)
2. FB-006 shipping choice: done (update 33)
3. FB-017 tablet menu and banner: done (update 34)
4. FB-009 a price filter changes meaning when the currency changes; FB-011 Kiswahili search words
5. FB-014 a failed refresh looks like a lost order; FB-012 sign-in keeps the place; FB-016 last stock; FB-032 emails
6. FB-018, FB-019, FB-020 reading and keyboard use, same button order on web and app
7. FB-021, FB-022, FB-023 Google: robots, sitemap, page titles. FB-029 to FB-031 speed

Needs the owner: FB-005, FB-010, FB-015, FB-024, FB-025, FB-027, FB-028, FB-033, FB-036, FB-037

## Small list

- Buy now button in dark mode should be gold
- Guest checkout is not built
- Admin switches that do nothing yet: guest checkout, maintenance mode, show out of stock
- Terms of Service page is missing
- Photos for the draft products
- Shop pages waited 4 to 7 seconds for some answers on the owner's connection, while the server itself answers in 0.3 seconds: ask for fewer things at once

## Waiting for the owner

- Two products named "Open Oval Ring Chair" at different prices: which name and price is right
- Order ALL-JRXWW9C8NJ ($227.62, 25 Dec, cancelled) is marked refunded in PayPal. Only if this was a real customer and not a test: check in the old PayPal account that the money went back
- Check the bank account number shown at checkout against the bank papers
- App Store page text still says phones, chargers and power banks: write a new text for event furniture with the next app update
- iPhone test build: needs an Apple developer account (owner is asking someone)
