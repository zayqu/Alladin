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
| Old WordPress moved out of the live shop folder into `~/old-wordpress-20261227` on the server | 27 Dec |
| Google Search Console: `https://alladinevents.com/` added for the owner's account, sitemap sent in, Google read 10 pages | 27 Dec |
| Sourcing providers page: what all five offer, cost and ask; only the keys each needs; a real connection test. CJ answers with the owner's key | update 38 |
| Find products on CJ: search by words, real cost with shipping, "Add to shop" as a draft with own photos and price; the product remembers its CJ number and cost, for staff only | update 39 |

## Next, in this order

1. **The whole Sourcing and Providers page** (owner, 27 Dec; FB-001): not only CJ. Read the official documentation of every provider on the page (CJdropshipping, 1688, Alibaba.com, AliExpress, GullTrans and any other listed), then make the page really work for each one that can be connected.
   - First part is live (update 38). Which provider to build next waits for the owner
   - CJdropshipping, tried on 27 Dec with the owner's key: sign-in and word search work. **Event chairs: hardly any.** "Event chair" gives sets of 4 folding chairs for about $95 to $113 with 28 to 90 in stock; a folding chair is $29 to $408. Wedding decorations are plenty and cheap ($0.26 to $10, stock 20,000 and more). Photo search is refused for this account (level 3 needed)
   - Shipping from China to Tanzania by CJ, asked on 27 Dec, costs more than the goods:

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

- "Influencer-style Makeup Chair" (from CJ, active since 27 Dec): CJ has no way to ship it to Tanzania and it earns $3.75. Back to draft, or an own agent in China?
- Check the bank account number shown at checkout against the bank papers
- Two products named "Open Oval Ring Chair" at different prices: which name and price is right
- Apple developer account, for test builds on iPhone
- Keys for signing in with Google and Apple
- Apply to 1688 as a company, if factory chairs should be found from the admin. It is the best fit of the five
- The moved WordPress copy `~/old-wordpress-20261227` (3.2 GB, private): keep it, or delete it after a while
- Softaculous in cPanel still lists the old WordPress. If it ever writes files back into the shop folder, remove that entry
- Four older Google verification files lie in the shop folder. On 27 Dec Search Console listed only the owner for `https://alladinevents.com/`. The files do no harm; leave them unless the owner wants them gone
- Decisions in `feedback.md`: FB-005, FB-010, FB-015, FB-024, FB-025, FB-027, FB-028, FB-033, FB-036, FB-037
