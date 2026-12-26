# Alladin project notes

Read this first, before any work. Update it after every job. Owner: Maziku.

## Rules from the owner

1. All work happens on GitHub, in the `maziku` branch. Never `main`.
2. The server (cPanel) is only for putting finished files live. No installs, builds or tests there. Read `SERVER_RULES.md` on the server before each release.
3. Check whether a thing already exists and fix that first. Write new code only when it is missing.
4. When one problem is reported, check and fix the same problem everywhere.
5. Finish what was started before starting something new. Test before saying done. Say how the customer will see it, and say so when an idea does not add up.
6. Nothing hard-coded: currency, payment methods, support number and texts come from the admin.
7. Payments: AzamPay, PayPal and bank transfer only. If one fails, offer the next.
8. The shop is worldwide and shows the customer's own currency. Checkout stays easy.
9. Colours: gold #EAAE36, black #0A0A0A, white, neutral greys. Minimal.
10. Sign-in screens: no tabs, Google and Apple first when connected, then "Continue with email", privacy link at the bottom.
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

## Finished, waiting to go live

- Nothing

## How an update goes live

1. The change goes to `maziku`: straight on the GitHub website in the owner's signed-in Chrome (github.com/zayqu/Alladin/upload/maziku takes many files with their folders in one commit). ChatGPT is not needed.
2. GitHub tests, builds and makes the release `build-<commit>`.
3. On the server: check the load, download the release, verify `SHA256SUMS`, back up, copy the files, check the shop.

## Next, in this order

The design comes from ALL the Alladin Figma files together. "Alladin Adaptive Design" is not complete: where a screen is missing something, look in the other Alladin files. The banner stays at the top of the home page (owner, 26 Dec).

One thing at a time. New small requests go at the end of "Small list", unless the owner says now. The design stays first.

1. Finish the full 2.0 design: compare with the Figma file "Alladin Adaptive Design" and fix the differences. Done: see above. The shop and the app are done. Left: the admin
2. (Done 26 Dec, live) Only five main categories: Chairs, Tables, Furniture sets, Decor and table styling, Lighting, with all 427 products linked. The old state is saved on the server in `~/alladin-categories-backup-20261226.json`
3. Search by image, running on the customer's own device, never on the server
4. Supplier quotes: a customer sends a photo, Alladin finds it in China. CJdropshipping is a candidate (owner sent https://developers.cjdropshipping.com, 26 Dec): it has products, stock, freight, orders, tracking and an image search. Free points: 50,000 a day; one image search costs 1,000, so about 50 image searches a day. No purchase on CJ for 30 days suspends the access until it is reactivated by hand. The owner activated the Alladin CJ API key on 26 Dec; secure entry and actual staging connection are still pending. See [FB-001](feedback.md#fb-001--cjdropshipping-account-activated-catalogue-only-integration)
5. App update to the stores
6. Later: messages, warehouses for customers, logistics

## Small list

- Buy now button in dark mode should be gold
- Guest checkout is not built
- Admin switches that do nothing yet: guest checkout, maintenance mode, show out of stock
- Terms of Service page is missing
- Photos for the draft products
- Shop pages wait 4 to 7 seconds for some answers from the server (categories, currencies): find out why

## Waiting for the owner

- PayPal: switch it on or not
- Two products named "Open Oval Ring Chair" at different prices: which name and price is right
- The $228 PayPal payment marked refunded: that label does not send money back, so check it in PayPal
- Check the bank account number shown at checkout against the bank papers
- App Store page text still says phones, chargers and power banks: write a new text for event furniture with the next app update
- iPhone test build: needs an Apple developer account (owner is asking someone)
