# Alladin project notes

Read this first, before any work. Update it after every job. Owner: Maziku. The order of the work is in [MILESTONES.md](MILESTONES.md).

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
12. Before starting or switching work, fetch `maziku` again and read [MILESTONES.md](MILESTONES.md), [TODO.md](TODO.md) and [feedback.md](feedback.md). Reconcile feedback into the existing milestone queue, preserve FIFO within priority and finish/test/verify the active task before advancing. Record acceptance evidence or a real blocker in the feedback register. New feedback is not permission to jump the queue.

## Live

- **Alladin serves the whole world** (28 Dec 2026). No country is the home market: never fill in a country, phone code, city or time zone for a customer, and name none in texts or examples. The country comes from the customer's device or last order; when it is not known, they choose it. Lists of countries go by name (`api/config/delivery.php`, `shared/countryCodes.js`). Money is kept in shillings (TZS) only because the bank account and all stored prices are in it
- 2.0 design in the admin and the shop
- Colour choice per product; the minimum order counts all colours together
- Report a problem with an order; forgot password
- Sourcing providers page: facts, keys and connection class of every provider are in `SourcingProviders`; "Connected" only after a real test (`CjDropshipping::test`). A new provider that can be connected gets its own service class and a `connector` there. Nothing is ordered or published by it. `AdminSourcingProductController` searches CJ and copies one product as a draft; `product_sources` keeps where it came from and is never sent to customers. An empty list of shipping routes means "cannot be sent", never free
- Support number for customers (Admin > General Settings > Support Phone)
- Sign out in the shop
- What Alladin is (owner, 27 Dec): a general shop. Event chairs are the start; it will sell everything from China to the whole world, and bank transfer is temporary. Texts that stay (stores, app name, page titles) name no single product and no payment method. Texts about what is on sale today (home banner, Help) may, and change with it
- Messages (update 42): the owner wants all contact inside the shop and the app, only with an account, so nobody can pretend to be Alladin. Do not put a WhatsApp number or another outside contact back
  - One conversation for each order and one general one per customer (`conversations`, `messages`, `Conversations`). In the admin: Customers > Messages, and "Message customer" on an order
  - The open page asks for new messages every 15 seconds, only while it is on screen (no background jobs on the server). Shared by shop, app and admin: `shared/thread.js`, words in `shared/messages.js`, common answers in `shared/help.js`
  - Emails go through `OrderMailer`: one for a row of messages, not one for each. Photos lie on the private disk
  - Followed from Figma: list, conversation of an order, photo, "Sending", "Not sent, tap to try again", empty list, sign-in first, list beside conversation on computers. Left out: mute, report and block, which are for other sellers. Figma itself has no general conversation, help answers or admin side yet; draw them there
- Size limit for uploads: set for the API in `api/public/.htaccess` (LiteSpeed), 6 MB. The server default is 2 MB and `.user.ini` is ignored there
- Bank transfer: the customer presses "I have paid" inside the order and sends a photo or PDF of the receipt, or the bank's message. The owner gets it by email and sees it on the order; "The money arrived" (amount, bank reference, day) or Not received. It never changes the payment by itself. Files lie on the private disk (`payment_proofs`, `PaymentProofController`). App: photo only, with the next store version
- Share button on the product page (app and shop): the phone's own share menu, or the link is copied
- "Download the app from" store icons only in the footer on computers and tablets. Not on phones: the owner does not want them there (27 Dec). They replace the app message on the profile page; links in Admin > General Settings
- A main category also shows the products of its sub-categories
- Tick and delete many: customers, customer groups, warehouses, purchase orders
- Deleting a customer can no longer delete an admin or staff account
- GitHub tests and builds every push to `maziku`
- Admin on phones: every list shows its rows as cards, nothing to drag sideways (`useTableCards.js`)
- Big banner at the top of the home page (shop and app), text and photo from Admin > Marketing > Banners
- The customer gets an invoice by email when they choose bank transfer: items, total, bank details, order number as reference. Then a receipt once it is marked Paid
- Emails come from no-reply@alladinevents.com and send questions to the messages in the account. At the release, change MAIL_FROM_ADDRESS on the server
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

- App compared with Figma "Alladin Adaptive Design" (26 Dec, update 27): Shop page (title, search, country and currency line, banner, category buttons, one row per category, "Can't find what you need?"), results with one "Sort and filter" page (sort, colour, price, category, brand), product page header, orders with photos and groups.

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
  - App: works on the owner's phone (27 Dec). The camera is a built-in part, so it appears only in a newly installed app (`canSearchByPhoto`). Make one with "New test app" on expo.dev. Since 28 Dec the test app is version 1.1.0
  - The website's `photo-engine.html` is used by the app, hidden. The deploy must copy it next to `index.html`

- Price filter (update 35, FB-009): a price range stays in the currency it was typed in (`cur` in the address, `price_currency` to the server); on screen it is shown in the customer's currency (`priceRangeIn`)
- Search words: common product words in 13 languages, plurals, colours, no accents needed, Chinese without spaces. New words only in `api/app/Support/search-words.php`. The focus is worldwide: never write that the shop is for one or two languages

- Last pieces (update 36, FB-016): an unpaid order keeps its pieces for some days (Admin > General Settings, 3 by default). Customers only see and order free pieces (`OrderStock`). Late money is always accepted; if the pieces are gone, the order gets the note "Not enough stock" and shows on the dashboard. Cancelled or refunded before shipping: the pieces come back, once (`order_items.stock_taken`)
- Order emails (update 36, FB-032): written down in `order_emails`, sent after the customer has the answer, tried 5 times on ordinary shop visits (no background jobs on the server). The order page in the admin shows each one with "Send again". New order emails always go through `OrderMailer::queue`
- Order pages (update 36, FB-014): no connection, not in this account, and signed out are three different messages. What was read before stays on screen with its time. "Next:" says what happens next (`shared/orderHelp.js`)
- Sign-in (update 36, FB-012): always brings the customer back to where they were, also after a new account or a password reset. Email and phone both have a button
- Times: the server writes UTC. Show them with `serverDate` (`shared/serverTime.js`), never `new Date(...)`

- Reading and keyboard (update 37, FB-018 to FB-020): every field has its label, the whole shop works without a mouse, focus is deep gold on light. Windows over the page use `useModalFocus`. "Buy now" is gold and "Add to cart" soft on web and app; the words about missing pieces come from `quantityHelp`. Check changes with axe-core
- First page from the server (update 37, FB-021 to FB-023, FB-029): `web/public/page.php` answers every address that is not a file. For pages that Google may show it asks `storefront/page` (`StorefrontPage`) for title, description, text, Google data and the answers the page needs (`web/src/api/pageData.js`), and keeps them 10 minutes. If the API is down it sends plain `index.html`. It runs on PHP 7.4 on the hosting. A page that asks something new at the start: add it in `StorefrontPage` with the same parameters
- `.htaccess` of the shop (on the server, not in this repository) needs `RewriteRule ^$ /page.php [L]` above the rule for existing files, and `RewriteRule . /page.php [L]` as the last rule
- Wrong addresses show "Page not found" with a real 404. `robots.txt` is a file, `sitemap.xml` is made from what is on sale. Every page sets its title with `usePageHead`
- Photos (update 37, FB-030): ask for a size with `photoSources` (web) or `width` on `RemoteImage` (app); the server makes 180, 360, 540 and 1000 px copies

## How an update goes live

1. The change goes to `maziku`: straight on the GitHub website in the owner's signed-in Chrome (github.com/zayqu/Alladin/upload/maziku takes many files with their folders in one commit). ChatGPT is not needed.
   **First look who saved last.** `git fetch origin maziku`: when its last commit is not the one you started from, somebody else (often the reviewer, in `feedback.md`) saved in between. Bring that in before you send your files, because sending a file replaces it whole. On 27 Dec a review note was overwritten this way and had to be put back.
2. GitHub tests, builds and makes the release `build-<commit>`.
3. On the server: check the load, download the release, verify `SHA256SUMS`, back up, copy the files, check the shop.

## Milestones

What is done, what comes next and what waits for the owner is in [MILESTONES.md](MILESTONES.md). It is the only list; do not start another one here.

## Rules for money and stock (28 December 2026)

- Staff changes an order's step only through `OrderMoves::to`. It refuses what is not paid, short of pieces, or without paid shipping, and sets `dispatched_at`. `ShippingQuotes::readyToShip` is the same rule as a query: change both together
- Goods return to the stock by themselves only while `dispatched_at` is empty
- What an order page may say about paying comes from `orderOutcome` and `outcomeSteps`. Use `paymentKey` as the key of the payment block, never a counter: a counter throws away a receipt that is being filled in
- `price_tzs` can be empty (no exchange rate). Never read that as zero
- Prices to pay are whole shillings per piece (`CartPrice`, `lineTzs` in `shared/productPriceMath.js`: change both together). The currency on screen is only an estimate and never changes the amount
- Checkout sends `checkout_key` and what was on screen (`shared/checkoutAttempt.js`). The server answers 409 `basket_changed` with the differences, 422 `coupon_problem`, or the first order with `already_placed`. Coupons: only through `CouponDiscount`
- ModSecurity in cPanel is off for the shop, admin and API (seen 28 Dec; switched off by the owner; probably the cause of the empty 403 answers to the app). Do not switch it on for all sites; later one by one, with a test

## The way of an order (28 December 2026)

- `OrderRoute::of` makes the route for shop, app and admin: start (General Settings > Orders leave from), destination, where it is now, and how far. Places come from Settings > Shipping, in their own order, and count only after "The goods have left"
- Admin order page: `OrderStep` shows only the next step. A new step goes there, not in a new card. Changing a status by hand is under "Correct, cancel or refund"

- Proof of handover (`HandoverController`, table `handover_files`): private files through `SafeUpload`. "Take away" hides a file and keeps it on the disk, because it is evidence
- The search bar finds products only. On a phone it stands only where products are (`SHOPPING` in `ShopLayout`, `search` in the app's `ShopTopBar`)

## Files from customers, and the phone website (28 December 2026)

- **Every private photo goes through `SafeUpload`** (messages, bank receipts, price requests, our price photos). It draws the photo again and keeps only that new picture: hidden code and the place where it was taken are gone. Limits: 5 MB, 50 megapixels. PDFs are kept as they are: open them only in the browser. Files are on the private disk with a random name, never in a public folder. Use `SafeUpload` for any new upload
- SVG uploads are no longer accepted in the admin: an SVG can carry scripts
- **On a phone the website looks like the app** (owner, 28 Dec): no footer below 1024 px. Its links stand on `/account`, which is the same list as the app's Account screen and also works signed out. Put a new footer link there too
- **The phone browser is the model and the app follows it** (owner, 28 Dec), not the other way round. The app's top part on every tab is `ShopTopBar`: logo, name, currency, wishlist, notifications, messages, search, the same as `ShopLayout`. Change both together. Pages behind the tabs keep the phone's own back arrow. Photos on product cards slide in both
- Before every upload to GitHub: fetch again. On 28 Dec an upload replaced two reviewer notes in `feedback.md` that came in meanwhile (put back the same hour)
- **The app never says "No internet" any more.** We cannot prove it. When other places answer it says the problem is ours, otherwise "We couldn't connect". A web page that comes instead of data (a robot check) counts as an error
- 28 Dec, morning: the phone app failed on three networks while the shop worked in the browser of the same phone. Both use api.daraja.co.tz. From outside, alladinevents.com answered with "Bot Verification". So the likely cause is the robot check, which an app cannot answer; Asura must confirm and exempt the API

## Notifications (27 December 2026, Figma screens 113 to 115)

- One list for the customer: `customer_notices`, written by `CustomerNotices`. Order news comes from the order history (`OrderActivityLog`), so a new kind of history line is told there. Nobody gets news about what they did themselves. Messages are not copied: the list shows conversations with something unread
- What can be done ("Review", "Send your receipt again") or what changed ("There is a newer price") is worked out when the list is read, never stored
- Emails: two switches per customer. Invoices, receipts and password emails always go out
- Phone notifications: `PushSender` sends through Expo, `mobile/src/utils/push.js` is the phone's side. The words of a message never stand on the lock screen. Part of the installed app: works from version 1.1.0, older apps do nothing
- `mobile/app.config.js` takes `google-services.json` from the file variable `GOOGLE_SERVICES_JSON` on expo.dev (production and preview). Both key files are on expo.dev since 28 Dec. The version is 1.1.0 since 28 Dec: test apps 1.0.8 get no updates any more, install the 1.1.0 one. The free Expo plan gives 60 workflow minutes a month (used up on 28 Dec 2026, new ones on 1 January): the test app is now updated by hand, not with every push. New apps have an own allowance: Builds > Build from GitHub (Android, maziku, preview, preview). `expo-store-review` is built in for the review stars, not used yet
- **Still needed for phones:** Android needs a Firebase project of the owner with its key (FCM V1) on expo.dev and `google-services.json` for the build; iPhone needs Apple's push key. Without them "Turn on" says it could not. Do this before the 1.1.0 build. Never put the key in the repository
- 28 Dec: the Firebase project "Alladin" (`alladin-2fbe5`, free plan, in the owner's personal Google account, statistics and AI helper off) has the Android app `com.alladinevents.app`. Still to do by the owner himself, because they are keys: download the private key and `google-services.json`, and put both on expo.dev
- The server must be allowed to reach `exp.host`

## Price requests (27 December 2026, Figma page "Sourcing & quotes", screens 70 to 79)

- The customer asks (what, photos, quantity, target price, city, date), staff answer in Admin > Sourcing > Price requests, the customer compares, asks for changes, refuses or accepts. Accepting goes to the ordinary checkout with `quote_id`; the order is what accepts the price, once, under a lock (`QuoteRequests::accept`)
- Staff type the price in any active currency. It is fixed in shillings when it is sent, for 7 days by default (owner, 27 Dec). A changed price is a new version; the older one can no longer be accepted. A cancelled order frees the price until its date
- An order line from a price has no `product_id` (it is made to order), so it takes nothing from the stock and no coupon applies
- Messages about a request are an ordinary conversation, topic `request-12`. Changes and refusals are written there too
- We promise the customer that suppliers never get their name, phone, email or address
- Left out of Figma on purpose, because only Alladin sells today: the choice to share with suppliers, other sellers, "who is responsible", shipping prices inside the price. They belong to parts C and H
- Words and rules for shop and app: `shared/requests.js`

## New version message, and "data is on but no products" (27 December 2026)

- **New version message.** Admin > General Settings has three boxes: version in Google Play, version in the App Store, oldest version that still works. Fill a store's version only **after** that store approved it; older apps then show "A new version of Alladin is ready" with Update and Later (Later: asked again after 3 days). "Oldest version that still works" takes Later away; leave it empty normally. Rules are in `shared/appUpdate.js`
- Apps from before this message cannot show it. They get the same words as a popup banner (`StoreSetting::updatePopupFor`), known by sending no `X-App-Version`. The code of the July app in Google Play is not in this repository, so nobody can promise it shows popups
- **Data on, no products.** Twice the server's firewall blocked the owner's own connection (last: 27 Dec, evening; the shop and API closed the connection while GitHub and Google worked). The app said "No internet connection", which was wrong. `ConnectionNotice` now checks the internet first (`internetWorks.js`) and says either "No internet connection" or "We can't reach the shop right now... The problem is on our side"
- That is only the right message. **The cause is not fixed**: the host (Asura) blocks addresses. Phone companies give many customers the same address, so one block can hide the shop from many people. Asura must say what triggers it and stop blocking visitors on the web ports. Never work around a block

## Backup (28 December 2026)

- `backup:make` writes the whole database into one locked file. Cron runs it at 02:40 server time; `BACKUP_DIR` in `.env` is `~/alladin-backups`, outside every website. Seven files are kept. When it fails, the administrators get an email; after two days without a new file it stands on the dashboard
- The owner's password is never kept. The server holds a public key that locks, and the key that opens, itself locked with the password (`LockedFile`; openssl, because this server's PHP has no sodium). A lost password means lost backups. Never ask for it, never type it
- To put one back: `php tools/open-backup.php FILE.backup` makes a `.sql`; load it into an **empty** database, compare, and only then point the shop to it. Delete the `.sql` afterwards. Tried on 28 Dec with MariaDB: all 61 tables came back the same
- Sign-ins, cache and waiting jobs are left empty on purpose: after a restore everybody signs in again
- Shipping prices: each has its own `reference`; `ShippingQuotes::close` when an order ends; a refund needs `shipping_refund` when shipping was paid

## Error email, reports per line, typed quantities (28 December 2026, update 53)

- `ErrorAlert` listens to everything written to the log as an error. Five in ten minutes: one email to the administrators, at most one in three hours. It counts in the **file** cache (`ERROR_ALERT_STORE`) and keeps the addresses there, renewed by the nightly backup, so it still works while the database is down. Emails and long numbers are cut out. If the whole server is down it cannot send: that needs a watcher from outside
- A problem report belongs to an order line, not to a product name. `problemItems` in `shared/orderProblems.js` makes the names to choose from
- A typed number of pieces goes through `typedPieces` in `shared/quantity.js`, never through "remove what is not a digit"
- `colors.accentInk` in the app is gold for lines and marks that must be seen on white; `accent` stays for filled buttons

## Cart that could not load, page data, search for "jumla" (28 December 2026, update 54)

- Cart stores have `failed`. Empty and failed is not an empty cart
- `usePageHead(title, { about })`: after the first move inside the shop it writes all tags itself. `about` comes with `getProductPublic`
- `page.php` keeps each answer in a file; `.busy` marks that somebody is fetching, `.map` is the sitemap. A 404 deletes both. PHP 7.4: keep it simple
- Search words that say how somebody buys are in the list `deal` of `search-words.php`

## Excel import, sales report, CJ costs (28 December 2026, update 55)

- `ProductImportService::preview` runs the real import inside a transaction and takes it back. Found by SKU first; never guess between two products
- `orders.paid_at` and `refunded_at` are set by the `Order` model when `payment_status` changes. Change the status through the model, not with `DB::table`, or the dates are missing
- Reports send the browser's `timezone`; dates in the database are UTC
- Bank payment is always in TZS (`FOREIGN_PAYER` in `shared/settlement.js`)
- `ClientRoutesTest` compares every `/v1/...` address in web, admin and mobile with the routes of the API. A new screen needs its route first
- Errors in the app: `connectionProblem(error)` in `shared/connection.js` gives the reason for `ConnectionNotice`; `onRetry` returns its promise, so the button waits
- Reviews: `shared/reviews.js` and `useProductReviews` in web and mobile. `rows: null` means no answer yet, never "no reviews"
- Shipping speed: `store_settings.express_time` switches the choice on; `orders.shipping_speed` keeps it (null for an own agent and for older apps)
- Late emails: `OrderMailer::late()` and `retryDue()`; the dashboard row "Emails that are late" sends them

## Shipping agents, terms, review question (31 December 2026, update 57)

- Role `agent` with `users.shipping_agent_id`. `EnsureShippingAgent` puts the agent on the request; `PanelRoles::NAMES` stays staff only, so an agent never reaches `/admin/*`
- `ShippingAgentJob::step()` works out what comes next from the job, the order and the shipping quote. Name, phone and street go out only in the steps collect, way, done
- The price of an agent is internal. `getMyOrder` must never contain it (`ShippingAgentTest`)
- Every change of place or status goes through `OrderShipments::update`, for staff and agents
- `OrderMailer::queue(..., $when)` plans an email for later; `compose` checks again before it leaves
- Pages in `web/src/router` made with `later()` get their props since this update
- Not used any more, but the upload cannot delete them on GitHub: `web/src/pages/shop/ReturnsPolicyPage.jsx`, `mobile/src/screens/ReturnsPolicyScreen.jsx`, `returns-policy-draft.md`
- `expo-store-review` is a native part: it needs a new app build, not only an update over the air

## Languages (31 December 2026, update 57)

- Write every text in English in the code, as always. `shared/i18n/translate.js` looks the sentence up while it is drawn: `web/src/i18n` and `mobile/src/i18n` make every element (`jsxImportSource`)
- The lists: `shared/i18n/<code>.json`, English sentence to translation, a changing part is `{0}`. New or changed sentence: `npm run lint` in `web` names what is missing or no longer used. Texts of the API stand in `shared/i18n/server.json`
- A new language: a list, a line in `languages.js` with its countries (time zones), and a line in both `src/i18n/language.js`
- Which language: the customer's choice, else the phone or computer when it is not English, else the country. Windows says Nairobi for ten countries: there English stays unless the region is Kenya or the other one that reads Kiswahili
- Somebody's own words (products, chat, reviews, policies) get `data-own="1"` and are never translated
- Dates: `dateLocale()`, never `undefined`. Messages outside the page (`window.confirm`): `translate()`. `Alert.alert` in the app does it by itself
- Not translated: product names and descriptions, and the texts the owner writes

## Lessons of update 57

- Upload at most 95 files at a time on GitHub, about one second a file; the first part with `[skip ci]` in its message
- The upload cannot delete a file. An old file with text in it stops the language check: remove it on `https://github.com/zayqu/Alladin/delete/maziku/<path>`
- `deploy.sh` does not copy `web/dist/.well-known`; copy `assetlinks.json` by hand when it changes, and leave the other files there alone
- From the side panel of Chrome no own files can be uploaded. Work from the normal chat

## Language on the server, countries, store texts (built in the night of 31 December 2026, update 58)

- Shop and app send `X-Language` with a signed-in request; `RememberLanguage` keeps it in `users.language`. Only a settled language is sent (`settledLanguage()`), never the English of a page that is still loading
- Emails: write `Words::say('Sentence with {0}', $part)`. Lists: `api/lang/<code>.json`. `OrderMailer::language()` decides who gets which language: customers their own, administrators and agents English
- Phone notifications: `PushSender` translates the finished English text with `Words::known`. The list of notices in the database stays English, because shop and app translate it themselves
- `LanguageTest` finds a sentence without translation, a lost changing part, and a word that differs from the shop
- Countries: kept and sent by their English name, shown with `countryName()` / `countryChoices()`. The lists in `shared/i18n/countries` are written by `node shared/i18n/countries.mjs`, from Unicode
- Deleting an account also removes its phones and notices
- `store/google-play/README.md`: texts, data safety answers and steps for version 1.1.0. Nothing is sent without the owner's yes

## The menu of the app (1 January 2027)

- `ShopTabBar` stands under every page, as on the phone website (owner, 1 January: it disappeared on a category). `WithMenu` in `RootNavigator` puts it there; the tab navigator itself has no bar. Only the sign-in windows and an open keyboard hide it
- A new page of the app: add it to `pages` in `ShopTabBar.jsx` when it does not belong to Account
- To a tab only with `navigateToTab`. `navigate("Tabs")` puts a second copy of the whole shop on top
- Language, and every other list that can grow, is one line that opens a list (`CurrencyPickerModal` in the app, a `select` on the website), never a row of buttons (owner, 1 January). From 8 choices on the sheet has a search field
- Texts in the stores are general on purpose (owner, 1 January): no kinds of products, countries, ways of paying or shipping, or names of languages. Only the data safety answers are exact

## Money from the bank, returns, supplier orders (1 January 2027, update 58, FB-074 to FB-105)

- **Only `OrderMoney` makes a bank order paid** (`POST admin/recordOrderMoney/{id}`). A transfer as the bank shows it is one row in `bank_transfers` (`reference_key` is unique in the whole shop). What of it belongs to an order, goods or shipping, is a line in `order_receipts`: more than zero came in, less than zero went back, `voided_at` no longer counts. All lines of a transfer together are never more than the transfer, also when two staff save at once; its whole amount is only written with `transfer_tzs`. A known reference with something added ("part 2") is refused (FB-106). Never mark an order paid in another way, and never ask the customer for the bank reference we wrote
- Orders from before and online payments have no lines: `OrderMoney::state` then takes the total of a paid order
- What a customer copies into the bank app (amount, account number, reference) goes through `CopyValue` and `BankValues`, on web and app. The account number only when `accountNumber()` is certain: one line with the word account and one number. So keep the line "Account number: …" in the bank details of the admin
- What the customer has to do now stands first on the order page, and `orderTurn` says it in the list of orders
- `part_paid` on the customer's order says what came and what is missing. Words: `PART_PAID` in `shared/orderHelp.js`
- Whoever changes the payment of an order reads it again with `lockForUpdate` first. Use `Order::waitsForPayment()` on the locked row. `OrderChanged` means: it was cancelled or paid in the meantime
- No `lockForUpdate` on a row that may not exist (a reference that is looked up): MariaDB locks the gap and two people wait for each other. Look without a lock, and catch `UniqueConstraintViolationException`
- Inside a transaction a plain read shows the database as it was at the first read. What another customer did a second ago is only seen with `lockForUpdate`, also for related rows (`with(['order' => fn ($q) => $q->lockForUpdate()])`)
- Price requests: ask `QuoteRequest::stateOf($quote)`, not `$quote->state()`, whenever a customer may act on it: it knows the other prices. `Order::waitsForGoods()`: goods of a price request have no stock of ours, so a person confirms them (`confirmOrderGoods`); `ShippingQuotes::readyToShip` holds the same rule
- Returns only through `OrderReturns`, for customers and staff. Supplier orders: the status follows from the counted pieces, never from a choice
- A message of an exception is never shown to people: a `QueryException` is a `RuntimeException` too
- `shouldRenderJsonWhen` in `bootstrap/app.php`: everything under `/api` answers with data, also for a browser
- Payment companies: `CheckoutGateways::rightMode`. The real shop needs `APP_ENV=production` for live keys; bank transfer does not depend on it
- App, Shop page: every request stands alone (`settled`, `categoryRows`). `retryDelay` in `shared/connection.js` for every page that tries again by itself
