# Alladin 2.0 milestones

The one list of what is done, what is next and what waits for the owner. Updated after every job. Last change: 27 December 2026.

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

## Next, in this order

1. **The whole Sourcing and Providers page** (owner, 27 Dec; FB-001): not only CJ. Read the official documentation of every provider on the page (CJdropshipping, 1688, Alibaba.com, AliExpress, GullTrans and any other listed), then make the page really work for each one that can be connected.
   - For each provider write down: what its API can do, how to get access, what it costs, its limits, and what the owner must do himself. Each form asks only for what that provider needs, with a "Test connection" button that tells the truth
   - A provider that gives no access to a business like ours is shown honestly as "not available yet", never as connected
   - CJdropshipping goes first. The owner's key is saved in Admin > Sourcing > Providers, encrypted, not yet tested or used.
   - First check that CJ has event chairs at all. If not, tell the owner before building more
   - Then a CJ search page in the admin (words or photo) with price, stock and shipping cost, and "Add to shop" as a draft with the owner's own price. Nothing is published or ordered by itself
   - CJ takes only an API key: remove the API secret field for it
   - Free limit: 50,000 points a day, one photo search costs 1,000. No purchase on CJ for 30 days suspends the access
2. **App update in the stores.** New version number, new App Store text (it still says phones and chargers), Google upload key. Ask the owner before sending it in
3. **Shipping agents**: a page customers can see and an own dashboard for each agent. They offer their price in `order_shipping_quotes`, which already keeps several prices per order. Still to add: the agent on the price and the order, sign-in and rights, only their own orders visible
4. **Warehouses**: the same, a page and an own dashboard: goods in, storage, goods out. A `warehouses` table and stock per warehouse exist
5. **Later**: messages, logistics

## Small list

- Guest checkout is not built
- Admin switches that do nothing yet: guest checkout, maintenance mode, show out of stock
- Terms of Service page is missing
- Photos for the draft products
- A customer who chose Alladin shipping cannot change to an own agent after ordering

## Waiting for the owner

- An old WordPress still lies in the live shop folder (`wp-login.php`, `xmlrpc.php` and more) and nobody updates it: a way in for hackers. May it be moved out? It is not used by the shop
- Check the bank account number shown at checkout against the bank papers
- Two products named "Open Oval Ring Chair" at different prices: which name and price is right
- Apple developer account, for test builds on iPhone
- Keys for signing in with Google and Apple
- Google Search Console: open it with the shop's Google account and send in `https://alladinevents.com/sitemap.xml`
- Decisions in `feedback.md`: FB-005, FB-010, FB-015, FB-024, FB-025, FB-027, FB-028, FB-033, FB-036, FB-037
