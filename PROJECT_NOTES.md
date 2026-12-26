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

## Live

- 2.0 design in the admin and the shop
- Colour choice per product; the minimum order counts all colours together
- Report a problem with an order; forgot password
- Sourcing providers page (a list only, nothing connected)

## Finished, waiting to go live

- Support number for customers (Admin > General Settings > Support Phone)
- Sign out in the shop
- "Download from" store icons in the footer instead of the app message on the profile page; links in Admin > General Settings
- A main category also shows the products of its sub-categories
- Tick and delete many: customers, customer groups, warehouses, purchase orders
- Deleting a customer can no longer delete an admin or staff account
- GitHub tests and builds every push to `maziku`

## Next, in this order

One thing at a time. New small requests go at the end of "Small list", unless the owner says now. The design stays first.

1. Finish the full 2.0 design: compare every live screen (shop, admin, app) with the Figma files and fix the differences
2. Group the 29 categories under Chairs, Tables, Furniture sets, Decor and table styling, Lighting; join the two floral categories. Only after "main category" above is live.
3. Search by image, running on the customer's own device, never on the server
4. Supplier quotes: a customer sends a photo, Alladin finds it in China
5. App update to the stores
6. Later: messages, warehouses for customers, logistics

## Small list

- Buy now button in dark mode should be gold
- Guest checkout is not built
- Admin switches that do nothing yet: guest checkout, maintenance mode, show out of stock
- Terms of Service page is missing
- Order emails go only to the customer, not to the owner
- Photos for the draft products

## Waiting for the owner

- PayPal: switch it on or not
- Two products named "Open Oval Ring Chair" at different prices: which name and price is right
- The $228 PayPal payment marked refunded: that label does not send money back, so check it in PayPal
- Check the bank account number shown at checkout against the bank papers
- App Store link for the footer (Admin > General Settings)
