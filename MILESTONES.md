# Alladin 2.0 milestones

The one list of what is done, what is next and what waits for the owner. Updated after every job. Last change: 28 December 2026.

New here, person or AI agent? Read `PROJECT_NOTES.md` first (rules and how everything works), then this file, then the open answers in `feedback.md`. `TODO.md` holds the background on Chinese suppliers.

How to use it: work from top to bottom, one thing at a time. A new small request goes to the end of "Small list", unless the owner says now. When something is live, move it to "Done" with its update number.

## Done and live

| What | When |
| --- | --- |
| New design from all Figma files: shop, app, admin | updates 27, 28 and earlier |
| Five main categories with all 427 products linked. Old state: `~/alladin-categories-backup-20261226.json` on the server | 26 Dec |
| Safe refunds and payment messages (FB-002, FB-003, FB-004) | 27 Dec |
| Same button styles everywhere | update 30 |
| Search by photo, on the website and in the app (tried by the owner on his phone) | update 31 |
| Buy now orders only the chosen product; exact totals (FB-007, FB-008) | update 32 |
| Customer chooses who ships; shipping price sent after packing (FB-006) | update 33 |
| Tablet menu and home banner (FB-017) | update 34 |
| Price filter keeps its meaning in another currency (FB-009); Kiswahili search words (FB-011) | update 35 |
| Orders never look lost (FB-014); sign-in keeps the place (FB-012); last pieces promised once (FB-016); emails tried again (FB-032) | update 36 |
| Reading and keyboard use, same buttons on web and app (FB-018, FB-019, FB-020); Google: titles, sitemap, real 404 (FB-021, FB-022, FB-023); faster first page and smaller photos (FB-029, FB-030, FB-031) | update 37 |
| Old WordPress moved out of the live shop folder into `~/old-wordpress-20261227` on the server | 27 Dec |
| Google Search Console: `https://alladinevents.com/` added for the owner's account, sitemap sent in, Google read 10 pages | 27 Dec |
| Sourcing providers page: what all five offer, cost and ask; only the keys each needs; a real connection test. CJ answers with the owner's key | update 38 |
| Find products on CJ: search by words, real cost with shipping, "Add to shop" as a draft with own photos and price; the product remembers its CJ number and cost, for staff only | update 39 |
| Bank receipt inside the order: the customer sends it, the owner gets an email and confirms or refuses in the admin | update 42 |
| Messages between customer and Alladin (shop, app, admin), help page, WhatsApp number taken away | update 42 |
| Delivery time before ordering (owner: 30 to 35 days, 7 days by express), changed in General Settings | update 42 |
| Price requests, notifications list with email choices, "new version" message | update 44 |
| Customer photos cleaned before they are kept; phone website without a footer; the app has the same top part as the phone website | update 44 |
| Money and stock safety: no "pay now" at the wrong moment, no receipt without payment, no order without a price, nothing shipped before it is settled, shipped goods never return to stock by themselves, Excel keeps photos (FB-040 to FB-045) | update 45 |
| Route on the order page (from, to, and where the order is now) in shop and app; the admin order page shows one next step with one button, the rest is folded away (owner, 28 Dec) | update 46 |
| Proof of handover: photos and signed papers kept in the order, seen by its customer, with an email (owner, 28 Dec). Search bar gone from Orders, Account and other pages without products | update 47 |
| China business address (sent by the owner 28 Dec) on Help and in the footer | 28 Dec |
| The three oval ring chairs have their own names (gold or silver, flat seat, curved seat); prices and links unchanged | 27 Dec |
| No home country any more: country chosen by the customer, neutral examples, countries by name, four wrong country codes repaired (Vietnam, Vanuatu, Yemen, Zimbabwe), own agent clearly only in China | update 49 |
| Delivery time says it depends on the country (owner, 28 Dec) | update 50 |
| Checkout: one press is one order, only what was on screen, same shillings in every currency, coupons by one rule (FB-046 to FB-049) | update 51 |
| Paid orders without pieces, shipping money by its own reference, refunds that ask about shipping (FB-050 to FB-052) | update 52 |
| Nightly locked backup of the database, with a download for administrators | update 52 |

## Next, in this order

1. **The whole Sourcing and Providers page** (owner, 27 Dec; FB-001): not only CJ. Read the official documentation of every provider on the page (CJdropshipping, 1688, Alibaba.com, AliExpress, GullTrans and any other listed), then make the page really work for each one that can be connected.
   - First part is live (update 38). Which provider to build next waits for the owner
   - CJdropshipping, tried on 27 Dec with the owner's key: sign-in and word search work. **Event chairs: hardly any.** "Event chair" gives sets of 4 folding chairs for about $95 to $113 with 28 to 90 in stock; a folding chair is $29 to $408. Wedding decorations are plenty and cheap ($0.26 to $10, stock 20,000 and more). Photo search is refused for this account (level 3 needed)
   - Shipping by CJ to the customer's country, asked on 27 Dec for one country, costs more than the goods:

     | Product | 1 piece | Shipping for 1 | 20 pieces | Shipping for 20 |
     | --- | --- | --- | --- | --- |
     | Wedding decoration, 45 g | $0.75 | from $2.65 | $15.00 | from $28.18 |
     | Artificial flower, 65 g | $0.94 | from $3.25 | $18.80 | from $40.13 |
     | Chair cover, 245 g | $2.07 | from $8.63 | $41.40 | $268.79, DHL only |
     | Tablecloth, 750 g | $7.18 | from $23.71 | $143.60 | $624.98, DHL only |
     | Folding chair | $29.46 | $248.45, DHL only | $589.20 | $2,224.29, DHL only |

   - The owner wanted the CJ search all the same (27 Dec): live with update 39. Orders are placed at CJ by hand. Search by photo waits for account level 3
   - Next provider: 1688, when the owner has applied and is approved. It is the best fit for chairs
   - CJ's free limit: 50,000 points a day, one word search 50, one photo search 1,000. No purchase on CJ for 30 days pauses the access
2. **App update in the stores. First thing now** (owner, 31 Dec): both stores still have the July app (iPhone build 25). It only knows Pesapal, cannot order, and shows shillings with a US$ sign. It has no updates over the air, so only a new store version helps. Since update 56 the server sends old apps to the website with a popup and a clear checkout message. New version number, new App Store text (it still says phones and chargers), Google upload key. Ask the owner before sending it in
3. **Requests and quotes** (part A below): live with update 44, tried by the owner on 28 Dec: works
4. **Shipping agents** (the owner wants Silent Ocean as the first partner): a page customers can see and an own dashboard for each agent. They offer their price in `order_shipping_quotes`, which already keeps several prices per order. Still to add: the agent on the price and the order, sign-in and rights, only their own orders visible
5. **Warehouses**: the same, a page and an own dashboard: goods in, storage, goods out. A `warehouses` table and stock per warehouse exist
6. **Then** the other parts of the table below

## The bigger parts of Alladin 2.0 (designed in Figma, not built)

All of them are drawn in "Alladin Adaptive Design". Look at the screens before building each one, and take one at a time to the end. The order is a proposal of 27 December; the owner may change it.

| Part | What it gives | Leans on | Decision needed from the owner |
| --- | --- | --- | --- |
| A. Requests and quotes | A customer asks for a product or a big quantity with photos; Alladin sends a price; the customer compares, accepts, and it becomes an order | Messages (built), bank payment, shipping price | Decided 27 Dec: a price stays valid for 7 days |
| B. Notifications | One list of what happened: order, price, message, payment. On phones as real notifications | Messages, orders | None |
| C. Shipping agents | Public page and own dashboard; agents offer a price on an order | A, sign-in with rights | Silent Ocean's agreement and prices |
| D. Warehouses | Goods in, storage, goods out, stock per place | C | Which warehouses, who works there |
| E. Purchasing | Orders to suppliers in China, joined to customer orders and quotes | A | Who approves a purchase |
| F. Business accounts | Several people of one company order together, with roles | Sign-in with rights | What a company must prove |
| G. Finance | Money in, money out, refunds and reports in one place | C, E | None yet |
| H. Marketplace | Other sellers with checked profiles; Alladin stays between buyer and seller | All of the above | Rules, checks and fee for sellers. Not before A to G work |

Smaller drawn parts to check against the shop when Figma is open: search by words with AI, saved addresses, return steps (100 to 109), payment result screens 05b to 05e.

## Small list

- **Ask customers for a review** (owner, 28 Dec), for Google, App Store and Google Play. Plan: once, some days after "delivered", first in the order and by email, polite and short. Android and iPhone show their own star window inside the app, which needs a part that comes with version 1.1.0. For Google, the owner needs a Google Business Profile. Rules of all three: no reward for a review, and ask every customer, not only the happy ones. Next to it always "Something is wrong? Tell us", so problems reach us first. A customer can already review a product in the shop: use that too
- Worldwide is the focus (owner, 27 Dec). Search knows common product words in 13 languages (`search-words.php`). For any word in any language it needs automatic translation, which costs money at most providers: choose one with the owner when more kinds of products are on sale
- The shop and the app themselves are in English only. The reviewer notes the owner wants worldwide languages (FB-072): first the building work so any language can be added, then languages one by one, with payment and policy words checked by a person. It is a large job: after the six money and stock findings
- Help says "By bank transfer": right today. When another way to pay is switched on, or delivery times differ by country, make these answers follow the settings
- Express at checkout: today the customer reads the 7 days and asks for it in the messages. Let him choose normal or express himself; the shipping price can then be sent for the chosen one
- The old order that says Refunded (PayPal, a test by the owner): look it up in PayPal, then add the reference or set it back to paid
- Returns page: built with update 42, empty until the owner says yes to `returns-policy-draft.md`. He wants to change it himself later: Admin > General Settings
- Business details (name, address, phone, email; asked for by e-commerce law) show on Help, Returns and in the footer when all four are filled in Admin > General Settings. The China address stands there since 28 Dec. The address that stood there before is kept on the server in `~/alladin-update-42/old-address.txt`
- The privacy policy text (Admin > Settings) does not speak of messages, photos and receipts yet; the owner approves the text
- Apps installed before the next store update still show the WhatsApp number, because they turn the phone number in General Settings into a WhatsApp link. The number stays there as business details, so this ends only when people update the app
- Ordering without an account is not built, and its switch is gone from the admin. Everything now goes through an account; ask the owner before building it
- Terms of Service page is missing
- Photos for the draft products
- A customer who chose Alladin shipping cannot change to an own agent after ordering

## Live with update 44, still to finish

- **Price requests** (part A) in shop, app and admin, tested from the request to the order. After it is live: one try by the owner, then add the photo of the offer to the order line
- **Notifications** (part B): list, needs action, email choices, in shop and app. Phone notifications are built; they wait for the owner's Firebase key, and must be tried on his phone before 1.1.0
- Photos from customers are cleaned before they are kept; phone website without a footer; the app has the same top part, menu colour and product cards as the phone website
- "New version" message with its three boxes in General Settings, and the honest "We can't reach the shop" screen. Fill the Google Play version only after Google approves 1.1.0
- Store pictures: need the real product photos from the shop, so after the block is gone. Version 1.1.0 after the owner's phone test
- Owner said yes on 27 Dec to sending the app to Google **after** he has seen everything (texts, pictures, answers)

## Before any new feature: the review of 28 December (feedback.md)

The six findings about money and stock (FB-040 to FB-045) are fixed with update 45, FB-046 to FB-049 with update 51, FB-050 to FB-052 with update 52, FB-053 to FB-056 with update 53, FB-057, 058, 059 and 068 with update 54, FB-064, 066 and 067 with update 55. Next: FB-073 (P1), then FB-060 to 063, 065 and 069, the P1 ones first, then languages (FB-072).

## "Production ready" list (video from the owner, 28 December), before Google Play

Checked in the code on 28 Dec. There already: small images (3), long lists in pages (4), no keys in shop or app (5), owner check (6), limited sign-in tries (7), input checked on the server (8), one order per press (9), emails after the answer (10), time limits for outside services (11), emails tried again with longer waits (12), tests before every update (14), an update that undoes itself (16).

To do:
- **13, nightly backup**: built (update 52). The owner chose the password on 28 Dec and the first backup is there. He should download a file every week to a USB drive. He said no to Google Drive: do not use it. Later his own Kali computer fetches the file, as a second copy on a separate disk. Not in the backup: photos and files sent by customers. Ask Asura what they keep
- **15, a message to the owner when errors jump**: built (update 53). Five errors in ten minutes send one email to the administrators, at most one in three hours
- 1 and 2, measure the slow questions to the database; add indexes and keep pages that rarely change only where it helps

## Waiting for the owner

- **Asura blocks the app from time to time** (ticket 471606). They confirmed: robot check for the whole server, no exception possible, no date. Decision proposed: move API and database to an own server (DigitalOcean, owner opens the account; look for the $200 credit). Same address `api.daraja.co.tz`, so apps need no change. Asura makes weekly backups only
- The Google upload key of the July app, or a reset of it in Play Console
- **Money from other countries** (asked 28 Dec): the bank account is in TZS. The owner asks his bank: does it accept USD and EUR from abroad, SWIFT code and exact account name, fee per payment, and can he open a USD account. Then: bank details per currency (USD account for customers abroad), later cards. Until then the shop says that the exact TZS amount must arrive
- A lawyer should confirm which currency an order from inside Tanzania may be paid in. Rules of 2025 (GN 198) ask for shillings inside the country; an amendment of 20 Nov 2026 (GN 372) leaves out contracts across the border
- "Influencer-style Makeup Chair" (from CJ, active since 27 Dec): CJ has no way to ship it to the country asked for and it earns $3.75. Back to draft, or an own agent in China?
- Check the bank account number shown at checkout against the bank papers
- Apple developer account, for test builds on iPhone
- Keys for signing in with Google and Apple
- Apply to 1688 as a company, if factory chairs should be found from the admin. It is the best fit of the five
- The moved WordPress copy `~/old-wordpress-20261227` (3.2 GB, private): keep it, or delete it after a while
- Softaculous in cPanel still lists the old WordPress. If it ever writes files back into the shop folder, remove that entry
- Four older Google verification files lie in the shop folder. On 27 Dec Search Console listed only the owner for `https://alladinevents.com/`. The files do no harm; leave them unless the owner wants them gone
- Decisions in `feedback.md`: FB-005, FB-010, FB-015, FB-024, FB-025, FB-027, FB-028, FB-033, FB-036, FB-037
- Firebase: the project is made (28 Dec). The notification key (FCM V1) is on expo.dev since 28 Dec, 14:07. `google-services.json` is there too. Test app 1.1.0 is on his phone and the first notification arrived (28 Dec, 15:17). Tapping it opens the right conversation (owner, 28 Dec, 18:17)
- Asura: why does the firewall block visitors, and can it stop for the web ports? (27 Dec, second time)
