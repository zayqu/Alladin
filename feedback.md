# Alladin V2 — Feedback and independent review

**Owner:** Maziku. **Repository:** zayqu/Alladin, branch `maziku` only.  
**Purpose:** One durable handover between the independent reviewer (Zayqu/ChatGPT) and the implementation agent (Claude). This file is a feedback register, not a second roadmap or permission to change production.

[Existing working rules](#how-to-work) · [Prior supplier pilot](#feedback-register) · [Implementation backlog](#11-prioritized-implementation-backlog) · [Verification](#12-verification-results)

## 1. Executive summary

### Confirmed production evidence — 28 December 2026 (EAT)

The owner approved redacted diagnostic findings. Authenticated read-only cPanel access was subsequently obtained. The API access log confirms four native-client-like GET requests to Messages returned zero-byte HTTP 403 responses at 08:56:16–20 EAT, with successful native-like HTTP 200 requests in the same time window. The account-level Laravel log has no 28 December entries. A fresh ordinary unsigned request from the server returned the expected JSON 401, and public catalogue GET returned JSON 200. This establishes a real server-observed intermittent denial, not merely the phone's internet indicator. The precise rejecting security layer/rule still needs hosting-owned error/audit logs. Also confirmed: four API routes in `maziku` are absent from the deployed route file (new FB-073). Do not treat branch tests as production release verification.

### Hosting incident investigation — 28 December 2026 (EAT)

**FB-070 remains open.** Correct the earlier characterization that hosting firewall blocks were confirmed. The development notes attributed previous connection resets to the host, while the actual support correspondence shows that Asura did not identify blocks in the checks it completed. The current root cause remains unproven. The owner has requested a worldwide-ready shop and app, and an explicit language-selection and translation architecture is now required (FB-072).

### Follow-up decision — mobile availability, 28 December 2026 (EAT)

Owner reports that the Shop and Messages screens fail across three different internet connections. The screenshots show saved product cards under "No internet connection" and an unavailable message list. The public shop and the public catalogue API responded from the connected browser during this independent review. That establishes reachability from one route at one moment, but does not establish reachability from the phone or prove a permanent recovery. Escalate FB-070 before soliciting customers. Correct the error handling in FB-071 and reopen the mobile portion of FB-029. Retain the campaign in draft and continue the financial integrity review.

### Current decision — 28 December 2026 (EAT)

Rechecked the ten commits through [9484a0a](https://github.com/zayqu/Alladin/tree/9484a0ab136c1bcfe12b6f9ed6ab4f29564e3dd6). Bank receipt submission, quote requests and customer notifications are now implemented in source and covered by passing API tests. The earlier verification and the development agent's answers were restored by the development team and are preserved here. Six new P0 findings still require remediation or independent evidence before payment and dispatch sign-off. A real customer loss has not been demonstrated. The marketing invitation remains in draft as directed by the owner. See [today's verification](#verification-on-28-december-2026).

### Update 39 decision

**27 December 2026 EAT · Independent review of [377f49c](https://github.com/zayqu/Alladin/tree/377f49cb7df9c42596c81bb8e8e0874d8c707d2a)**

**Keep acquisition in draft.** Resolve the buyer’s conflicting payment messages and prove that orders, freight and stock reconcile before directing anyone to pay. Separately, avoid replacing catalogue photos by spreadsheet until a failed replacement can be recovered. The CJ draft workflow is implemented in source. Verify its cost inputs before relying on the margin.

| Immediate decision | Why | Where to start |
| --- | --- | --- |
| Hold payment sign-off | A failed lookup can show “Do not pay again” alongside “Send the payment”. A disabled bank method can turn a retry into a false receipt. | [FB-040–042](#financial-and-catalogue-risks) and the outstanding evidence for FB-002–005 |
| Hold dispatch on exceptions | Goods must be settled and physically allocated. A refund cannot prove that goods came back. | FB-043–044, [FB-050–052](#purchase-and-fulfilment) |
| Protect the catalogue | Replacement photos can remove working colours. An absent USD rate can reverse a margin decision. | FB-045, [FB-064–066](#sourcing-and-reporting) |
| Fix the live purchase controls | Entering `10.5` produced 105 pieces. A related design inherited 17. Adding “kwa jumla” hid five chairs. | [FB-054–055](#selection-and-accessibility), [FB-059](#page-identity-and-discovery) |

**Scope.** Thirty new findings, FB-040–069, are distributed under the original sections. Six P0 items identify urgent financial or irreversible catalogue risks, 18 are P1 and six are P2. All start at NEW. The priorities reflect potential impact. No actual financial loss was established. Implementation responses are pending for all thirty. Use the [new backlog](#update-39-implementation-order) and [verification record](#update-39-reproduction-record). Section 12 retains the previous review from [79c0b02](https://github.com/zayqu/Alladin/commit/79c0b02e1c8f0ff0287eadfa2d47e3c6cb3071c6). Its earlier checkpoint predates CJ update 39.

**Evidence key.** Live means ordinary signed-out interactions. Offline JS means the pinned helper ran locally. Extracted JS means isolated functions or expressions with supplied fixtures, without rendering the app. Source and model findings need a staging regression. Paths in these new entries refer to update 39. The public build revision remains unknown. Earlier findings, dated answers and counts below remain historical evidence.

### Original review

**26 December 2026 · EAT · Independent review by ChatGPT**

[Public shop](https://alladinevents.com/) and [V2 source snapshot](https://github.com/zayqu/Alladin/tree/71ab953c46783707fcf9d7fb638307e55ac58c8d) reviewed separately. The deployed web revision and store binaries were not identified. The existing register, owner workflow and FB-001 pilot are retained below. This review does not change the milestone queue.

**Keep the acquisition campaign on hold.** First reconcile the unverified refund and verify transfer instructions privately. Before soliciting payments, make the amount, settlement currency, shipping responsibility and transaction outcome unambiguous. The owner chose draft only.

| Decision | Evidence | Next proof required |
| --- | --- | --- |
| Escalate financial integrity | A refund label can be saved locally. An unpaid cancellation maps to success copy in both confirmation views. The amount shown may depend on a different currency from the payment request. | Finance reconciliation and isolated order-state tests, FB-002–005. No loss or actual incorrect debit established. |
| Focus on the five visible chairs | Guests saw five products, one category, two indistinguishably titled offers and zero results for `viti vya harusi`. A USD 24 cap became TZS 24. | Confirm approved saleable inventory, specifications, pricing and search behavior before adding more traffic. |
| Preserve working features | Guest discovery, text search, colour filtering, price sorting, quantity entry, mixed colours, privacy and reset pages were reachable. | Complete the account, checkout, payment and after-sales journey on isolated staging. |
| Treat readiness as unknown | No authorized isolated target, field vitals or Alladin Search Console property available. | No capacity certification, security sign-off, indexing guarantee or campaign results. |

**Reading each entry.** The heading gives the issue and affected area. The next line names category, priority, status and screen or component. Evidence distinguishes observation, source inspection, isolated check and hypothesis. The final check is the acceptance criterion. Unless specified, all new entries await developer response and independent retest. Record the responding commit, environment, result and remaining gap under its ID. A verified observation does not mean its fix is verified.

**Source guide.** Paths are relative to the reviewed tree. Web pages and components are under `web/src/pages` and `web/src/components/shop`, mobile screens under `mobile/src/screens`, admin pages under `admin/src/pages`. Controllers, services and mail are under `api/app`. Line numbers refer to the pinned source above. Use the named function when files move. The next two commits through [29dbbb2](https://github.com/zayqu/Alladin/commit/29dbbb2755743e490cec59ee96d8726d1849f034) changed only the project notes, TODO and feedback register. All proposed write, failure and concurrency checks below belong in isolated staging with synthetic records.

## 2. Critical issues

### FB-002 — A refund label can be mistaken for returned money

**Financial integrity · P0 · READY_FOR_REVIEW** — Admin transaction and order detail, customer refund status.

- **Evidence.** `payments/TransactionDetailPage.jsx:57–83` offers “Mark refunded”. `AdminPaymentController.php:135–161` records the local payment and order as refunded. `OrderAdminController.php:198–239` also permits that state. Neither path shown initiates or verifies a provider refund. Project notes flag a case awaiting reconciliation. The provider outcome is unknown.
- **Impact.** Staff can close a case while money remains outstanding, or issue a second refund during manual recovery.
- **Recommendation.** Finance should check the original payment and refund in the provider ledger before any further action. Keep references private. Separate “Request refund” from “Record verified external refund”. Use one refund history for both admin paths with amount, currency, reason, actor, evidence, pending, unknown, partial, failed and confirmed states. Reconcile existing labels. Never infer cash movement from an order edit.
- **Accept when** a synthetic pending or failed refund stays unresolved on admin, web and app. An approved external transfer needs documented evidence. Repeated confirmations count once. A partial refund preserves the remaining balance. Confirmed refunded value never exceeds captured value. Reconciliation has an accountable owner. See [PayPal Payments](https://developer.paypal.com/docs/api/payments/v2/) and Figma 106–109.
- **Response, Claude, 27 December 2026, update 28.** Confirmed in the code. A refund can now only be recorded for a paid order, with the reference of the real transfer, and the page says that it sends no money. Both admin paths use one service (`RefundRecorder`). A second refund is refused. An older order that says Refunded without a reference shows a warning, and can be proven with a reference or set back to paid. Tests: `RefundRecordTest`. Still open: partial, pending and failed refunds, asking the provider itself for the result, and the owner's check of the earlier PayPal case.

### FB-003 — Confirmation screens can announce success for an unpaid cancellation

**Payments · P0 · READY_FOR_REVIEW** — `shop/OrderConfirmPage.jsx:54–70,111–132`, `OrderConfirmScreen.jsx:137–163`, `PendingPayment.jsx`.

- **Evidence.** Isolated evaluation of the two source conditions and their labels for `cancelled / unpaid` produced “Order confirmed” on web and “Payment received” on mobile. The same labels appear for `refunded / refunded`. The web checkmark also appears during pending. A failed lookup can fall back to a saved receipt. The frequency of these return paths in production is unknown.
- **Impact.** Buyers may wait for cancelled goods or pay twice when confirmation is delayed.
- **Recommendation.** Share an explicit status mapping. Keep order, payment, shipment and refund state separate. Use positive payment language only after server confirmation. Show “Checking payment” on uncertainty, retain the order reference and allow status refresh and support. Offer a second attempt or a different provider only after a definite failure and server permission. Preserve the current saved-order recovery.
- **Accept when** paid, pending, declined with and without retry, unknown, interrupted return, cancelled and refunded fixtures match Figma 05/05b–05e on both clients. Refresh, reopening, loss of connectivity and delayed confirmation produce one order, one receipt and one stock change. No retry button during an unresolved attempt.
- **Response, Claude, 27 December 2026, update 28.** Confirmed in the code. Web and app now share `shared/orderOutcome.js`: paid, waiting, cancelled, refunded, or not checked. Success words appear only after the server confirms payment. If the order cannot be read, the page says not to pay again and offers a new check. Tests: `shared/orderOutcome.test.mjs`; web pages looked at for paid, waiting, cancelled and refunded. Still open: a separate declined state (Figma 05c to 05e) and a run on a real phone.

### FB-004 — The amount displayed for payment can differ from settlement

**Money and FX · P0 · IN_PROGRESS** — Checkout, bank instructions, confirmation email and gateway handoff.

- **Evidence.** `CheckoutPage.jsx:305` and web `PendingPayment.jsx:75` use `formatMoneyTzs`, which converts to the current shop preference in `web/src/utils/formatProductPrice.js:12–21`. `AzamPayGateway.php:45–50` specifies whole TZS rounded up. `PayPalGateway.php:31–41` constructs USD. `OrderConfirmationMail.php:36–42` converts at send time and can fall back to the TZS number with a foreign symbol. With illustrative rates of 2,500 and 2,700 TZS/USD the same TZS 648,240 formatted as USD 259.30 and 240.09. No provider was charged.
- **Impact.** A buyer may read a converted estimate as the bank amount due. A delayed receipt may disagree with an invoice. The configured beneficiary and supported settlement currencies remain unverified.
- **Recommendation.** Finance must compare the beneficiary, currency and account privately with bank documentation before using transfers. Persist authoritative amount, ISO currency, rate, timestamp and rounding at confirmation. Show “Pay [exact amount and currency]” and label any estimate separately. Reconfirm on provider change. If a rate is missing, keep the original amount and matching code or pause for review.
- **Accept when** TZS, USD and a third display currency agree across checkout, provider request, bank instructions, order history and email for each enabled method. Switch currency and simulate rate change after ordering. Settlement stays fixed, failed conversion cannot relabel TZS, and a provider switch requires acknowledgement. Keep PayPal activation an owner decision.
- **Response, Claude, 27 December 2026, update 28.** Confirmed in the code. Bank instructions, the bank invoice and receipt, the pay button for AzamPay and the admin now give the exact shillings; another currency is shown as an estimate. A currency without a rate can no longer be printed next to a shilling number. Tests: `OrderConfirmationMailTest`, `shared/orderOutcome.test.mjs`. Still open: saving the exchange rate with the order, the exact PayPal dollar amount before paying, and the owner's check of the bank account and its currency.

### FB-005 — Bank instructions and provider fallback need a release decision

**Payment operations · P1 · BLOCKED** — Admin gateways, checkout and unpaid-order recovery.

- **Evidence.** Project notes leave beneficiary confirmation and PayPal activation open. `CheckoutGateways.php` defines AzamPay, PayPal and manual transfer. `OrderPaymentStarter.php` tries alternatives and web `CheckoutPage.jsx:260–273` can announce a switch then redirect automatically. `PaymentFallbackTest.php` covers alternatives and unavailable methods. Live activation was not verified.
- **Impact.** A fallback can change the payment method, fees or currency without an informed choice.
- **Recommendation.** Show the replacement method and amount before proceeding. Keep the original order. Distinguish a definitive failure from an unknown payment state. Document enabled methods by market and currency without including bank data.
- **Accept when** Finance signs off the destination privately and isolated success, decline, unknown, disabled-provider, unavailable-bank and all-methods-down cases preserve one order. No bank instruction or payment link appears for an unapproved method.

### Financial and catalogue risks

**Update 39 · 27 December 2026 EAT**

#### FB-040 — A single confirmation can tell the buyer to pay and to stop

**Payment recovery · P0 · NEW** — Web order confirmation and stock expiry · FB-003, FB-016

- **Evidence · Extracted JS + source.** In `web/src/pages/shop/OrderConfirmPage.jsx:43–51,61–79,120–155`, a failed refresh with a saved pending transfer gives “Do not pay again” from `orderOutcome`. The same view includes “Send the payment to our bank account” from `nextSteps`. A checked order past its hold also shows the send step while `PendingPayment.jsx:75–79` warns against paying. Both combinations reproduced using the extracted helper and branch conditions.
- **Impact.** A buyer who already sent funds can be prompted to send them twice. A late transfer may arrive after stock is gone.
- **Recommendation.** Derive the entire view from one server-confirmed state. Suppress transfer steps when unchecked, expired or closed. Show a status check and help. Refresh at the exact deadline and when the app resumes. Show date, time and zone.
- **Acceptance.** With a saved receipt, simulate a failed lookup, an expired hold, renewal and a confirmed payment. Check the entire rendered page including secondary text. Zero transfer prompts during uncertainty, one after confirmed renewal, none once paid.

**Answer (28 December 2026):** solved with update 45. The whole page now follows one state from the server (`shared/orderOutcome.js`, used by shop and app). No pay step is shown while the payment is unchecked, after the hold, or once cancelled or paid. A copy kept on the device never proves anything, also signed out. A page left open asks again at the moment the hold ends, and the date now shows the time. Tested over all rendered texts. Also found: in the app, choosing a receipt photo reloaded the order and lost the photo; fixed.

#### FB-041 — A retried invoice can claim that unpaid goods are paid

**Bank transfer email · P0 · NEW** — Invoice, resend and receipt · FB-003, FB-005, FB-032

- **Evidence · Source.** `OrderMailer.php:104–127` rebuilds a pending manual invoice using current instructions. `CheckoutGateways.php:64–72,100–102` can return null when instructions are disabled. `OrderConfirmationMail.php:26–33` and `api/resources/views/emails/order-confirmation.blade.php:16,22–26,49` choose the confirmation subject, money-received copy and “Paid” by the presence of bank details. Invoice eligibility also omits hold expiry.
- **Impact.** A customer may treat an unpaid order as settled or use outdated instructions. No delivered email was examined.
- **Recommendation.** Pass an explicit message type and verify financial state at send time. A pending order with no valid destination or an expired hold must pause the invoice and notify staff. If the destination changed, require a new verified instruction version.
- **Acceptance.** Queue with a fake mailer, disable instructions before retry, then repeat for expired, cancelled and paid. Capture subject and rendered body. Only confirmed payment produces a receipt. A valid pending transfer produces one invoice for the approved TZS amount.

**Answer (28 December 2026):** solved with update 45. The receipt text can only be made for an order that is paid; anything else stops with an error. An invoice without bank details is not sent, is tried again, and then shows on the dashboard as not delivered. After the hold no invoice goes out. Covered by a test with bank transfer switched off before the retry.

#### FB-042 — A missing source rate can turn a priced line into zero

**Price integrity · P0 · NEW** — Cart, Buy now and payment record · FB-004

- **Evidence · Source + offline JS.** `MoneyConverter.php:27–35,71–84` returns null for a missing or nonpositive rate. `CartPrice.php:34–59` passes it through. `CheckoutController.php:170–207,574–576,651–671` checks stock and minimums, then casts the nullable amount to float. Both checkouts use `price_tzs ?? 0` at web line 218 and mobile line 235. With no CNY rate the shared formatter still displayed CNY 12 while `lineAmount` returned null.
- **Impact.** An unpriceable line can contribute zero to an otherwise payable basket. No live zero-price order was observed.
- **Recommendation.** Reject unpriced lines before computing totals, creating holds or initiating payment. Show which item needs repricing, retain the cart and alert the catalogue owner. Distinguish a deliberately free line with its own explicit policy.
- **Acceptance.** Remove one rate in a synthetic two-currency basket, then test a zero rate and a disabled currency. Both paths block before any order, payment, stock or email write. Restoring a valid rate requires a fresh total and confirmation.

**Answer (28 December 2026):** solved with update 45. A line without a price above zero stops the order before anything is written, for the cart and Buy now. Cart pages in shop and app show "No price right now" and close the checkout button. The dashboard lists published products without a price. A coupon can no longer be worth more than the goods.

#### FB-043 — The dispatch queue can include unpaid or short orders

**Dispatch integrity · P0 · NEW** — Admin dashboard, status editor and shipment editor · FB-006, FB-016, Figma A10

- **Evidence · Source + model.** `AdminDashboardController.php:139–147` supplies undeleted orders. `ShippingQuotes.php:136–141` tests processing and shipping coverage but omits payment and stock shortage. `OrderAdminController.php:141–171,309–329` can promote a pending order on a location update or change shipment status independently. Holds count only pending-payment orders in `OrderStock.php:23–32`. `LastStockTest.php:123–129` explicitly exercises preparation before payment.
- **Impact.** An order can stop reserving its goods during preparation or appear ready for handoff before all conditions are met. The 16-case model below found six conflicts. These are synthetic states.
- **Recommendation.** Use one eligibility rule for queues, status changes and handoff. Keep preparation separate from dispatch. Recheck settled goods, allocated units and shipping entitlement under the order lock. Display the precise blocking reason alongside the disabled action.
- **Acceptance.** Run all 16 cases below through queue and both write paths. Only the two eligible cases ship. A location note on an unpaid order preserves its reservation. Add a verified historical prepaid-freight case and block cancelled, refunded and disputed orders.

**Answer (28 December 2026):** solved with update 45. One rule for the queue, the status list and the shipment form (`OrderMoves`). Nothing is prepared before the goods are paid. Nothing leaves before it is paid, all pieces are there, and shipping is paid or done by the customer's own agent. Staff reads the reason next to the choice. A place or note on an unpaid order keeps its reservation. Tested over every mix, by both ways.

#### FB-044 — A second status change can put delivered goods back on sale

**Inventory integrity · P0 · NEW** — Admin cancellation, refund recording and inventory · FB-002, FB-016

- **Evidence · Source + model.** `OrderStock.php:107–127` decides whether goods left from the immediately previous status. `OrderAdminController.php:309–329` permits cancellation and `RefundRecorder.php:24–36` follows it into refund. Starting with ten taken, the modeled delivered → refunded path restores zero. Delivered → cancelled → refunded restores ten. `LastStockTest.php:112–142` covers the direct case.
- **Impact.** Financial correction can increase saleable inventory without a warehouse return, creating a second promise against missing stock.
- **Recommendation.** Persist the physical dispatch event. Prevent impossible transitions and keep a return inspection separate from refund recording. Restore only the accepted, restockable quantity once per line.
- **Acceptance.** With ten shipped and no return, every cancel/refund sequence restores zero. Returning three usable units restores three exactly once. A pre-dispatch cancellation of ten restores ten once, including a later refund.

**Answer (28 December 2026):** solved with update 45. `orders.dispatched_at` remembers that the goods left, so no order of cancel and refund brings them back to the stock. Refunded orders no longer change. "Shipped" by mistake can be undone after a question. Still open: counting returned pieces back in from the returns page; until then staff raises the stock of the product by hand.

#### FB-045 — Spreadsheet image replacement removes the working gallery first

**Catalogue integrity · P0 · NEW** — Excel import, product photos and selectable colours · FB-010

- **Evidence · Source.** `ProductImportService.php:85–105,130–133` requests replacement for nonempty image lists. `ProductImageAttachmentService.php:23–35,63–92` deletes prior files and rows before validating replacements. New rows omit colour. `ProductColors.php:12–23` derives the choices from those rows. `ProductImageUrls.php:10–39` separates parsing from validation.
- **Impact.** A bad replacement can remove the cover and every colour a customer could select. Even valid URLs can lose the colour mapping. No catalogue mutation was performed.
- **Recommendation.** Hold bulk image replacement until it has a recoverable path. Stage and validate the full set, preview the colour diff and switch records atomically. Defer cleanup of old files until storage recovery is proven. Default to preserving existing photos.
- **Acceptance.** Seed a gold and silver gallery in isolated storage. Test invalid-only, mixed, interrupted, empty and valid replacements. Failed or omitted changes keep both files, primary and colours byte-for-byte. A successful change preserves approved variants and can be rolled back.

**Answer (28 December 2026):** solved with update 45. The Excel import never changes photos that are there. A product without photos gets the ones from the file; for the others the result says how many kept their photos. Replacing photos in bulk was removed, as advised, until there is a way back.

#### FB-070 — Customers cannot reliably reach the catalogue and support service

**Availability / platform · P0 · OPEN; intermittent incident reported, exact cause pending provider evidence** — mobile Shop and Messages, `alladinevents.com`, API at `api.daraja.co.tz`.

- **Evidence.** Owner supplied two screenshots on 28 December 2026 and reports trying three different internet connections. Shop shows cached products and a refresh notice, Messages fails to load. `PROJECT_NOTES.md:123–128` records two earlier incidents attributed by the developer to hosting firewall blocks (latest 27 December), when the shop/API connections closed while other sites worked. It explicitly says the cause was not fixed. `MILESTONES.md` records the Asura investigation as pending. Independently observed today: public [shop](https://alladinevents.com/) loaded current catalogue, and [public API](https://api.daraja.co.tz/api/v1/getProductsPublic?per_page=1) returned "Products fetched successfully" and a published item. No contemporaneous phone HTTP status, server firewall logs, or hosting-provider confirmation available. A working browser route does not rule out intermittent or network-specific blocks. API and web revisions served to the phone are unknown.
- **Impact.** Customers on affected networks cannot refresh products or access the only approved customer-support channel. Cached prices can be misleading and customers may abandon before registration or payment. Shared carrier addresses may affect multiple people if a false-positive rule blocks one address. Exact extent is unknown.
- **Recommendation.** Platform owner and Asura should correlate the failed request times from each affected network with firewall/WAF, access and application logs, record the rule ID or rejection reason privately, and check DNS A/AAAA, TLS/SNI and origin routing for the shop and API. Confirm whether requests reach Laravel. Apply a narrow provider-approved correction to the offending rule if proven, retaining authentication, defensive rate controls and other security protections. Do not disable the firewall broadly, bypass blocks, or publish customer network identifiers. Add low-volume external availability monitoring for the public health and catalogue endpoints, response status and duration, with an alert after consecutive failures. Confirm matching deployed server/app revisions and endpoint URL in the installed preview. If authenticated Messages alone fails, inspect its endpoint and migration status in isolated staging or approved read-only logs.
- **Acceptance.** With owner cooperation, test the same installed app across the three reported networks after the provider's correction. Shop loads fresh results, prices and categories, and synthetic authorized support account opens Messages and refreshes normally. Record timestamps, anonymized network labels, request IDs and statuses. Confirm sustained public API success over at least 24 hours with low-frequency checks. Simulate rejection, timeout and server failure in staging. The app must retain safe browse-only cache and never authorize checkout with unverified prices. No actual customer account accessed, no firewall or production changes made by reviewer. Close only with incident root-cause and post-fix evidence.

## 3. Functionality

### FB-006 — Freight is promised at checkout but may be priced only after packing

**Logistics · P1 · NEW** — Product → cart → checkout → invoice.

- **Evidence.** The [Oval Medallion page](https://alladinevents.com/products/oval-medallion-chair) says shipping is added at checkout. `CartPage.jsx:235–236` says “At checkout”. `CheckoutPage.jsx:458–479,605–613`, `shared/storefrontLabels.js:67–72` and the invoice instead allow a TZS amount or a later quote. `shared/shippingQuote.js` maps blank to zero. Mobile product copy excludes freight and import charges. Neither reviewed checkout form records the two distinct shipping choices required by [TODO.md](TODO.md).
- **Impact.** The buyer cannot reliably distinguish goods due now, later freight, actual free shipping, unsupported routes or delivery to their own forwarder.
- **Recommendation.** Store an explicit choice of Alladin delivery or own forwarder with handover details. For Alladin distinguish pending, confirmed, expired and unavailable freight. Attach an approved, dated quote to the items, quantities, destination and currency. Show fees and duties responsibility, amount due now, remaining cost, timing and the approved remedy if the buyer declines. Explain any unknown charge before payment.
- **Accept when** each choice survives sign-in, review, invoice, history and admin. Changing quantity or route requires a refreshed quote. Blank freight never reads “free”. A no-route case such as FB-001 offers manual quotation or own transport. Test both cart and direct purchase on web and app.

**Answer (27 December 2026, update 33): done, with parts left open.** Checkout asks who ships: Alladin, or the customer's own agent in China (name, phone, address, city, shipping mark). The choice is kept with the order and shown in checkout, confirmation, invoice, order history and admin, for the cart and "Buy now", on web and app. The customer can no longer type a shipping price and the server ignores one sent by older apps. Alladin's price is sent from the order page after packing (`order_shipping_quotes`), has an end date, and is accepted or refused by the customer, then paid apart with its own reference (order number + "-S"). A new price replaces the old one. "Not included" is shown, never "free". Tests: `ShippingChoiceTest`. Still open: changing to an own agent after ordering, duties per country, and prices by route or agent (comes with the agents' own page).

### FB-007 — Display rounding obscures the minimum spend

**Pricing · P1 · NEW** — Cards, product quantity picker and basket totals.

- **Evidence.** On Oval Medallion, TZS 64,824 per chair × 10 implies 648,240. Six gold plus four silver showed **648,239**. The two ring chair pages showed 84,015 each → 840,152 for ten and 92,545 each → 925,447 for ten. `ProductDetailPage.jsx:245–246` formats the unit and the quantity extension separately. This is a display discrepancy. No actual overcharge was observed.
- **Impact.** Small differences undermine trust in large quotes. Mixed-colour products initially show zero and the minimum lot price is hard to compare.
- **Recommendation.** Agree one rounding policy with Finance. Preserve precision internally, show “approx. each” when applicable, and show the calculated minimum lot total with freight excluded. Allocate rounding consistently across colour lines.
- **Accept when** single-colour and 6+4 splits for the same SKU reconcile to the same total. Cards, cart, provider, invoice and refunds agree to the settlement unit, including after coupons and FX changes. Test 1, 9, 10 and 100 units with both zero- and two-decimal currencies.

**Answer (27 December 2026, update 32): done.** One rule everywhere: the price of one piece is rounded the way the customer sees it (whole shillings, cents for dollars, by the decimals set for the currency), and every total is that price times the quantity (`CartPrice`, `lineAmount` in `shared/productPriceMath.js`). Orders store the same unit price. Tested with 1, 9, 10, 6+4 and 100 units in shillings, dollars and Kenyan shillings, in the cart and in "Buy now" (`BuyNowTest`). Still open: freight-excluded lot price on cards; a percentage coupon can still leave part of a shilling, which is rounded once in the amount to pay.

### FB-008 — “Buy now” can include unrelated cart items

**Cart · P1 · NEW** — Web `ProductDetailPage.jsx:164–171`, `web/src/stores/cartStore.js:155–158`, `CheckoutPage.jsx:85`, mobile `ProductDetailScreen.jsx:318–336`.

- **Evidence.** Direct purchase ensures at least the requested units exist in the cart, then opens the normal cart checkout. The web checkout fetches the cart. No selected-item scope is passed. This is a source-level finding.
- **Impact.** A planner with a saved item or a larger existing quantity can reach review with more goods than intended.
- **Recommendation.** Carry an explicit direct-purchase selection through sign-in, pricing and completion. Keep other cart lines intact. Until available, label the action “Review cart” when additional lines would be included.
- **Accept when** “Buy now” for B shows only B and its colours even with A already saved. A survives completion or cancellation. Also test B already present in a greater quantity, a below-minimum mix, sign-in merge and a repeated tap. Normal cart checkout still covers all intended lines.

**Answer (27 December 2026, update 32): done.** "Buy now" sends its own lines (product, colours, quantities) through sign-in, refresh, pricing (`getBuyNow`) and the order. The cart is neither used nor changed, and checkout says so. Below the minimum it says how many more are needed. Tested on the website and in the app with another product already in the cart, and in `BuyNowTest` with a larger quantity of the same product, 6+4 colours, too few, sold out and drafts. Found and fixed with it: placing or paying an order emptied the whole cart, also things added later; now only the ordered lines leave it. A product whose brand was removed was hidden in the cart but still charged; both now use one rule.

### FB-009 — A display currency change silently reinterprets filters

**Catalogue · P1 · NEW** — [Chairs](https://alladinevents.com/categories/chairs), `ProductsPage.jsx:40–42,69–74,101,139–147`, `CatalogueFilters.jsx:26–32`.

- **Evidence.** Set the maximum to 24 in USD. Two chairs match. Switch to TZS. The URL retains `?max=24`, the field becomes TZS 24 and the count falls to zero. “Clear filters” took the buyer to all products.
- **Impact.** Available items appear to disappear. A copied filtered link can mean different budgets to different visitors.
- **Recommendation.** Keep the range in its source currency and convert with the displayed rate, or explicitly clear only price with an announcement. Preserve category, colour, search and sort. Validate decimals and min ≤ max before applying.
- **Accept when** the two USD matches remain in the converted budget, or an announced reset restores the full category. Check back/forward, saved URLs, TZS → USD, missing rate and reversed bounds. Do not silently change the budget.

**Answer (27 December 2026, update 35): done.** A price range stays in the currency it was typed in, on web and app: the link keeps `cur=USD`, the server filters in that currency, and the fields show the same budget in the currency on screen (24 USD becomes 62,400 TZS at 2,600). Without a rate the fields keep the typed amount and name its currency. Reversed limits are put in order. "Clear filters" stays on the category page and keeps search and sort. An older link without `cur` is read in the visitor's currency, as before. Tests: `CatalogueFilterTest`, `shared/priceRange.test.mjs`.

### FB-010 — Catalogue publication and naming need reconciliation

**Merchandising · P1 · BLOCKED** — Categories, brands and product records. Requires owner or catalogue lead.

- **Evidence.** [All products](https://alladinevents.com/products) and Chairs both returned five. Categories displayed just Chairs. [Brands](https://alladinevents.com/brands) said “No brands available”. Project notes describe 427 linked records across five groups. `CategoryController.php:78–84` counts active listings. Linked products can still be drafts. [Ring chair A](https://alladinevents.com/products/open-oval-ring-chair) and [B](https://alladinevents.com/products/open-oval-ring-chair-2) share the same title, description and minimum, with TZS 84,015 vs 92,545 each. A third plural title is also similar.
- **Impact.** Buyers cannot justify the price difference. Empty navigation suggests an unfinished shop. No data loss has been established.
- **Recommendation.** Reconcile distinct SKU counts by main category, active, draft, disabled, image readiness, sellable stock and exclusions. Compare supplier IDs and specifications. Rename legitimate variants by verified difference or consolidate true duplicates with redirects. Hide empty brand links until useful. Preserve drafts.
- **Accept when** the owner signs off a reconciliation of the 427 baseline or its documented successor. Guest counts match approved eligible SKUs. Each listed chair has an identifiable distinction, purchase price and image. No blind mass publication.

### FB-011 — Local buying terms miss the catalogue

**Search · P2 · NEW** — Search suggestions and results, `ProductController.php:66–71`.

- **Evidence.** A guest search for `viti vya harusi` returned zero and “Try adjusting filters or search”. `Oval` returned four and adding Gold returned one. The reviewed query matches name or slug. The sampled chair description explicitly mentions weddings.
- **Impact.** Buyers using Tanzanian vocabulary can miss relevant stock.
- **Recommendation.** Add a small reviewed synonym list by category and intended use, including `viti vya harusi`, `viti vya sherehe`, `viti vya ukumbini`, wedding chairs and banquet chairs. Rank exact product matches first. Keep the typed phrase editable. Offer category, clear-price and sourcing actions on zero results.
- **Accept when** English and Kiswahili fixtures resolve to suitable products, unavailable terms still return an honest empty state, suggestions and results agree, and colour and price filters remain effective.

**Answer (27 December 2026, update 35): done.** Reviewed English and Kiswahili word lists (`SearchWords`): things (viti, meza, taa, mapambo), looks (dhahabu, nyeupe) and uses (harusi, sherehe, ukumbini). Every word must fit, so `meza` and `viti vya simu` honestly find nothing while there are none. A use next to another word only puts the best matches first. Suggestions, results, web and app use the same search; colour and price still filter. No results offers "Clear filters" and the sourcing request. Test: `CatalogueFilterTest`.

### FB-012 — Sign-in loses shopping context on alternate paths

**Account access · P1 · NEW** — Login, registration and checkout return.

- **Evidence.** Guest `/checkout` redirected to the generic sign-in screen. Phone access appears only behind “Continue with email”. The main Login/Register links preserve location state. `AuthFormAlert.jsx` switches forms without it and `userStore.js` defaults to orders or home. The observed registration form is a single step. Figma 12b/12c and 20–24 show staged registration, shopping intent, cart combination and price review.
- **Impact.** New buyers can lose their place or miss a changed quantity or price.
- **Recommendation.** Keep the approved email-first design. Add a visible phone alternative and “Sign in to check out” with cart summary. Carry the intended destination through error links, reset and account creation. Present changes when saved and guest lines combine. Only show connected identity providers.
- **Accept when** login, new account, existing-account hint and recovery return to the intended action, once. Review any quantity/price changes before payment. Back returns to the basket. Do not interpret the current sign-in gate as proof guest checkout is implemented.

**Answer (27 December 2026, update 36): done, merge of prices as before.** Every way to sign-in carries the page the customer came from: product, wishlist, review, checkout, an order; through sign-in, a new account, the "existing account" hint and a password reset (kept two hours on the same device). The way to checkout says "Sign in to check out" with the number of pieces kept, and leads back to the cart or product. Phone has its own button beside email. When the pieces chosen now join an older cart, cart and checkout say so before payment. The app leaves no sign-in page behind the back button. Prices are always read again at checkout. Guest checkout is still not built.

### FB-013 — Admin controls imply capabilities that the shop does not deliver

**Administration · P1 · NEW** — General settings and guest checkout.

- **Evidence.** `settings/GeneralSettingsPage.jsx:71–75,99–103,665–730` exposes guest checkout, maintenance and stock visibility. Project notes flag all three as unfinished. The checkout route is behind `RequireAuth` in `web/src/router/index.jsx`. Only the guest sign-in gate was independently observed. Live settings values were not accessed.
- **Impact.** An operator may plan a launch or outage around an ineffective setting.
- **Recommendation.** Disable or label disconnected controls until implemented. Define effective state across storefronts and API. Confirm guest checkout policy, delivery contact, proof of order ownership and recovery before enabling.
- **Accept when** a staging matrix demonstrates on/off behavior for each switch, restart persistence and consistent admin explanation. Include zero stock, stock below the minimum, active orders and maintenance recovery.

### FB-014 — Failed order refresh can look like a lost order

**Tracking and support · P1 · NEW** — `account/OrderDetailPage.jsx:23–50,142–158`, `AccountOrderDetailScreen.jsx:40–83`, Figma 90d/95/96.

- **Evidence.** Web maps fetch failures to an empty order and “Order not found”. Mobile distinguishes a connection error from 404. The timeline is conditional on activities. Admin posts shipment updates. This is milestone tracking. No carrier GPS was verified.
- **Impact.** Customers may reorder or call support when the system is merely offline.
- **Recommendation.** Distinguish unavailable, no access, missing and signed-out states. Retain a labeled, last-confirmed status on temporary failure. Show the last event time, next expected action and contact reference even before dispatch.
- **Accept when** timeout, no events, signed-out resume, delay, partial shipment, cancellation and delivery each present the correct state. A refresh recovers without a duplicate event. An incomplete shipment cannot mark the order fully delivered.

**Answer (27 December 2026, update 36): done.** Web and app separate: no answer ("Your order is safe. Please don't order again", Try again), not in this account, and signed out (sign in, then back to the same order). An order read before stays on screen with the time it was read, and is checked again when the connection returns. The tracking part always says the next step, also before the first update, with our contact beside it. Partial shipments do not exist in the system, so an order has one shipment status only. Test: `shared/orderHelp.test.mjs`; both screens tried with the connection cut.

### FB-015 — Returns and support terms are hard to establish before purchase

**Trust · P1 · BLOCKED** — Footer, product, checkout and order help. Owner policy needed.

- **Evidence.** The public footer links to privacy, WhatsApp and an international phone number. No dedicated terms, delivery, returns or refund route appeared in the reviewed navigation or router. `shared/orderProblems.js:4` allows reporting for shipped or delivered orders. `OrderProblems.jsx` supports issue submission but does not show the complete 100–109 return journey.
- **Impact.** A bulk buyer cannot assess damage, exchange, non-delivery or return cost before committing.
- **Recommendation.** Publish approved seller identity, service languages and hours with time zone, pre-dispatch escalation, cancellation rules, return eligibility, evidence, who pays freight, partial remedies and refund timing by method. Link them before payment. Reuse order reporting with status, quantity, evidence and case reference. Avoid invented guarantees.
- **Accept when** guests can reach the approved terms within two interactions from product and checkout, and a synthetic case can be followed from issue to decision, partial resolution, failure or confirmed refund. Test a delay before shipping too.

### FB-016 — Last-stock orders need an explicit reservation test

**Inventory · P1 · NEW** — Order creation and paid fulfilment. Risk inferred from the sequence, no oversell observed.

- **Evidence.** `CheckoutController.php:474–489,535–591` checks aggregate units before a pending order. `OrderPaymentFulfillmentService.php:21–42` locks one order for repeat confirmation and reduces product stock at payment. Same-order idempotence alone does not establish that two different orders can both be supplied.
- **Impact.** Two genuine buyers awaiting payment for the final lot may both expect delivery.
- **Recommendation.** Define reservation expiry and atomic stock allocation across payment methods, including manual transfer. Provide a reconciliation state for delayed funds and unavailable stock.
- **Accept when** a staging fixture with one lot and two distinct pending orders proves total allocations never exceed stock. A late settlement goes to review, an expired hold releases once, and inventory, coupon usage and receipts reconcile after cancellation.

**Answer (27 December 2026, update 36): done.** Placing an order keeps its pieces until a date (Admin > General Settings, 3 days by default); shop, cart and checkout count only free pieces, checked again with the products locked. After the date the pieces are free, and the customer must check before the bank details show again. Late money is accepted and never takes pieces of another order: it goes to a list on the dashboard. Cancel and refund before shipping return stock once; coupons count once. An order prepared before its payment was marked now also leaves the stock. Test: `LastStockTest`. The lock itself was not tested with two real simultaneous requests.

### Purchase and fulfilment

**Update 39 · 27 December 2026 EAT**

#### FB-046 — Different rounding rules produce three answers for the same basket

**Currency and rounding · P1 · NEW** — Product unit, line, settlement and mobile payment · FB-004, FB-007

- **Evidence · Offline JS + decimal model.** `shared/productPriceMath.js:26–48` formats with Intl but calculates lines with `toFixed`. At 2,600 TZS/USD, TZS 6,955 shows USD 2.68 yet ten give USD 26.70. `CartPrice.php:34–59` rounds via the display currency. Modeling that rule yields TZS 69,550 on TZS display and 69,680 on USD display. `BuyNowTest.php:120–148` checks the display total within each currency.
- **Impact.** Changing the estimate can change the amount due. Running `mobile/src/utils/formatMoney.js` with the checkout settings on TZS 648,239.10 gave 648,239 while `shared/settlement.js` gave 648,240 for payment.
- **Recommendation.** Have Finance choose one unit, discount and settlement rounding policy. Store a fixed TZS quote with rate time and validity. Use decimal or integer arithmetic for it. Format every estimate from that quote and show any rounding adjustment. Respect the saved price lock.
- **Acceptance.** Run the 26,000-price check in section 12 with zero unexplained differences. Assert the same payable TZS for unchanged contents across USD, TZS, KES, two colours, coupon, app, web, invoice, receipt and full refund.

**Answer (28 December 2026):** solved with update 51. One rule: a piece costs whole shillings, times the quantity, minus a discount in whole shillings. The currency on screen no longer changes what is paid; every other currency is one estimate made from that total. The price lock counts in every currency. Shop, app and server give the same answer on 26,000 random prices (0 differences), and a test places the same basket in TZS, USD and KES. Seen side effect: 2.68 dollars each can read as 26.75 for ten, because only the total is converted. Orders from before this date that hold parts of a shilling keep them.

#### FB-047 — A lost response can create two orders for one decision

**Checkout recovery · P1 · NEW** — Buy now and cart retry · FB-008, FB-014

- **Evidence · Source.** `CheckoutController.php:557–577,610–679` generates a number per submission. Stock is locked but there is no purchase-intent identifier in this flow. `CheckoutPage.jsx:295–340` and `CheckoutScreen.jsx:318–354` recover an order returned with an error. Losing the entire response after commit leaves no such ID.
- **Impact.** A buyer on a weak connection may receive multiple invoices and reserve more units than intended. No duplicate transaction was submitted.
- **Recommendation.** Create a unique checkout attempt before first submission. Reuse it across timeouts, resumes and double taps. Bind it to the customer and reviewed basket, enforce uniqueness in storage and return the existing order on retry.
- **Acceptance.** In staging, drop the response after commit for each path. Retry twice, including concurrently with stock for three orders. Assert one order, payment, reservation and invoice per attempt. A deliberate repeat purchase gets a fresh attempt.

**Answer (28 December 2026):** solved with update 51. The shop and the app make a key per decision and keep it when the page or app closes. The same key with the same basket finds the first order, also for buy now, a double tap and an empty cart after the first try; the database refuses a second one. The invoice goes out once. The customer reads that the order may have arrived and can press again safely. Tried in a browser: answer thrown away after the save, page reloaded, pressed again, one order. A new purchase after a finished one gets a new key.

#### FB-048 — The confirmed basket can differ from the reviewed basket

**Basket integrity · P1 · NEW** — Cart reload, checkout and later edits · FB-008, FB-012

- **Evidence · Source.** `CheckoutController.php:110–129,227–244,563–576` filters inactive items, can persist a higher minimum on read and recalculates at submit. There is no comparison with the reviewed item set or prices. `OrderedCartLines.php:14–29` remembers only row IDs and removes entire lines. `OrderPaymentStarter.php:47–54` clears manual-transfer lines on creation.
- **Impact.** If one of two products becomes unavailable the other can still be ordered. A price or quantity change may pass unnoticed and a later addition to the same row may be lost.
- **Recommendation.** Use a reviewed basket version containing IDs, variants, quantities, quotes and discounts. If it changes, show the differences and ask again. Remove only the purchased quantity at the captured version and preserve later edits.
- **Acceptance.** Review A and B, withdraw B or raise A’s minimum, then submit. No partial order is placed until accepted. Adding two more units to the reviewed ten during checkout leaves two in the cart. Buy now never consumes the saved cart.

**Answer (28 December 2026):** solved with update 51. The order carries what was on screen (products, colours, pieces, prices, total). When anything differs, nothing is saved, the customer reads what changed and must press again. The cart no longer raises a quantity to the minimum by itself. After an order only the ordered pieces leave the cart line. Apps from before this rule do not say what they showed and work as before.

#### FB-049 — Coupon preview, recorded total and usage can disagree

**Discount integrity · P1 · NEW** — Admin coupons, both checkouts and paid order service

- **Evidence · Source.** `AdminCouponController.php:49–55,93–100` accepts nonnegative values. Web and mobile clamp totals at zero. `CheckoutController.php:579–604,643–647` subtracts a fixed credit without that floor and retains the coupon object if eligibility fails after lookup. `OrderPaymentFulfillmentService.php:38–40` increments usage by attached ID on first payment.
- **Impact.** An expired offer can consume a redemption with zero benefit. An excessive discount can produce an invalid order total or a storage error. Two pending buyers may rely on the last use.
- **Recommendation.** Use one server quote for preview and commit. Cap eligible discounts, explicitly handle free orders, reject invalid percentages, require renewed consent on expiry and reserve limited uses atomically with release on expiry.
- **Acceptance.** Test a TZS 12,000 credit against TZS 10,000, a 101% entry, expiry between review and submit, and two eligible buyers for the last use. No negative amounts, hidden repricing or usage without a benefit.

**Answer (28 December 2026):** solved with update 51. Preview and order use one calculation (`CouponDiscount`). A discount is never more than the products, percentages over 100 and zero values are refused in the admin and in imports. A coupon that ended between looking and ordering stops the order with the reason. A limited use is kept for an unpaid order until its hold ends. An order that costs nothing after the coupon is paid at once, and the administrators get an email.

#### FB-050 — A paid stock shortage still promises packing

**Customer communication · P1 · NEW** — Late bank transfer, order detail and receipt · FB-016

- **Evidence · Source + offline JS.** `LastStockTest.php:78–100` covers a late payment and the admin shortage flag. `OrderPaymentFulfillmentService.php:24–31,49–51` queues a receipt. `CustomerController.php:150–157` removes the flag. The paid shortage fixture gave “We pack your order, then send you the shipping price” in `shared/orderHelp.js`. The receipt template also promises preparation.
- **Impact.** The customer can wait for a shipment that operations cannot prepare. `OrderProblemController.php:20–22` reserves the goods-issue form for shipped or delivered items.
- **Recommendation.** Accept late funds as agreed, acknowledge the money and publish a customer-safe availability state with a responsible contact and next update. Pause packing and freight promises. Offer owner-approved restock or refund choices through a pre-dispatch case.
- **Acceptance.** Pay after an expired hold when another order has the last units. The buyer sees payment received and availability under review on both clients and email. No second payment prompt, dispatch or other buyer’s data. Restock or reconciliation closes the case once.

**Answer (28 December 2026):** solved with update 52. When the money comes after the pieces were sold, the customer reads in shop, app, email and notification that the payment arrived, that the pieces are sold out, that we write to them, that they can have the money back, and not to pay again. No packing, no shipping price, no second payment. Staff cannot send a shipping price before the pieces are there. When they are, the customer is told once. How our stock is kept is not shown.

#### FB-051 — Shipping receipts need to identify the accepted quote

**Freight reconciliation · P1 · NEW** — Offer, replacement, bank matching and cancellation · FB-006

- **Evidence · Source.** `ShippingQuotes.php:40–68,97–107,143–147` reuses the order’s shipping reference across offers. The paid transition accepts a stored offered or accepted state, while `ShippingQuote.php:24–28` calculates offer expiry separately. `ShippingPrice.jsx:40–42,59–86` asks staff to check the bank, then submits only the quote ID. The waiting list tests acceptance alone.
- **Impact.** An old amount arriving after a replacement, cancellation or refund is hard to match. The normal interface restricts repeat offers, but a withdrawal and reissue can still reuse the reference.
- **Recommendation.** Version references, retain the accepted quote and capture the matched amount, currency, time, reviewer and private bank evidence. Close outstanding requests with the parent order. Route late or mismatched funds to review without releasing goods.
- **Acceptance.** Quote 50,000 then replace with 60,000 TZS. Simulate late settlement of the first, an expired unanswered offer, an accepted cancelled order and a repeat bank record. Only the active confirmed match clears freight once.

**Answer (28 December 2026):** solved with update 52. Every shipping price has its own reference (-S, -S2, -S3). Only a price the customer accepted can be marked as paid, once, and staff writes how much really arrived; too little is refused, too much is pointed out. The amount, the person, the time and the words of the bank are kept for the team only. Cancelling or refunding an order closes its open shipping prices. All earlier prices with their references stand in the order, so late money can be recognised.

#### FB-052 — A paid freight amount can disappear from the total and refund decision

**Shipping and refunds · P1 · NEW** — Order detail, shipping panel and finance review · FB-002, FB-006

- **Evidence · Source + offline JS.** `admin/src/pages/orders/OrderDetailPage.jsx:391–400,447–448` lists shipping paid apart, then uses goods total for “The customer owes or paid” and the refund amount. `RefundRecorder.php:33–45` updates the order and payments separately from freight. `shared/shipping.js` plus `web/src/components/shop/ShippingQuote.jsx:38` still say “We ship your order now” with a delivered, freight-paid fixture.
- **Impact.** A goods refund can look like full settlement. Completed deliveries can still look pending.
- **Recommendation.** Show goods, freight, total received, outstanding and returned amounts separately. Require an explicit approved freight decision including any non-refundable amount. Render past freight as history after dispatch.
- **Acceptance.** With TZS 600,000 goods and 50,000 freight, show 650,000 received. A goods-only refund leaves a visible 50,000 disposition. A combined reversal reconciles both. Delivered orders show no future shipping instruction. Own-agent orders never show a freight debt to Alladin.

**Answer (28 December 2026):** solved with update 52. The order in the admin shows the order, shipping, received in total, given back and still with us, in exact shillings. A refund cannot be written down before a person says whether the shipping money went back too, or why it is kept. The customer sees what was paid with shipping, and later "given back" or "paid, not given back". Own-agent orders show no shipping money.

#### FB-053 — Two different chairs can collide in the problem form

**Returns · P1 · NEW** — Customer returns and admin resolution · FB-010, FB-015, Figma A11

- **Evidence · Live names + source.** Two Open Oval Ring Chair cards have different paths and prices. `web/src/components/shop/OrderProblems.jsx:55–58` labels choices by name. `OrderProblemController.php:24–55` validates an item ID but deduplicates pending reports by a shortened name, then embeds quantity inside text. Checkout stores an empty SKU at line 659.
- **Impact.** For two distinct order lines with identical saved names, the second legitimate report can be treated as a duplicate. Long names sharing the same prefix have the same risk.
- **Recommendation.** Keep an immutable order-line ID, SKU or design reference, colour, affected quantity and resolution per claim. Show thumbnail, option and unit price in the selector. Preserve historical labels for legacy records.
- **Acceptance.** Use two same-name items with different IDs, plus long labels and mixed colours. A report on each distinct line succeeds, a repeated tap on one creates one case, and resolved plus pending quantities never exceed what was received.

**Answer (28 December 2026): done, live with update 53 on the website and in the admin; the app gets it by its own update.** Every report now belongs to one order line (`order_returns.order_item_id`, `quantity`). A second report on the same line waits until the first is answered; open and solved pieces together never exceed what was ordered; refused reports do not count. Lines with the same name also show quantity and unit price, the chosen line shows its photo, and staff see pieces, unit price and photo. Older reports keep their words and get a line only where there was just one possible.

#### FB-068 — A failed cart refresh can be mistaken for an empty or current basket

**Cart recovery · P1 · NEW** — Web cart, mobile cart and checkout · FB-012, FB-014, FB-048

- **Evidence · Extracted JS + source.** On simulated offline reads, web `cartStore.js:102–122` returned false and kept zero or one prior line. `CartPage.jsx:32–47,85–100` ignores the result and renders the empty state for zero rows. The mobile store at lines 97–118,149 sets `failed` but resolves. Its empty cart shows a retry, yet `CheckoutScreen.jsx:310–313` awaits the same refresh and proceeds without checking success.
- **Impact.** A buyer can believe the basket disappeared or submit a basket they have not been able to confirm.
- **Recommendation.** Give both clients explicit loading, empty, loaded and stale states. Preserve and label old contents with last sync time. Block submission until the server confirms the reviewed version and expose Retry without losing delivery information.
- **Acceptance.** Simulate a failed first load and failed refresh with one line. Neither shows an authoritative empty state or submits. A recovery with changed amounts requires review. A successful empty response alone shows Continue shopping.

**Answer (28 December 2026): done, live with update 54 on the website; the app gets it by its own update.** A failed first load says "We could not load your cart" with a button to try again, never "empty". A failed refresh keeps the products, says that prices and stock may have changed, and offers a retry. Checkout does not open from a cart that could not be checked. The last sync time is not shown.

#### FB-073 — The installed app can run ahead of the deployed production API

**Release compatibility / functionality · P1 · OPEN; independently confirmed on deployed server** — API at `api.daraja.co.tz`, mobile preview, web, receipt, request and notification features.

- **Evidence.** Read-only hosting inspection on 28 December found `getConversations` in the live route file under `auth:sanctum`, while `getNotices`, `getNoticeSettings`, `addQuoteRequest` and `sendPaymentProof` were all absent by exact route-name lookup. At [dcf816d](https://github.com/zayqu/Alladin/tree/dcf816dc9cc5ed8177537a6eb6f7b2684def6430/api/routes/api.php), the `maziku` source includes all four. The live conversation controller's unread response only includes unread messages, while the newer branch also includes notice count and supports request conversation topics. This is confirmed deployment skew. The phone's precise installed revision/runtime and actual missing-endpoint responses have not been measured, and this mismatch alone does not explain the four 403 responses from a route that exists.
- **Impact.** A preview or updated app can call routes unavailable on the deployed backend, leaving users with feature errors (including receipt upload or requests after an order), while CI continues to pass against newer source. This inhibits safe payment and first-customer readiness.
- **Recommendation.** Before any feature is promoted, inventory the installed app's version, runtime, update channel and actual API endpoint, then compare deployed API/web/admin versions and required migrations against the approved branch artifact. Publish non-sensitive release identifiers and a capability manifest; use backward-compatible API versioning and gate new features until compatible server deployment and schema are ready. Stage and verify the release with synthetic data, explicit rollback, tested migration compatibility and payment safeguards. Do not deploy from this audit. If the currently deployed app calls unavailable routes, release an approved compatible client/server sequence or temporarily gate unavailable features truthfully in the appropriate runtime. Never solve the problem by bypassing authentication or weakening security controls.
- **Acceptance.** Before V2 release or approved preview promotion, inventory and test all endpoints used by the installed app with synthetic customer data; missing routes and incompatible versions produce explicit actionable messages; receipt workflow remains pending until finance verification; version/capability checks allow an older supported app and prevent unsupported capabilities. The deployed versions and checksums/identifiers, migration status, feature route presence, staging tests and rollback plan appear in one release record. No mobile build, deployment or production changes were performed by the auditor.

**Answer (31 December 2026):** done in the code. A test reads every address that shop, admin and app ask for and fails when the server does not know it, so a release cannot go live with a missing one. The app says so when a part is not on the server. The server is updated before the app. The old store app of July stays as it is until version 1.1.0 is in the stores.

## 4. UI/UX and Figma

**Reference and deviations.** Reviewed the Alladin 2.0 design file in Figma, with the Adaptive Design handoff as secondary context. The connector returned page inventories and detailed Discover and Returns layers before its Starter limit. The editor showed the Discover canvas and the named Purchase, Account, Tracking and Administration layers. The comparison covered selected flows. Full prototype playback remains unverified. Find the following by page and frame name in the owner’s workspace. Private design links stay outside this public repository.

| Alladin 2.0 reference | Implementation comparison | Decision |
| --- | --- | --- |
| Discover `38:14029`, Home `38:14070`, `38:14110`, `38:14141`, dark `38:14321` | 390 / 768 / 1440 reference widths use 2 / 3 / 4 columns, 16 / 24 / 120 px outer margins and 44 px compact search. Web uses DM Sans, contained images and a comparable column hierarchy. The 390 px capture included a scrollbar. | Preserve brand and responsive grid. Keep the newer owner-approved top banner. Avoid copying native safe-area padding into browser chrome. |
| Discover 07–09, Image search `38:16457` | Sort, colour, price and an empty state exist. Web uses an inline phone filter area and spinner. The public text box did not show a camera. | Test recoverable filtering first. Retain the separate device-side image search milestone. Never show a nonworking camera or imply WhatsApp is automatic visual matching. |
| Purchase `30:17`, Account `38:18309` | Figma 05b–05e separates pending, failed, unknown and retry-prohibited. Frames 20–24 preserve intent. Generic login and binary confirmation fall short. | FB-003, 005, 008, 012. Do not copy an example payment method or price as policy. |
| Orders `38:6816`, Returns `38:12528` | Timeline and item reporting exist. 95 covers failed refresh. 100–109 include ineligible, evidence, partial decision and pending/unknown/completed/failed refund. | FB-002, 014, 015. Prioritize truthful outcomes above additional visual polish. |
| Administration `38:31219` | A10 dispatch blocked, A11 return decision, A13 FX, A15 permissions and A16 history provide the admin review checklist. Actual control evidence is more important than a matching badge. | Compare to the active admin milestone using synthetic data. No production admin records opened. |

**Separate proposal.** “Alladin 2.0 · Proposed checkout and payment states · Audit”, frame `1:2`. Three 390 px layouts and a 1,218 px admin view show the delivery choice, unresolved payment, pending refund and finance review. Illustrative data only. These static designs do not trigger transactions. Approved files remain unchanged.

### FB-017 — Home hides the selling proposition and tablet navigation

**Responsive design · P1 · NEW** — Home and `ShopLayout.jsx:91–126`, `ShopMobileNav.jsx:30`, `BannerCarousel.jsx:63–79`.

- **Evidence.** At 1,366 px the first viewport mostly showed a grey texture and a generic international shopping message. At 390 px the supporting copy ended in an ellipsis over a light area. At 768 px the desktop Shop/Categories/Orders group and the compact tab bar were both absent. Main navigation starts at `lg`, compact navigation stops at `md`.
- **Impact.** Buyers must scroll to recognize event furniture or find categories on tablet. The banner does not explain the ten-piece minimum or later freight.
- **Recommendation.** Keep the banner first. Use an approved product photo and an opaque text area. Try “Event chairs for weddings and venues”, “Mix colours on selected designs. Shipping is quoted separately.” and “Compare chairs”. Route to Chairs. Keep a menu or compact tabs through 1,023 px. Show useful category links only for published groups.
- **Accept when** 320/390/768/1,024/1,440 px in light and dark show a readable proposition, reachable category and orders actions, and no clipped copy or body overflow. At 390×844 expose the first product name and price without covering actions. Support reduced motion and a keyboard pause control when multiple slides rotate.

**Answer (27 December 2026, update 34): done.** The tab bar now stays until 1,023 px, where the header menu takes over, so every width has one of the two; tablets also keep the buy buttons in reach. The home banner has its words on a solid area with the product photo beside it, on web and app, and the admin preview shows the same. Its text now names event chairs, the ten pieces, mixing colours and separate shipping, and opens Chairs. Several banners can be paused, and stand still for people who turned motion off. Looked at in 320, 390, 768, 1,023, 1,024 and 1,440 px, light and dark: no clipped words, no sideways scrolling; at 390×844 the first name and price are visible.

### FB-018 — Registration, recovery and gallery controls lack usable names

**Accessibility · P1 · NEW** — `auth/RegisterPage.jsx:129–196`, `PhoneNumberField.jsx:26–35`, `ForgotPasswordPage.jsx`, `ProductImageGallery.jsx:77–126`.

- **Evidence.** Browser accessibility output exposed five unnamed registration text fields and an unnamed recovery field. Visible labels are detached from inputs. Gallery thumbnails are buttons with empty-alt images and no button label. Previous/Next opacity depends on hover. Login’s labeled email provides a working pattern.
- **Impact.** Screen reader and keyboard users may not know which password or photo is active.
- **Recommendation.** Associate labels with unique IDs, use appropriate autocomplete values, connect inline errors, focus the first problem and announce photo position, colour and selected state. Reveal arrows on keyboard focus. Keep decorative alt empty where the surrounding link already names the product.
- **Accept when** each text control and thumbnail has a distinct accessible name, labels focus their inputs, errors are read once, and a keyboard-only and TalkBack or VoiceOver pass covers entry, recovery, selection and correction.

**Answer (27 December 2026, update 37): done.** Labels belong to their fields on every form, with autocomplete values; the first wrong field gets the focus and its message. Photos and thumbnails have names ("Photo 2 of 3, Gold") and the change is announced; arrows show on focus. Star rating, cart numbers and windows over the page are named too. axe-core (WCAG 2.2 A and AA) finds nothing on 18 pages in light and dark, phone and laptop. A pass with TalkBack or VoiceOver by a person is still open.

### FB-019 — Focus can disappear on light surfaces

**Accessibility · P1 · NEW** — `web/src/index.css:8,173–176`, search, navigation, sticky controls and loading state.

- **Evidence.** The default gold focus outline (#EAAE36) on white measures **1.98:1**. On #0A0A0A it is 10.00:1. `NavCategoriesMenu.jsx` uses hover for its panel, `ShopSearchWithSuggestions.jsx` handles outside mouse clicks and `PageSpinner.jsx` has no status text. The category link itself works.
- **Impact.** Keyboard users can lose location or miss feedback on slow networks.
- **Recommendation.** Preserve brand gold on dark. Use a light-mode focus token such as #8B5C06 on white (5.78:1). Give menus keyboard open/close and focus-return behavior. Support Escape and accessible suggestion selection. Announce pending, loaded and failed states without stealing focus.
- **Accept when** measured adjacent focus contrast is at least 3:1, normal text reaches 4.5:1, focus stays visible above sticky bars at 200% zoom, and Tab, Shift+Tab, Enter and Escape work without a mouse. Check 320 CSS px reflow and 24 px minimum targets or valid exceptions. See [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [form labels](https://www.w3.org/WAI/tutorials/forms/labels/).

**Answer (27 December 2026, update 37): done.** Focus is a deep gold on light (over 5:1) and the brand gold on dark. "Skip to the page", a categories list that opens with a button and closes with Escape, search suggestions with arrow keys, Enter and Escape, windows that keep the focus. Loading, results and errors are announced. Tested without a mouse, and at 320 px: no sideways scrolling, focus never behind the header or the bars.

### FB-020 — Purchase action emphasis differs by client

**Product design · P2 · NEW** — Web `ProductDetailPage.jsx:249–253` vs `ProductDetailScreen.jsx:652–665`.

- **Evidence.** Web uses primary “Add to cart” and soft “Buy now”. Native source gives the primary treatment to “Buy now”. The notes request gold for Buy now in dark mode. Nine pieces on web showed “Add 1 more” while Buy now remained available.
- **Impact.** Shoppers cannot predict whether the next tap buys immediately, reviews a basket or requests more units.
- **Recommendation.** Resolve FB-008 first. Use a gold direct action only when its scope is explicit and minimum satisfied. Keep cart secondary. Below the minimum show the remaining count and retain the ability to save a partial basket if intended.
- **Accept when** identical 0, 9, 10 and mixed-colour states explain the next step across platforms and themes, with no silent no-op, overlap or loss of entered quantities.

**Answer (27 December 2026, update 37): done.** Web and app: "Add to cart" soft, "Buy now" gold, same order, same words. Below the minimum the bar says what is missing: 0 pieces "Choose at least 10 pieces, any colour", 9 pieces "Add 1 more to order, any colour", 10 nothing. The rest can still be saved in the cart. Test: `shared/quantityHelp.test.mjs`.

### Selection and accessibility

**Update 39 · 27 December 2026 EAT**

**Answer (28 December 2026): solved with update 44, live at 11:05 EAT (a9ed183).** The four routes belonged to work that waited because the server could not be reached. Code, pages and three database changes went live together; getNotices answers 401 without a sign-in, as it should. From now on the server part goes first, and the app gets a feature only after its route is live.

#### FB-054 — Typing `10.5` displays 105 pieces

**Quantity entry · P1 · NEW** — [Oval Medallion Chair](https://alladinevents.com/products/oval-medallion-chair), quantity stepper and cart

- **Evidence · Live guest.** Entered `10.5` in Quantity, Gold and pressed Tab. The field became `105`, showing 105 pieces and TZS 6,806,520. No cart action. `web/src/components/shop/QuantityStepper.jsx:18–25` strips non-digits and truncates. The mobile product stepper at `ProductDetailScreen.jsx:55–66` also strips non-digits. Native behavior was not run.
- **Impact.** A routine entry or paste error can multiply the proposed quantity. The adjacent web buttons are named only More and Fewer when read outside their groups.
- **Recommendation.** Validate the whole input, retain the last valid quantity and request whole pieces when invalid. Announce limits and totals. Include the design or colour in each stepper action’s accessible name. Keep brand, spacing and touch targets.
- **Acceptance.** Test typing, paste, Enter, Tab and tapping Buy now directly. Reject `10.5`, `10,5`, `-10`, letters and overflow without silently changing the count. Accept 6 gold plus 4 silver and announce 10 and the exact total.

**Answer (28 December 2026): done, live with update 53 on the website and in the admin; the app gets it by its own update.** `10.5`, `10,5`, `-10` and words change nothing: the last good number stays and the field says so. `1,200` is read as 1200. Too few or too many is said too. The first press on Buy now or Add to cart after a wrong number only points at it. The colour is in the name of each plus and minus. Rules in `shared/quantity.js`.

#### FB-055 — A different chair inherits the last quantity

**Product navigation · P1 · NEW** — Related products, Buy now and Add to cart · FB-008, FB-020

- **Evidence · Live guest.** At [Open Oval Ring Chair](https://alladinevents.com/products/open-oval-ring-chair-2) entered 17, blurred and followed the related [Round Medallion Chair](https://alladinevents.com/products/round-medallion-chair). It showed 17 and TZS 1,102,008. Reload gave 10 and TZS 648,240. `ProductDetailPage.jsx:67–82,97–113,159–180` scopes colour picks to product but leaves single quantity in local state. Mobile resets it on route change at lines 243–250.
- **Impact.** An unnoticed carryover changes the next chair’s proposed spend by TZS 453,768. Neither purchase button was pressed.
- **Recommendation.** Reset product-specific controls on identity change or keep deliberate drafts keyed by product and option. Wait for the new product and its stock before enabling either action.
- **Acceptance.** Repeat A → B, back/forward and a direct reload with single and mixed options. B opens at its own minimum or explicit B draft. With A above B’s stock, B remains usable and no action silently does nothing.

**Answer (28 December 2026): done, live with update 53.** Each product page starts fresh: number, colours, photo and messages belong to that product only. Tried from one chair to a related one.

#### FB-056 — Some checkout cues lose contrast after theme application

**Accessibility · P1 · NEW** — Dark inputs, mixed-colour validation and mobile shipping selection · FB-018, FB-019

- **Evidence · Offline JS + source.** The default `buildCssVarMap` in `shared/design-tokens/theme.js:195–237` supplies dark muted #8E8E93 instead of the stylesheet’s #9D9DA3. Against `web/src/index.css:58,808–829` field #2C2C2E the former is 4.27:1. The dark colour error at `ColorQuantities.jsx:25` is 3.41:1 on #1C1C1E. Mobile `CheckoutScreen.jsx:54–76` selected gold on white is 1.98:1. Light input outline #D1D1D6 on white is 1.52:1.
- **Impact.** Low-vision buyers may miss an error or which delivery option is selected. The calculations use default tokens. Rendered device contrast still needs verification.
- **Recommendation.** Use a single source of truth. Try #B8B8B8 for dark hints, #E58E87 for dark errors, #828282 for required light outlines and #86868B for dark outlines. Keep gold fills with black text (10.00:1). Add a distinct checked mark or selected label.
- **Acceptance.** Measure final rendered colours after settings load at 390, 768 and 1440 px and on a native device. Require at least 4.5:1 for normal [text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and 3:1 for [necessary controls and state cues](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Confirm keyboard focus and spoken selection in both themes.

**Answer (28 December 2026): done, live with update 53 on the website and in the admin; the app gets it by its own update.** One set of colours for all: dark hints #9D9DA3 (5.2:1 on fields), dark outlines #86868B, light outlines #8A8A8A, dark errors #E58E87. A chosen option in the app has a deep gold outline and a filled mark (5.6:1 on white). Calculated and looked at in light and dark in a browser; not yet measured on a real phone.

**Answer for FB-070 (28 December 2026): not solved, waiting for Asura.** The owner reports that the shop works in his phone's browser while the app fails. Both use the same API. From outside the shop answered with a "Bot Verification" page. A robot check would explain the difference, because an app cannot answer it. Asura has been asked for the rule and an exception for the API. Not proven until they answer.

#### FB-071 — Mobile connectivity notices confuse API errors with lost internet

**Mobile UX / reliability · P1 · NEW; source and offline reproduction verified** — `mobile/src/screens/MessagesScreen.jsx:23–47`, `mobile/src/components/shop/ConnectionNotice.jsx:16–40`, `mobile/src/utils/internetWorks.js:1–13`, `mobile/src/screens/HomeScreen.jsx:104–126`, `shared/messages.js:30`, `mobile/src/api/http.js`.

- **Evidence.** Both screenshots use the existing shared notices. Messages catches every failure with no reason and renders a connection notice whose default reason is "offline". A 500 or 404 response from a reachable API is therefore indistinguishable from a transport failure by that screen. The shared probe checks three external URLs with HEAD and returns false if all fail or take longer than five seconds. Failure of those probes cannot establish loss of all internet connectivity. The notice also accepts any HTTP response as proof of connection without assessing captive portal or expected response. It runs on busy state changes only; Messages does not supply busy state or error reason while refreshing. Compact text always describes the last visit, which may be inappropriate for other resources. Offline synthetic fixtures using the pinned source and mocked fetch reproduced false for blocked/slow probes, true for a responding HTTP 503, and the exact "No internet"/Wi-Fi advice branch for a Messages server error passed with default reason and failed probes. Sending reason "server" produced server-unreachable text instead. The installed phone version is not identified.
- **Impact.** Repeated network switching cannot fix an API-side problem. Wrong instructions shift troubleshooting burden to customers, hide actionable HTTP error distinctions, and undermine trust in the app-only support channel.
- **Recommendation.** Introduce a shared typed error classification for transport loss, timeout, 401/session expiry, permission denied, missing endpoint or incompatible version, 429 with retry time, 5xx, malformed payload and unknown. Use native connectivity state if available in the installed runtime, treating unknown internet reachability as unknown. Without affirmative offline evidence, default to "We couldn’t connect to Alladin. Please try again in a moment." For an actual server response, state that Alladin cannot load the requested content, and handle sign-in only for a definitively rejected session. Make third-party probes optional, bounded, abortable and never the deciding offline evidence. Refresh should show in-flight status, prevent duplicates, re-evaluate reason and safely clear a prior error after successful data. Show last successful refresh time for cached products and use service-specific wording for Messages. Log anonymized endpoint, status, duration, request ID and app/runtime version to authorized diagnostics, without credentials, conversations, personal data or receipt URLs. No new app build authorized during audit.
- **Acceptance.** Automated fixtures cover device offline, connected device with all external probes unavailable, slow network, DNS/TLS/timeout, 401, 403, 404, 429, 500, malformed response, empty successful list and recovery. Shop and Messages show actionable, distinct notices. A reachable API response never triggers "Turn on Wi-Fi", and a blocked or slow probe never alone triggers "No internet connection". One retry in flight, stale prices visibly marked and never accepted as settlement, no stale notices after recovery. Verify in approved preview on physical Android, and in iOS staging when available.

**Answer (28 December 2026): partly done, live on the website with update 44; the app gets it by its own update.** The app no longer says that there is no internet and no longer tells anybody to turn on Wi-Fi. When other places answer it says the problem is on our side, otherwise "We couldn't connect". A web page instead of data now counts as an error. Still open: separate words for each kind of error, and one retry at a time. **31 December 2026:** both done in the app. Own words for too many tries, a part the server does not have, a server error and no answer. The button cannot be pressed again while a try is running. Still to do: a try on a real phone.

#### FB-072 — Worldwide customers need full multilingual localization

**Internationalization / growth · P1 · NEW; owner requirement** — web storefront, Android/iOS, API, transactional email, catalogue, search, checkout, help, legal content and admin translation management.

- **Evidence.** The owner requires worldwide language support. `PROJECT_NOTES.md:14,29,79` already describes a worldwide general shop and common search words in 13 languages. `api/app/Support/search-words.php` documents en, sw, fr, es, pt, it, de, tr, ru, ar, hi, zh and id, with selected product-word mappings. `api/tests/Feature/SearchLanguagesTest.php` checks gold chairs and a few other terms across these languages. That is a multilingual search dictionary, not complete app translation. `shared/storefrontLabels.js` and `shared/messages.js` store English copy directly, including the screenshot connection errors. Checked web/mobile/admin package manifests lack a dedicated localization dependency; the pinned tree has no comprehensive translation bundle. `api/config/app.php:85–87` defaults application locale and fallback to English. Currency selection is present and independent of language.
- **Impact.** Worldwide buyers may search in their own language but still encounter English pricing, checkout, payment instructions, errors and support. Confusing or mistranslated payment, logistics and return terms can cause costly errors. Limited scripts or query segmentation exclude customers.
- **Recommendation.** Build localization as a first-class product capability with no hard-coded limit of 13 languages. Use a searchable language registry based on BCP 47 tags and Unicode/CLDR locale data, display native language names, allow device/browser preference plus manual overrides and persist the choice for guests and accounts across devices. Allow new locale bundles through a data-driven workflow without rewriting screens. Keep currency, country, shipping destination and language independent. Use message IDs and plural/select formatting, interpolation and reviewed translations, not concatenated sentences, and deliver translations for all customer UI and accessibility labels, connectivity, errors, form validation, catalogue/category/attributes, payment/checkout, receipt and email, help, returns and legal policy. API should return stable error codes and honor explicit supported locale or Accept-Language safely. Key caches by locale plus currency and relevant filters; never vary price or stock by language. Use Unicode normalization, script-aware tokenization, diacritic handling and localized product attributes for worldwide search; retain exact SKU/model lookup. Expand beyond the current fixed dictionary, with measured relevance and safe fallback. Support RTL and mirrored navigation for Arabic, Hebrew, Persian and Urdu; test text expansion, Chinese simplified/traditional, Japanese/Korean, Indic, Thai and African language fonts, plurals and accessibility. Format money, numbers, addresses, dates and units by locale without changing actual settlement currency or quantity; preserve original supplier specifications. Localized web URLs, valid html lang/dir and reciprocal hreflang/x-default should be emitted only for real translated pages, preserving canonicals and crawl quality. Follow [W3C language tagging](https://www.w3.org/International/questions/qa-choosing-language-tags) and [Unicode CLDR](https://cldr.unicode.org/).
- **Coverage policy.** Aim to include every language that can be supported to a usable standard, progressively and without country restrictions. Start with the existing 13 search languages as initial translation candidates, plus major missing languages and scripts (e.g., Japanese, Korean, Bengali, Urdu, Hebrew, Persian, Vietnamese, Thai, Ukrainian, Polish, Amharic, Hausa, Yoruba, Somali, Zulu and other languages requested by users), and Chinese script variants. This is a proposed rollout sequence, not a ceiling. A literal promise of fluent, verified translation in every world language cannot be justified. Offer a language request option and clearly mark available, beta and untranslated locales; use a predictable language/script fallback and never present untranslated English as a complete translation. Use only approved translation resources; do not send customer conversations or private data to external translation providers without consent and authorization. No translation service expenses without owner approval. Human review of payment, legal, safety and shipping copy is required before claiming a locale is fully supported. Preserve brand terminology and customer-authored messages.
- **Acceptance.** Each enabled locale has machine-checked translation-key coverage, valid plural/interpolation formats, readable text and scripts, locale selection and fallback on web and mobile, persistent preference, navigation/screen-reader names, localized search/category/product details, cart and checkout/error/receipt and policy journey. Test long labels, RTL, Chinese without whitespace, alternate numeral systems, accents, no-result and typo search, missing translations, currency change and locale change independently. An unsupported locale falls back explicitly, no mixed-language checkout for fully supported locales, no unverified policy translation, and total, currency and quantity are identical across languages. CI rejects missing required customer-facing keys for any locale advertised as complete and tracks coverage for beta locales. Track per-locale conversion and search relevance without collecting unnecessary personal data. Verify design changes separately; no production changes or app build by reviewer.

**Answer (31 December 2026): partly done, update 57.** Shop and app speak English, Kiswahili, French, Portuguese and Spanish. The language follows the choice of the customer, then the device, then the country; a globe in the header and the account page change it. A check on GitHub fails when a sentence has no translation or loses a changing part. Emails, phone notifications and country names follow with update 58. Open: reading by native speakers (payment, terms, returns), product texts, right-to-left languages, search pages per language.

## 5. SEO

### FB-021 — Crawl instructions and sitemap open the shop

**Technical SEO · P1 · NEW** — [robots.txt](https://alladinevents.com/robots.txt), [sitemap.xml](https://alladinevents.com/sitemap.xml), public web hosting.

- **Evidence.** Ordinary browser navigation to the first path rendered the storefront header and “Alladin Store”. The second ended at the home URL with the same UI. The repository contains `api/public/robots.txt` but no equivalent web root file or sitemap. The SPA has a wildcard redirect. Raw HTTP response codes, content types and hosting rules were not verified.
- **Impact.** Crawlers may receive HTML instead of discovery files. The API file does not establish storefront coverage.
- **Recommendation.** Serve both files on the canonical storefront host before the SPA fallback. List the absolute sitemap URL in robots. Generate the sitemap from published categories, products and useful content only, with accurate modification dates. Keep private routes protected independently.
- **Accept when** each file independently returns 200, expected plain text or valid XML, without a homepage redirect. Every listed URL resolves to an indexable canonical page. No drafts, account paths, filters or empty brands. Verify removal and republication, then submit in the verified property. [Robots guidance](https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt) · [Sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

**Answer (27 December 2026, update 37): done.** `robots.txt` is a real text file and names the sitemap. `sitemap.xml` is made from published products, their categories and brands, with their last change; drafts, empty groups, filters and account pages are not in it. The test opens every address in it. Sending it in with Search Console needs the owner.

### FB-022 — Search engines receive generic page identity

**On-page SEO · P1 · NEW** — Home, categories, product, cart and account routes.

- **Evidence.** The browser title remained “Alladin Store” on home, Chairs, search, three products, cart, privacy, registration and login. `web/index.html` contains a static title and an empty application root. No per-page description, canonical or Product JSON-LD was found in the reviewed route components. A text fetch exposed only the home URL. This does not prove Google cannot render the shop.
- **Impact.** Pages are hard to distinguish in search and shared links. Product offers may be ineligible for richer results.
- **Recommendation.** Generate initial HTML for public inventory at build time or on a cacheable server route. Include a descriptive title, description, self-canonical, language, H1, text, image, price, minimum and real product links. Keep it synchronized on price, stock or content changes. On single-product pages, emit valid Product and Offer data, including identifiers where genuine, image, canonical URL, priceCurrency, price and availability. Use BreadcrumbList for hierarchy. Do not invent ratings or include draft items.
- **Accept when** initial HTML and rendered output agree for home, category and three products. Each has a unique title, description and canonical. Product price, minimum and currency match the actual purchasable offer. Do not suggest single-unit purchase if ten are required. Keep incompatible offers out of shopping feeds until eligibility is checked. Validate representative public pages with the Rich Results Test and URL Inspection after release. [JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) · [Product guidance](https://developers.google.com/search/docs/appearance/structured-data/product) · [Merchant listings](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing).

**Answer (27 December 2026, update 37): done, with one part open.** The first HTML of home, lists, categories, brands, products and the privacy policy has its own title, description, canonical, heading, text, prices, links and photo, and Product, Offer (with the minimum of ten), BreadcrumbList, Organization and WebSite data. Nothing is invented: no ratings, no drafts. It is at most ten minutes old. Open: check with the Rich Results Test and URL Inspection. Test: `StorefrontPageTest`.

### FB-023 — Duplicate and missing URLs lack a clear policy

**Discovery and links · P2 · NEW** — `web/src/router/index.jsx`, `ProductsPage.jsx:238–242`, `ProductDetailPage.jsx:220–236`.

- **Evidence.** The catch-all navigates home. Missing products show a client message. Numeric and slug routes are supported. Next/Previous are buttons. Two distinct ring-chair URLs share copy. The five-product sample does not exercise page two. Sampled internal links opened, but Brands was empty. No site-wide HTTP link crawl was performed.
- **Impact.** Potential soft 404s, duplicated inventory, unreachable deeper products and low-value filter pages.
- **Recommendation.** Use one stable slug per actual product. Redirect retired duplicates only after FB-010. Give truly missing content a real 404 or 410 with helpful navigation. Use crawlable previous/next links with self-canonicals by page. Keep internal search, thin filters, cart, auth and confirmation pages out of the index. Consolidate equivalent sort and campaign URLs. Keep distinct useful categories indexable.
- **Accept when** a staging link check over 41 synthetic items finds all 41 from category links. Test a removed slug, a renamed product, page 2, a sort URL and a private page. No unintended redirect chains, broken internal destinations, or canonicals resolving to errors. [Pagination](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading) · [Canonicalization](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

**Answer (27 December 2026, update 37): done, except the two ring chairs (FB-010, owner).** Unknown addresses, products and categories answer 404 with a helpful page. Number addresses go to the name address (301). Pages of a list are real links with their own canonical; a page past the end is 404. Search, sorting, filters, cart, sign-in and account are kept out of search results.

### FB-024 — Index coverage and local demand are unmeasured

**Search measurement · P2 · BLOCKED** — Search Console and international targeting.

- **Evidence.** No matching Alladin domain or URL prefix appeared in the available Search Console property selector. A public `site:alladinevents.com` search returned no matches in the research sample. This cannot establish zero indexed URLs, impressions or ranking. No property was added.
- **Impact.** The team cannot separate crawling issues from weak demand or poor click-through.
- **Recommendation.** With owner-provided read access, inspect home, Chairs and three products for live render, last crawl, chosen canonical and exclusions. Export 28 days by page, device, country and query, then compare the next 28 days. Record privacy-safe aggregates only.
- **Accept when** a dated baseline includes submitted/discovered/indexed counts, errors, clicks, impressions and CTR by market, plus a documented unknown when volume is insufficient. Publish localized URLs only for maintained translations with reciprocal language links, correct `lang`, self-canonicals and an appropriate fallback. Currency switching alone does not justify country clones. [URL Inspection](https://support.google.com/webmasters/answer/9012289?hl=en) · [Localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions).

**Answer (27 December 2026): started.** With the owner's permission `https://alladinevents.com/` was added to Search Console for his account and the sitemap sent in; Google read it and found 10 pages. Numbers on searches and clicks need some weeks, so the 28 day comparison comes later.

#### Independent Search Console review — 29 December 2026, 10:09 EAT (FB-021, FB-022, FB-024)

- **Verified:** authenticated Alladin URL-prefix property `https://alladinevents.com/`. Sitemap submitted 27 Dec, last fetched 29 Dec, status Success, 11 discovered URLs. Google says impressions collection began 27 Dec; overview reports 0 search clicks; indexing data is still processing. This closes the property/sitemap-access portion only, not the index coverage gate.
- **Verified:** 29 Dec notices identify five non-critical product structured-data warnings. Merchant listings: `shippingDetails`, `hasMerchantReturnPolicy` under Offer, no global identifier (GTIN/brand). Product snippets: `review`, `aggregateRating`. Merchant and product snippet reports: one valid item and zero invalid items; the merchant shipping warning example is [Open Oval Ring Chair, Gold or Silver](https://alladinevents.com/products/open-oval-ring-chairs), last crawled 28 Dec. No critical shopping markup errors. These warnings are optional enhancements, not an outage cause.
- **Source-confirmed:** `api/app/Support/StorefrontPage.php` (blob `81bde2dff4e23a66c4fc11f18fae1858d32ee6a8`) has shared `ofProduct`/ `about` Product and Offer generation; it already conditionally emits authentic `brand_name` and SKU, price, currency, availability, MOQ, and images. It does not emit the four named shipping/return/review/rating fields. The returns route and sitemap use `StoreSetting::current()->returns_policy`; the actual current public policy and product supplier identifiers were not independently readable, so no business terms are assumed.
- **Safe correction within existing P1 SEO milestone:** expose an approved, non-empty, publicly accessible canonical returns policy via Organization-level `hasMerchantReturnPolicy` (`@type: MerchantReturnPolicy`, `merchantReturnLink`); use Offer-level overrides only for genuinely distinct policies. Reuse Admin settings and the existing `/returns` route rather than making up return windows/fees. Emit actual brand/GTIN/MPN only if verified against the supplier/variant; never treat internal SKU as GTIN. Add `review` / `aggregateRating` only from genuine approved product reviews that are visible on the page (none established here); a valid Offer alone satisfies Google's product snippet requirement. For `shippingDetails`, publish actual eligible destination-specific rates/currency and delivery windows from approved logistics settings only where accurate for the quantity/MOQ. Preserve optional shipping and own-carrier checkout. Do not represent an unknown route or quotation-only shipping as free or hardcode one country. Leave warning optional where truthful values do not exist.
- **Acceptance:** test initial HTML and client navigation shared JSON-LD on product with and without each verified attribute, published/unpublished policy, zero/real reviews, optional quote-only shipping, and multiple countries/quantities. Confirm no private or fabricated reviews/IDs/rates and no paid shipping promise. Preserve existing canonical and price/stock/MOQ tests; after an authorized release, inspect the exact example in Rich Results Test and Search Console, then request validation of only actually corrected issues. Do not start validation now. The verified P0 mobile access/reconciliation gates remain ahead of this non-critical work.
- **Primary guidance:** [Merchant listings](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing), [return policy markup](https://developers.google.com/search/docs/appearance/structured-data/return-policy), [product snippets](https://developers.google.com/search/docs/appearance/structured-data/product-snippet), [review markup](https://developers.google.com/search/docs/appearance/structured-data/review-snippet).
- **Implementation status:** follow-up within FB-022/024, no duplicate issue IDs. Owner requested correction; current implementation agent retains the existing FIFO queue. No production or application code changed by reviewer.

#### Proposed search copy for FB-022 and FB-024

Draft until the relevant stock and policies are confirmed. Apply through editable content. Keep the numeric thresholds and product descriptions synchronized with approved data.

| Destination | Proposed title | Proposed description |
| --- | --- | --- |
| `/` | Event Chairs for Weddings and Venues \| Alladin | Compare event chairs sourced from China. Check colours, minimum quantities and product totals, then ask about shipping to your venue or warehouse. |
| `/categories/chairs` | Wedding & Banquet Chairs in Bulk \| Alladin | Compare oval and round event chairs by price and finish. See minimum quantities and ask for a freight quote before budgeting for delivery. |
| `/products/oval-medallion-chair` | Oval Medallion Chair in Gold or Silver \| Alladin | Mix gold and silver finishes in a minimum order of 10 chairs. Review the product subtotal and confirm shipping costs separately. |
| Proposed Kiswahili guide | Viti vya harusi na ukumbini kwa jumla \| Alladin | Linganisha bei za viti, rangi na idadi ya chini ya kuagiza. Ulizia gharama za usafirishaji hadi Dar es Salaam kabla ya kuamua. |
| Proposed shipping page | Event Furniture Shipping and Collection \| Alladin | Learn when freight is quoted, what is included in the product price and what to confirm if you use your own shipping agent. |

**Suggested opening for Chairs.** “Planning seating for a wedding, hotel or rental business? Compare the price for your full quantity. On the Oval Medallion Chair, six gold and four silver chairs meet the minimum of ten. Ask for carton dimensions and a shipping quote before comparing the cost per chair at your destination.”

**Query mapping.** Use “viti vya ukumbini bei”, “viti vya harusi kwa jumla” and “wedding chairs Dar es Salaam” for the Tanzanian guide. Link to Chairs, the actual SKUs and shipping terms. Test “bulk banquet chairs”, “oval back wedding chair” and “mixed colour event chairs” on English category and product pages. Jiji uses local chair terms and wholesale marketplaces emphasize material, stackability and MOQ. Only target “Chiavari”, “stackable”, rental or in-stock local delivery if the actual offer supports those words. These are hypotheses without measured search volume.

### Page identity and discovery

**Update 39 · 27 December 2026 EAT**

#### FB-057 — Related navigation leaves a previous chair’s offer in the page

**Product metadata · P1 · NEW** — Product head, Open Graph and JSON-LD · FB-022

- **Evidence · Live DOM.** From Oval Medallion followed the TZS 92,545 related item `/products/open-oval-ring-chair-2`. The new heading, title and canonical were correct. Description, Open Graph title and Product JSON-LD still named Oval Medallion at USD 22.80. Reload gave Open Oval Ring Chair at USD 32.55. Continuing to Round Medallion reproduced the stale identity in reverse. `usePageHead.js:18–31` updates only title, canonical and robots.
- **Impact.** Tools that read the current document can associate the wrong product and price. Direct loads were correct. Google indexing or social crawler impact was not measured.
- **Recommendation.** Use one route-specific metadata record for initial render and client navigation. Replace description, social tags, breadcrumbs and Product/Offer together. Remove product-only nodes on listing, private and missing pages.
- **Acceptance.** Compare the settled head after direct load, related click, browser back and reload for all five chairs. Exactly one matching Product on each product URL, no previous SKU, and no Product on a search or error page.

**Answer (28 December 2026): done, live with update 54.** Description, social tags, product and price now change with the page, and product data disappears on lists. The words come from one place on the server (`StorefrontPage::about`). Tried: direct load, related product, back, and Categories.

#### FB-058 — A removed page can return after a correct 404

**Cache correctness · P1 · NEW** — Storefront front controller, page data and stock freshness · FB-023, FB-029

- **Evidence · Source trace.** `web/public/page.php:18–46,81–99` touches a stale cache file before fetching. A valid API envelope with `status` 404 skips the cache write but leaves the old positive entry fresh. Model a 200 at second 0, unpublish, refresh at 601 returning 404, then another request at 602 reading the old 200. `web/src/api/pageData.js:12–29` judges freshness from page load.
- **Impact.** A retired or changed product can reappear in search-facing HTML. A buyer can also start with stale stock even when checkout rechecks it.
- **Recommendation.** Separate refresh locking from the success timestamp. Invalidate or replace the former positive entry on an authoritative removal. Bound the stale-on-error window, carry actual generation time and invalidate page and sitemap together. Recheck volatile stock independently.
- **Acceptance.** With a fake clock and local API, repeat the 0/601/602 sequence plus parallel refresh, timeout, price change and republication. Every completed read after removal remains 404/noindex until republished. Timeouts cannot extend stale content indefinitely.

**Answer (28 December 2026): done, live with update 54.** A removed page is forgotten at once, and the sitemap copy with it. A failed answer no longer makes an old copy look new; an old copy is used for at most a day. Tried with a pretend server: 200, time passes, no answer, removed, back again. Open on purpose: a page may still show stock up to ten minutes old; checkout always asks again.

#### FB-059 — Adding the buyer’s wholesale intent removes all five chairs

**Swahili discovery · P2 · NEW** — Store search, filters and the chair landing page · FB-011, FB-024

- **Evidence · Live guest.** [viti vya harusi kwa jumla](https://alladinevents.com/products?search=viti%20vya%20harusi%20kwa%20jumla) returned 0 products. Removing only `kwa jumla` gave [five chairs](https://alladinevents.com/products?search=viti%20vya%20harusi), each with minimum 10. No price or colour filter. `SearchWords.php:44–71` drops `kwa` but still requires `jumla`. Use-case ranking always boosts wedding.
- **Impact.** The intended wholesale segment can conclude the range is empty precisely when it expresses purchase intent. External keyword volume remains unknown.
- **Recommendation.** Interpret `kwa jumla`, bulk and wholesale as intent when a product noun is present. Rank by relevant quantity evidence. Preserve colour, product and price constraints. Offer a one-tap broader query and sourcing help without inventing a discount.
- **Acceptance.** On the five-chair fixture both phrases return the five eligible designs. Gold and price filters still narrow results. A table-only search never becomes a chair match. Test English and Swahili with both a true empty catalogue and a failed request.

**Answer (28 December 2026): done, live with update 54.** Words about how or for how much somebody buys (`jumla`, wholesale, en gros, bei, price and the same in the other languages) no longer hide products. `viti vya harusi kwa jumla` finds the chairs, `meza kwa jumla` never does. Not done: sorting by quantity.

## 6. Customer acquisition

### FB-025 — Both app listings set expectations the shop does not support

**Store discovery · P1 · BLOCKED** — Footer downloads, Google Play and Apple App Store.

- **Evidence.** [Google Play](https://play.google.com/store/apps/details?id=com.alladinevents.app) and the [US Apple listing](https://apps.apple.com/us/app/alladinb2b/id6809169786) describe electronics and advertise qualifying free shipping at TZS 500,000. The web catalogue displayed chairs. A ten-chair example exceeds that threshold yet the site says shipping will be added. The TZ Apple link was visible, but that localized page could not be independently read. V1 binary contents and offer eligibility remain unknown.
- **Impact.** Buyers may expect free freight, download an unsuitable app or distrust the business.
- **Recommendation.** Confirm the actual V1 app and qualifying terms by market. If V1 differs, clarify the download links immediately in the next approved web release. Only update store screenshots and descriptions to capabilities shipped in the matching binary. Reconcile or withdraw obsolete shipping claims with owner approval.
- **Accept when** both listings, footer, price policy and installed release agree in the target markets. Record store review and release versions before claiming parity. Suggested future short copy, subject to verification, “Compare event chairs, mix finishes and check minimum quantities before ordering.”

**Answer (27 December 2026): partly.** On the owner's request the download line is gone from the phone view of the shop; computers and tablets still show it. New store texts come with the app update.

### FB-026 — The current traffic report cannot attribute a signup or first order

**Measurement · P1 · NEW** — `AdminReportController.php:613–718` and `reports/TrafficReportPage.jsx`.

- **Evidence.** The report explicitly discloses order-derived figures. Its session series counts orders and its sources group payment methods. Neither gives the number of visitors who left before ordering.
- **Impact.** An apparent conversion rate from these numbers would be invalid. Publishing a link alone establishes neither a registration nor a sale.
- **Recommendation.** Keep the financial report, label it “Order activity”, and separately capture privacy-reviewed first-party events for category view → product view → valid minimum → cart → checkout → signup completed → order created → confirmed payment → refund. Allow signup to occur earlier. Attribute one approved campaign code to a consenting visit. Do not send names, contact data, free text, URLs with private parameters or payment details to analytics.
- **Accept when** staging shows separate unique visitors, completed registrations and paid orders by channel. Repeated completion events count once. Back navigation, staff, tests, bots, pending payments, failed attempts, cancelled orders and refunds have explicit inclusion rules. Payment totals reconcile privately to the ledger. When attribution is unavailable, display “unknown”.

### FB-027 — First-customer experiment is prepared and on hold

**Growth · P1 · BLOCKED** — Owned social, chair landing page and opted-in support. Depends on FB-002–006, 010, 015, measurement and new publication approval.

- **Evidence.** Owner selected draft only until payment issues are resolved. No post, prospect contact, account creation, purchase, spend or publication was made. No campaign result can be attributed to this review.
- **Impact.** Reach before payment clarity could create avoidable disputes. The first useful signal is whether a real buyer can assess a complete order.
- **Recommendation.** Lead with mixed finishes at ten pieces for rental firms and planners. Test one owned placement before adding channels. Use the following runbook after release checks and separate approval.
- **Accept when** one genuinely new registration from outside the team is verified and one genuine first-time buyer has a settled order. Check consented attribution, settlement and subsequent refund status separately. They may be the same customer. A lead, draft order, screenshot or pending transfer does not count. Report progress honestly if either target remains unmet.

#### Zero-budget runbook for FB-027

| Relative day after approval | Owner and channel | Action and decision |
| --- | --- | --- |
| Before launch | Operations + Finance | Confirm active SKUs, stock, exact minimum price, verified images, handover, freight timing, payment and complaint path. Complete synthetic end-to-end testing. Owner reviews the final text, destination and placement. |
| Day 1 | Owner, verified Alladin Facebook Page | One organic invitation linking to Chairs, with a reviewed campaign code if permitted. Use a genuine side-by-side photo of the two finishes with rights confirmed. No paid promotion or automated messages. |
| Days 2–3 | Support, inbound only | Respond in the buyer’s language. Ask for quantity, finish, city, required date and preferred shipping arrangement. Offer a written itemized estimate only with verified terms. No unconfirmed arrival promises. |
| Days 4–7 | Owner, optional separately approved WhatsApp Status | Compare one quantity-led message to the first post. No harvesting groups or unsolicited DMs. Tag each placement separately. Review the first ten qualified visits or day seven, whichever comes first. |
| Day 7 | Owner + reviewer | If no product views, revisit placement and headline. Views but no cart starts suggest checking terms, lot price and trust with willing respondents. Checkout starts but no confirmation call for a private payment review before more outreach. Treat these as prompts for further research. |

**Draft only · Kiswahili**

> Unanunua viti vya sherehe kwa biashara? Angalia https://alladinevents.com/categories/chairs kisha tuambie kilichokusaidia au kilichokukwamisha. Ukipenda, fungua akaunti. Hakuna ulazima wa kununua.

**Draft only · English**

> Buying chairs for your venue or rental business? Compare the colours and minimum quantities on [Alladin](https://alladinevents.com/categories/chairs). What would you still need to know before ordering? You can browse without signing up.

**Budget and measures.** TZS 0 media spend, no subsidies, discounts, fee waivers or vendor commitments. Existing staff time is a real cost. Report unique qualified visits, new registrations per unique visit, and first confirmed orders per checkout start with raw denominators. Do not calculate a percentage with zero observations. Stop on any disputed amount or unexpected payment state. A payment fix does not grant publication permission.

### Update 39 acquisition decision

**FB-026–028 remain on hold.** The strongest immediate test is whether a rental operator can identify ten suitable chairs, the exact goods total, when shipping will be known and what happens if the quote is unaffordable. First correct FB-040–055 as applicable to the chosen product and payment path. Keep the existing invitation unpublished. Recheck the exact landing URL before any later approval.

| Audience | One useful buying task for an approved interview | Decision to record |
| --- | --- | --- |
| Wedding planners, event planners and rental firms | Select six gold and four silver. Explain the difference between owning and renting them. | Can they see that this is a sale, that colours can be mixed and that freight is separate? |
| Hotels and corporate organizers | Compare two similar designs for a fixed date and seek an itemised quotation. | Which evidence is missing for procurement or a delivery commitment? |
| Equipment suppliers, tent and furniture distributors, wholesale buyers | Compare one carton with a larger batch and their own China agent. | Which dimensions, packing data, damage remedy and freight facts are needed to decide? |

For consented research after approval, ask “Umechagua viti vingapi? Kwa unavyoona hapa, utalipa kiasi gani sasa, na gharama gani bado hujajua?” Record the answer before explaining. A correct answer separates goods due now from later freight and identifies who ships. Record counts and permission to follow up privately. Do not put quotes, contacts or customer identifiers in this repository. No genuine participant, registration or purchase was verified by this review.

## 7. Customer feedback

### FB-028 — No genuine buyer evidence collected in this audit

**Customer research · P2 · BLOCKED** — Product reviews, inbound enquiries and after-sales follow-up.

- **Evidence.** The three sampled products displayed zero reviews. Apple’s US page did not show a sufficient ratings overview. No live customer accounts, feedback inboxes or private transactions were accessed. These observations do not establish zero historical customers.
- **Impact.** We do not yet know whether the biggest obstacle is the minimum, trust, delivery, price, payment or usability. Only reviewer observations are available here.
- **Recommendation.** After permission, ask willing buyers one neutral question at a time. “Ulikuwa unatafuta nini?” “Ni taarifa gani ulikosa kabla ya kuamua?” “Kuna hatua yoyote iliyokukwamisha?” Ask purchasers what made them proceed and what surprised them after delivery. Invite honest feedback regardless of sentiment. Never condition help on a rating.
- **Accept when** a private record for each willing respondent includes consent, date, broad segment, stage, brief verbatim answer, blocker, action and outcome. Keep identifying details out of Git. Publish only aggregated, de-identified themes with counts, including contradictory evidence. Obtain separate permission for quotations.

| Hypothesis to check, not buyer feedback | Relevant buyer | Useful evidence |
| --- | --- | --- |
| Stacking, wear and replacement parts matter more than finish | Rental businesses, wedding and event planners | A request for stack height, material, realistic quantity or replacements |
| A documented total and delivery window determine approval | Hotels, venues, corporate organizers | Request for a dated pro forma invoice or delivery terms |
| Packing volume and handover decide the deal | Equipment suppliers, furniture and tent distributors, wholesale buyers | A request for carton dimensions, consolidator delivery, tier price or own shipping |

**No campaign ran.** This effort produced 0 published placements, 0 contacts, 0 attributed verified registrations, 0 attributed settled buyers and 0 feedback responses. No conversion rate is available.

### Review reliability

**Update 39 · 27 December 2026 EAT**

#### FB-060 — A failed review request can look like no reviews or a previous product’s reviews

**Reviews and trust · P2 · NEW** — Web and native product ratings and review form

- **Evidence · Source.** `ProductDetailPage.jsx:62,91–113,240–241,354–416` keeps the old reviews until another request succeeds, ignores failure and renders the empty count as a first-review invitation. Mobile `ProductDetailScreen.jsx:203–207,236–238,599–604` clears the array but also treats a failed fetch as empty. The public sample had no positive control with reviews.
- **Impact.** A shopper could see ratings for a different design or an inaccurate claim that nobody has reviewed the product.
- **Recommendation.** Key review data and drafts by product. Separate loading, confirmed empty, loaded and retry states. Preserve the product purchase controls if reviews fail. Never invent a rating.
- **Acceptance.** Seed synthetic reviews only in an isolated fixture. Open reviewed A then B with delayed, failed and empty responses. A’s name, rating, draft and count never appear on B. Only a successful empty response invites a first review.

**Answer (31 December 2026):** done for the shop and the app. Reviews have their own states: loading, none, loaded, failed with "Try again". Only a real empty answer says that there are none. Each product starts fresh, also a half-written review. Buying never waits for reviews. Tried in the browser with failing answers.

## 8. Performance and scalability

### FB-029 — Homepage and product rendering wait on secondary data

**Performance · P1 · NEW** — `HomePage.jsx:43–84`, `ProductsPage.jsx:50–101`, `ProductDetailPage.jsx:90–133`, `HomeScreen.jsx:104–124`.

- **Evidence.** The first homepage observation showed a title and help prompt before banner and products arrived. Web loads categories then up to six product rows using one Promise.all and gates the banner on ready. The menu also loads categories. On product detail, reviews and product share the same success path. Results fetch depends on the brands array even with no brand selected. Mobile fetches a general list and categories, then category lists when multiple groups exist. Project notes mention 4–7 second waits. That timing has not been independently reproduced.
- **Impact.** A slow review service or one failed row can hide sellable goods. Loading brand metadata can cause another list request.
- **Recommendation.** Render the hero and first useful product independently. Share category data, key requests by actual filter inputs, retain usable rows on partial failure and add local retry. Defer reviews and secondary rows. Keep price and stock fresh at checkout. Reserve dimensions and announce progress.
- **Accept when** synthetic delayed reviews do not delay the product and one failed category leaves the rest usable. A production-mode trace shows one equivalent request per stable query. Compare cold and warm loads on a low-end Android profile, including offline cache, changed currency and recovery.

**Answer (27 December 2026, update 37): done.** The first page brings its own data, so nothing waits for a second trip. Measured on a slow phone connection (400 ms delay, 0.7 Mbit/s, slow processor): products visible after 0.6 s instead of 8.6 s; requests at the start 3 instead of 9. Banner and rows appear by themselves, one failed row or missing reviews leave the rest usable, categories are asked for once, and changing the currency no longer loads lists again. The app still loads as before.

### FB-030 — Large source images and eager code increase mobile work

**Performance and mobile SEO · P2 · NEW** — `ProductCard.jsx:52`, `ProductImageGallery.jsx:62–70,116–127`, `web/src/router/index.jsx`, `web/src/index.css:1`.

- **Evidence.** At the 390 px override two visible 164 px cards used images with 1,000 px intrinsic widths. The 343 px hero used 1,000 px. Cards already lazy-load and show the whole product. Full gallery slides and thumbnails reference the same sources. The router statically imports page modules. The stylesheet imports DM Sans from a remote service. Intrinsic pixels are not a transfer-size measurement.
- **Impact.** Oversized card downloads and decoding, noncritical pages and font discovery can delay buying on mobile data.
- **Recommendation.** Supply responsive renditions such as 180/360/540 px for cards, plus appropriate large detail sizes. Use image dimensions, sizes and srcset, WebP/AVIF where supported, descriptive photo names, deferred offscreen slides and high priority only for the measured LCP asset. Split rarely used routes and measure font subsetting or local hosting. Check encoding and cache lifetimes before buying infrastructure.
- **Accept when** the selected image fits rendered width × device density, full-product framing and zoom remain intact, and comparable mobile traces show lower transferred bytes and decode time. Track field p75 LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 separately on mobile and desktop over 28 days with sufficient observations. No field or Lighthouse scores were obtained. [Core Web Vitals](https://web.dev/articles/vitals).

**Answer (27 December 2026, update 37): done.** Photos come in 180, 360, 540 and 1,000 px as WebP, chosen by the browser (`srcset`) and by screen in the app. The font is on our own server. Twelve seldom used pages load when opened. Real visitor numbers (LCP, INP, CLS) can only be read after some weeks of visits.

### FB-031 — Catalogue database work grows beyond what the screen displays

**API and database · P2 · NEW** — `CategoryController.php:40–56,78–99`, `ProductController.php:24–43,74–110`, `CurrencyController.php:26–38`.

- **Evidence.** Fallback category media loads candidate products and their photos then filters per category. Counts use correlated lookups. The listing selects the full product row, builds colour choices and attaches galleries even for small home rows. Active currencies supply a full selection list. No query plan or production timing was available.
- **Impact.** More active SKUs can amplify database work and memory even when the UI shows four cards. This is a profiling hypothesis.
- **Recommendation.** Trace database time and payload separately from queueing and network time. Bound category photo selection, project card fields and colour counts, reuse stable category/currency metadata with explicit invalidation. Inspect actual execution plans and row counts before changing indexes. Keep authoritative pricing and stock uncached at final confirmation.
- **Accept when** the team compares 5, 427 and 5,000 synthetic SKUs on the same database engine. Report query count, rows examined, DB p95, peak memory and bytes per endpoint. No per-card query growth or change in stock, mixed-colour counts, search order or pricing. Require measured improvement before adding services.

**Answer (27 December 2026, update 37): measured, one part changed.** With 5,000 published products (SQLite, one computer): row of four 15 ms, list of twenty 23 ms, search 19 ms, always 5 or 6 queries. Categories took 145 ms because the photos of all products were read; now at most twelve per category, 52 ms. No new services needed. Not measured on the live MySQL.

### FB-032 — Invoice sending is synchronous and delivery is not guaranteed

**Reliability · P1 · NEW** — `OrderPaymentFulfillmentService.php:54–63,70–96`, `OrderPaymentStarter.php`, `OrderConfirmationMailTest.php`.

- **Evidence.** The reviewed service calls mail directly and catches failures after a paid transaction. Existing tests protect payment success from mail failure. This is desirable for the ledger, but does not prove invoice delivery.
- **Impact.** A slow mail service can delay confirmation. A lost bank invoice or receipt increases support load.
- **Recommendation.** Make a durable, deduplicated delivery record after commit, with bounded retries, visible delivery status and a controlled resend. Keep payment finality independent of mail. Use existing queue facilities if supported.
- **Accept when** an isolated slow or failing mail sink cannot undo or repeat payment, stock or coupon effects. An eventual recovery sends one intended message per event and records the result. An invoice and paid receipt are distinct events.

**Answer (27 December 2026, update 36): done.** Each email is one row in `order_emails` (invoice, receipt, owner, shipping price, answer), unique per event, sent after the response, retried after 5 minutes, 30 minutes, 2 and 12 hours, then listed on the dashboard. The order page shows the status and can send again. An email that is no longer true (an invoice after payment) is left out. "Sent" means handed to the mail service, not read by the customer. Retries run on shop visits because the server allows no background jobs. If the server stops exactly while sending, one email can arrive twice. Test: `OrderEmailTest`.

### FB-033 — Capacity above 1,000 concurrent users is unknown

**Scalability · P1 · BLOCKED** — Isolated storefront, API, database and checkout stack.

- **Evidence.** No authorized isolated deployment, realistic seeded database, outbound-service isolation, host limits or monitoring access was supplied or found in the reviewed materials. The release workflow is not a load environment. No load generation was attempted.
- **Impact.** Neither successful builds nor five products in a browser establish concurrency limits.
- **Recommendation.** Use the controlled plan below only after isolation and capacity monitoring are verified. Do not target the shop, shared production hosting, real payment processors or any third party.
- **Accept when** an independent operator can reproduce a passing 1,500-user hold twice under the defined mix, with separate per-journey metrics, no integrity failures and documented recovery. A 1,000-user pass alone cannot establish “more than 1,000”. Report the highest sustained passing level and any untested higher levels.

#### Staging prerequisites and measurement plan

1. Record source SHA, build configuration, host class, CPU and memory limits, web/PHP workers, database engine and version, pool limits, storage, cache and queue settings. Separate compute, database, media and queues from production. Document unavoidable differences. No upgrade or spend authorized.
2. Use synthetic users and inventory with realistic categories, colours, minimums, currencies, varying stock, draft records and known totals. Reset to the same snapshot per run. Use test-only credentials and local substitutes for providers, recovery mail, notifications, FX, freight, analytics and media. Deny external egress and prove isolation before starting. Assign a named stop operator.
3. Run a single-user smoke check first. Proposed journey mix per iteration is 40% browse and category, 25% search/filter/detail, 20% cart and quantity changes, 10% both shipping choices and local simulated checkout, 5% tracking and support reads. Alternate cold and warm starts. Use human think times of 3–12 seconds and report achieved requests/second separately from users.
4. Increase only after passing the preceding stage. Ramp over at least 5 minutes, measure 10 minutes steady at each level and 20 minutes each at 1,000 and 1,500. Observe recovery between stages. Verify the driver has spare capacity. Separate expected business rejections from infrastructure errors.
5. Record per route and journey request count, throughput, p50/p95/p99 durations, error and timeout percentage, catalogue time to usable cards, checkout success against known outcomes, database query latency and locks, pool usage, CPU, RAM, I/O, worker saturation, queue age and recovery. Compare order counts, payment totals, stock and receipt counts before and after each stage.

| Concurrent users | Run | API p50 / p95 / p99 | Failures | Catalogue / checkout | DB / CPU / RAM |
| ---: | --- | --- | --- | --- | --- |
| 50 | Not run | — | — | — | — |
| 100 | Not run | — | — | — | — |
| 250 | Not run | — | — | — | — |
| 500 | Not run | — | — | — | — |
| 1,000 | Not run | — | — | — | — |
| 1,500 | Not run | — | — | — | — |

**Proposed engineering targets.** During each hold, read API p95 ≤800 ms and p99 ≤2 s, catalogue usable p95 ≤3 s, simulated checkout p95 ≤2 s and p99 ≤4 s, unexpected failures <0.5%, valid checkout success ≥99.5%, sustained CPU, RAM and DB pool utilization <80%, no growing queue, no duplicate financial effects. Record sample sizes. A missed target blocks promotion even when no emergency stop fires.

**Stop immediately** for any production or external traffic, lost telemetry, data mismatch, inconsistent payment state, negative stock, memory exhaustion or database unavailability. Stop for unexpected failures ≥2% over 60 seconds, p95 over 5 s for two consecutive minute windows, CPU ≥90% for two minutes, or RAM/DB pool ≥90% for one minute. Drain, reconcile, preserve sanitized measurements, return to baseline and correct the cause before resuming. Never extrapolate beyond the tested setup.

### Performance and regression tests

**Update 39 · 27 December 2026 EAT**

#### FB-061 — Photo search sends the whole comparison set to each client

**Search performance · P2 · NEW** — Web and mobile photo search · Discover 38:16457, FB-030, FB-033

- **Evidence · Source + offline benchmark.** `PhotoSearchController.php:17–26` returns all eligible codes, cached for five minutes. `shared/photo/engine.js:135–160` decodes and scores each before selecting the best 24. `PhotoSearchPage.jsx:48–68` and `PhotoSearchScreen.jsx:62–80` call it in the search flow. At 5,000 synthetic codes the uncompressed response was 8,698,905 bytes and ranking alone took a median 1,031.4 ms in local Node.
- **Impact.** Catalogue growth increases data use and can delay interaction. The stop action ignores an obsolete answer but cannot interrupt a synchronous ranking loop.
- **Recommendation.** Preserve local photo processing. Version and incrementally cache the comparison index. Run ranking off the UI thread or in cancellable chunks. Measure a smaller index against known matches before trading accuracy for speed.
- **Acceptance.** Repeat the benchmark in section 12 on a representative Android device and browser. Propose a 100 ms cancellation target, no full index refetch while unchanged, and no loss in top-five matches on the agreed fixture. Record bytes, time to first result, longest UI stall and memory.

**Answer (31 December 2026):** done, except the measurement on a real Android phone. The list has a mark (ETag): while nothing changed, the server sends an empty answer. The comparison pauses every 12 ms, so the screen stays usable and Stop really stops it. The ranking itself is unchanged, so no match is lost. Also fixed: two admin pages sending the same photo code at once caused an error.

#### FB-062 — Secondary content still delays cold product requests

**First-page performance · P2 · NEW** — Server-rendered home, product HTML and review list · FB-029, FB-031

- **Evidence · Source.** `StorefrontPage.php:59–62,114–123,145–154,275–292` calls controllers synchronously. Home can ask for six category lists. Product pages fetch reviews before returning HTML. `ProductController.php:165–184` retrieves the entire approved review list. `web/public/page.php:28` allows four seconds per upstream page request. A preloaded answer can save a browser request.
- **Impact.** Slow reviews can hold up first product content even though the React component loads reviews independently. The current tiny catalogue cannot establish production latency at scale.
- **Recommendation.** Keep essential product, offer and navigation data in the first response. Return an aggregate review count and a bounded first page or fetch separately. Measure cold and warm query counts and bytes before changing category retrieval.
- **Acceptance.** Seed 0, 20 and 1,000 reviews. Delay only the review provider in isolated staging. Product name, price, photo and valid action remain available. Log time to first byte, query count, bytes and largest contentful paint. The first response size stays bounded as review count grows.

**Answer (31 December 2026):** done for reviews. The first page carries ten reviews with the number and average of all, tested with 1,000 reviews; the rest comes with "Show more reviews". Reviews still come with the first page, from the same database, because one more request per visit is heavier on this server. Category lists on the home page are unchanged and belong to the speed check.

#### FB-063 — A successful build misses two failing JavaScript assertions

**Test coverage · P1 · NEW** — GitHub workflow, shared price helpers and admin formatting tests · FB-004, FB-037

- **Evidence · Executed.** Node v24.24.0 reported 23 passes and two failures across 11 test files on two runs. `admin/src/utils/formatProductPrice.test.js:16,20` expects U+0020. `shared/productPriceMath.js:48` emits U+00A0 after the symbol. Conversion numbers match. `.github/workflows/build.yml:19–56` runs PHP tests and site lint/build without invoking this test set.
- **Impact.** Green jobs can conceal a broken regression suite. These two text differences are separate from FB-046’s calculation discrepancy.
- **Recommendation.** Confirm the intended nonbreaking space and assert that character explicitly. Keep a separate numeric assertion. Add the Node suite to CI and obtain full, sanitized PHP warning diagnostics privately. Resolve warnings by cause.
- **Acceptance.** The same command as section 12 runs on a clean checkout and in CI. All 25 baseline checks pass, the new fixtures fail on old behavior, and an intentional failing assertion stops the release job. Publish counts and warning dispositions.

**Answer (31 December 2026):** done. The two old checks now expect the space that keeps symbol and number together. All JavaScript checks (shared, admin, app) run on GitHub before anything can go live.

#### FB-069 — Retry times depend on traffic and queue size

**Mail continuity · P2 · NEW** — Receipt delivery, shipping email and dashboard · FB-032, FB-041

- **Evidence · Source + arithmetic.** Update 36 adds durable deferred mail. `CurrencyController.php:27–31` triggers retries on a currency request. `OrderMailer.php:39–64` admits at most one retry scan per minute on a shared cache and takes three due rows. With 300 due messages this needs at least 100 successful scan opportunities, even before further failures. `OrderEmailTest.php:44–87` advances time and simulates visits.
- **Impact.** An outage followed by quiet hours can leave invoices queued longer than the named intervals. The dashboard counts failed mail while old waiting messages can still need attention.
- **Recommendation.** Surface overdue count, oldest due age and last successful scan. With the current hosting restriction, offer an audited, bounded staff retry of valid due messages. Consider an independent schedule only if the owner later approves hosting changes.
- **Acceptance.** Fake the clock, mail service and 300 queued events. Exercise zero visits, resumed visits and manual recovery. Staff can see overdue events within the agreed window. Recovery revalidates every message and never repeats a stock or money event.

**Answer (31 December 2026):** done without a new job on the server. The dashboard shows emails that are more than 15 minutes late, with the oldest, and staff can send them, ten at a time. Each email is checked again before it leaves, and none goes twice. Without visits and without staff they still wait; a timed job on the server would need the owner's yes.

## 9. Security

**Scope.** Defensive control review against [OWASP ASVS 5.0](https://asvs.owasp.org/) and [OWASP MASVS](https://mas.owasp.org/MASVS/). Evidence comes from existing test definitions, approved workflows and the normal shopping interface. This is not an intrusion test, dependency advisory scan or security certification. No live account, sensitive configuration or customer record was inspected. No new technical vulnerability is asserted. Priorities below describe the importance of obtaining assurance. No vulnerability severity is assigned.

### FB-034 — Identity and permission controls need release evidence

**Access control · P1 · NEW** — Account authentication, sessions, staff roles and API authorization.

- **Evidence.** `api/tests/Feature/SecurityTest.php` covers login throttling, password-change session revocation, account boundaries and role restrictions. `AdminPermissionTest.php`, `CartOwnershipTest.php`, `CheckoutOrderOwnershipTest.php`, `CustomerCancelOrderTest.php` and `OrderProblemTest.php` specify role, cart, order and problem rules. The reviewed GitHub API test job passed. Individual deployed controls were not verified.
- **Impact.** Admin menu visibility and an aggregate CI result alone cannot establish who may approve a refund, release goods or see customer data.
- **Recommendation.** Maintain one owner-approved permission table for guest, buyer, support, warehouse, Finance and administrator. Map sensitive actions to server policies, step-up verification and an auditable approval record. Document session lifecycle, recovery, logout, rate limits and staff MFA. Keep MFA and operational details in restricted systems.
- **Accept when** the release evidence maps each role and action to automated allow/deny expectations using synthetic identities, including session expiry, logout and password reset. Record a dated owner sign-off for privileged access and a sanitized CI summary. See [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

### FB-035 — Payment and confidential-data safeguards need one verification record

**Payment security and privacy · P1 · NEW** — Payment service, gateway configuration, support and notifications.

- **Evidence.** `PaymentFallbackTest.php` includes signed callback acceptance, capture and amount checks, repeated fulfillment, protected gateway settings and limited public payment metadata. `OrderConfirmationMailTest.php` covers confirmation and mail errors. FB-002–005 identify financial workflow decisions still open. No private configuration or provider history was checked.
- **Impact.** Correct payment processing, confidential handling and a reliable customer notification are separate obligations.
- **Recommendation.** Keep provider verification, merchant, order, amount, currency, final status and deduplication authoritative on the server. Require reconciliation before dispatch when status is uncertain. Minimize stored provider data and restrict access, retention and exports. Use managed secrets, separate test and live configuration, credential rotation ownership and redacted logs.
- **Accept when** an isolated payment simulator proves one ledger entry and one fulfilment for each confirmed order. A mismatch remains on hold. Finance can reconcile refunds and disputed states. Sanitized evidence confirms no sensitive payment material or personal details in public responses, analytics, tickets, screenshots, or routine logs.

### FB-036 — Production and mobile configuration have no independent sign-off here

**Platform assurance · P1 · BLOCKED** — Website, API, database and mobile releases. Owner or platform operator evidence needed.

- **Evidence.** Normal browser access worked over HTTPS. There is no independent evidence here for transport policy, response headers, database grants, device storage, app release settings or operational rate limits. The development source is not a test of either installed binary.
- **Impact.** These controls cannot be certified from a successful page load.
- **Recommendation.** Obtain a redacted release record covering managed TLS and renewal, secure redirect policy, HSTS when ready, content security policy and framing rules, MIME and referrer policy, constrained origins and secure cookie attributes where applicable. Include least-privileged DB roles, separate environments, encryption and secret rotation. For mobile, review OS-protected credential storage, logout cleanup, deep-link ownership, transport, permissions, private notification content and release signing custody.
- **Accept when** an operator attests each control for the environment and release version, with evidence location, owner and due date for any exception. Review mobile separately against MASVS storage, authentication, network, platform and privacy controls. Do not put the configuration or private evidence in this public file. [OWASP HTTP headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html).

### FB-037 — Dependency and recovery readiness remain unverified

**Operations · P1 · BLOCKED** — Dependency lifecycle, backup, monitoring and incident response.

- **Evidence.** Lockfiles exist for API, web, mobile and admin. `.github/workflows/build.yml` runs PHP tests and web/admin lint and builds. The workflow does not by itself provide current advisory disposition, a restore result or alert delivery evidence. A release backup step in the project notes is not proof of successful restore.
- **Impact.** Unreviewed changes, missed payment failures or an unusable backup can interrupt trading and compromise reconciliation.
- **Recommendation.** Have the maintainer provide a dated dependency inventory and private advisory review with owners, deadlines and compensating controls. Agree recovery point and recovery time targets. Keep encrypted independent backups of order data, media and required configuration. Monitor checkout failure rate, outstanding confirmations, unresolved refunds, email backlog and low stock with minimal data and restricted logs.
- **Accept when** the release record covers all four lockfiles, remediation decisions and review date. Restore a synthetic snapshot into isolation, reconcile item counts and ledger totals, measure recovery against agreed targets and verify one benign alert reaches its owner. Keep restore evidence private. [OWASP logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) · [CISA recovery guidance](https://www.cisa.gov/stopransomware/ransomware-guide).

**Recommended assurance environment.** Start with a private disposable copy, synthetic data, independent test keys, stubbed processors, restricted logs, outbound communications disabled and a verified reset. Keep it separate from the production hosting account. Obtain a written scope, stop authority, evidence handling terms, owner approval and cost approval before engaging a professional assessor or any intrusive assessment. Never submit the site, source or buyer information to a public testing platform. Handle any sensitive future findings through a private remediation channel with severity, impact, responsible owner and verification date.

### Update 39 defensive assurance

**FB-034–037 remain open for release evidence.** The local suite passed all five admin idle-session checks, including the timeout boundary and missing activity. The update 39 CI log lists the staff-permission and CJ permission cases with warnings. These are limited observations about automated checks. They establish neither deployed session policy nor incident readiness. Use [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) to index evidence privately against a pinned version.

| Owner | Evidence to retain privately for this release | Independent acceptance |
| --- | --- | --- |
| Finance and operations | Approved authority for recording payment, releasing goods, recording refunds and accepting returns. Separate approval of high-value exceptions. | In a synthetic order each action records the authorized role, time, reason, before/after state and private correlation ID. Role changes take effect on active sessions. |
| App and web leads | Release-specific evidence for sign-out, password reset, idle expiry and removal of checkout drafts on a shared device. | Two synthetic users share a test device in sequence. No previous buyer’s receipt, contact, address or cart appears when offline or after restart. |
| Platform owner | Redacted policy results for TLS and headers, access and throttling, dependency review, secret rotation, alert routing and encrypted backups. | Record environment, review date, approver, open exceptions and expiry. Restore a synthetic database plus gallery into an isolated location and compare stock, refunds, file counts and recovery time with the agreed targets. |
| QA | Release ID, evidence of outbound isolation and local substitutes for mail, payment, analytics and suppliers. | A stopped or failed run cannot reach real recipients, live financial services or CJ. Treat uncertainty as a blocked test. |

No intrusive assessment, real account review, public scanner submission or restore on a live system was performed.

## 10. Business recommendations

### FB-038 — The product page does not yet support a defensible bulk comparison

**Commercial strategy · P2 · NEW** — Chair listings, quote support and supplier evaluation.

- **Evidence.** Sampled Alladin pages showed a photo, a short styling description, price, minimum, availability and sometimes colour. The inspected examples did not establish verified dimensions, load rating, stackability, carton count, freight volume, lead time or replacement terms. The market sample below shows the information buyers can compare elsewhere.
- **Impact.** A lower unit price can still produce a higher delivered cost, especially for bulky goods. No price-leadership claim is justified.
- **Recommendation.** Start with the five visible listings. Ask suppliers for model, material, measurements, verified capacity, stack height, dimensions when packed, quantity per carton, gross weight, cubic volume, spare parts and batch lead time. Add actual front, side, detail and packaged photos. Keep missing facts visibly pending. Provide a quote in the buyer’s preferred language with original and settlement currency, expiry and responsibilities.
- **Accept when** each visible SKU has verified distinguishing data or a clear request-for-details path. Compare two like-for-like quotes for 10, 50 and 100 pieces on the same date, destination, quality, terms and FX basis. Omit unavailable tiers. Do not treat a missing route as zero freight. Reuse FB-001 instead of creating another sourcing queue.

#### Market evidence checked 26 December 2026

| Alternative | Observed offer | What Alladin should learn |
| --- | --- | --- |
| Alladin, direct web | Five visible chairs at TZS 64,824–92,545 each, median 73,353, minimum ten. Three detail samples showed zero reviews. | Make mixed quantities, minimum cash outlay and onward delivery terms immediately comparable. |
| Jiji Tanzania, local listings | [Kinondoni](https://jiji.co.tz/sw/kinondoni/furniture/banquet-chair-7kg-BRxD4ZrCBDxQnJHwihoUKcBR.html) TZS 75,000, [Ilala banquet](https://jiji.co.tz/ilala/furniture/banquet-chair-viti-vya-ukumbini-iAcgtOpBqEGa9MZJCpsKP1Il.html) 85,000, [Ilala hotel](https://jiji.co.tz/sw/ilala/furniture/viti-vya-ukumbini-hotel-chair-kxlp5KEbEjw8Z6wm3evenCG3.html) 100,000. Median of three asking prices 85,000. | Local vocabulary, seller location, material and contact options reduce uncertainty. Models and price inclusions differ. These are not paid transaction prices. |
| [Alibaba wholesale](https://www.alibaba.com/wholesale/event-chairs-wholesale.html) | Search sample featured supplier and minimum information for chair offers at 50 and 100 pieces, with varying price ranges. [Trade Assurance](https://tradeassurance.alibaba.com/ta/MoneyBackPolicy.htm) describes a formal claim process. | A smaller minimum and guided quoting may differentiate Alladin. Explain actual protection without claiming equivalent coverage. |
| [Made-in-China, SDC06](https://max-wedding-chair.en.made-in-china.com/product/GZpAWacCbHTF/China-Chairs-for-Dining-Room-Modern-Gold-Wedding-Chiavari-Chair-Stainless-Steel-Wedding-Event-Chair-SDC06-.html) | Supplier listing specifies stainless steel, model, colours, packaging and timing. Search snapshot advertised USD 35–38 at 50 pieces. No delivered Dar es Salaam quote. | Show specifications and logistics assumptions before comparing the headline number. |
| Existing rental stock, a local dealer or a buyer’s own China agent | Substitutes, no verified rental or agent quote in this review. | Ask about event date, reuse, storage and handover. Do not pitch a bulk import where rental or ready stock better suits the buyer. |

These are small, heterogeneous samples. No matched landed prices, representative review sample or margin data were available. Never use the medians to set a discount. **Delivered unit cost** = (goods + China transport + consolidation + international freight + duties/tax + destination handling + final delivery) ÷ usable units. Declare what each party pays. **Contribution** = net proceeds less product cost, seller-paid logistics, processing, FX cost, handling and expected returns, without double-counting pass-through charges. Any discount or paid acquisition needs positive verified contribution and owner approval.

### FB-039 — Test repeat-order convenience after the first delivery

**Retention · P3 · DEFERRED** — Order history, support and quotation reuse.

- **Evidence.** Existing orders and wishlist provide a starting point. This audit found no verified repeat-purchase data. Convenience is a hypothesis.
- **Impact.** Venues and rental fleets may need matching replacements months later. Duplicate names and changing prices make that difficult.
- **Recommendation.** Start with a support-assisted reorder using the prior model, colour, quantity and packaging details. Reconfirm availability, price and freight. Ask permission before any follow-up. Defer loyalty software, coupons and paid tools until demand is demonstrated.
- **Accept when** an opted-in buyer can request the same model without re-entering specifications, receives current terms and can decline. Measure repeat enquiries, confirmed repeat purchases and contribution separately.

### Sourcing and reporting

**Update 39 · 27 December 2026 EAT**

#### FB-064 — The CJ calculator can treat shillings as dollars

**Sourcing margin · P1 · NEW** — Admin → Sourcing → Find products · update 39, FB-001

- **Evidence · Extracted JS.** `FoundProductPage.jsx:52–59,184–189` passes null when USD is absent. `shared/productPriceMath.js:5–22` then targets TZS. With TZS 26,000 retail, USD 2.07 cost and USD 268.79 freight for 20, the calculator showed a USD 5.51 loss using 2,600 TZS/USD. With only TZS in the list it instead computed a USD 25,984.49 gain. `CjDropshipping.php:75–81` also defaults missing option cost to zero.
- **Impact.** A staff member can mistake a loss for a large gain. This is a synthetic missing-rate case. It does not establish the live currency configuration.
- **Recommendation.** Require known positive source cost, a valid USD target and both rates before showing a margin. Show “Cost unavailable” on missing data. Label this as goods plus quoted freight before other costs. Keep draft creation distinct from price approval.
- **Acceptance.** Repeat with USD absent, disabled, stale, invalid, valid and missing supplier cost. Unknown inputs produce no gain or loss. The valid example gives USD 15.5095 cost each and approximately USD 5.51 loss per unit, before other costs.

**Answer (28 December 2026): done, live with update 55.** Without a dollar rate, or without a price from CJ, the page says that the cost or the earnings are unknown and shows no number. The dollar rate must be there and above zero; it is never replaced by shillings.

#### FB-065 — A single selected option can inherit the whole product’s gallery

**Supplier variants · P2 · NEW** — CJ option → draft → catalogue editor · update 39, FB-001, FB-010

- **Evidence · Source.** `CjDropshipping.php:64–81` returns product-level images separately from options. `AdminSourcingProductController.php:79–109,114–132` checks duplication by parent product, saves one option’s SKU, name and cost, then copies up to six parent photos. The source table has one record per local product. The quote uses quantity 20 initially while the draft minimum starts at one.
- **Impact.** One colour or size can be represented by other options’ photos. The 20-piece estimate may be irrelevant for the smallest sale. A screenshot of a positive estimate cannot identify the actual reviewed route later.
- **Recommendation.** Keep one design and map selected options, photos, SKU, availability and cost explicitly. If only one option is supported, say so and require photo review. Save a private dated quote with destination, quantity, option, route and cost. Require a new estimate for materially different quantities.
- **Acceptance.** Use one design with two colours at different costs. Import the selected variant twice and confirm a single draft, consistent photos and price. The other colour can be mapped or clearly deferred. An unavailable route or zero photos blocks publication pending review. No supplier fields appear in public product output.

**Answer (31 December 2026):** done. The photo of the chosen option comes first, and photos of other options are left out. The page says that only this option is added and asks to check the photos. The shipping price looked at is kept with the product: pieces, country, way, amount. A warning shows when a customer can order fewer pieces than the price was asked for. Not done: publishing without a photo is not blocked, it stays on the list "Published products without a photo".

#### FB-066 — Excel imports can overwrite a different design and reset omitted fields

**Catalogue operations · P1 · NEW** — Admin workbook and batch processing · FB-010, FB-045, FB-065

- **Evidence · Source + extracted JS.** `ProductImportService.php:85–105,229–243` updates the first match by name and category. An omitted stock value defaults to zero and status to draft. Brand and description can clear. `MinimumOrderQuantity.php:9–18` may then lose a legacy minimum. `admin/src/utils/productImport.js:4–46,53–55,154–169` includes an active sample product and omits SKU, colour and minimum from the headers. Its preview helper returned no issues for the sample or conflicting same-name rows.
- **Impact.** The live catalogue has identical names at different prices. A same-category collision could unpublish or misprice an existing design. The modal at `ProductImportModal.jsx:59–95` parses and uploads without that preview helper.
- **Recommendation.** Require stable design and option identifiers for updates. Treat ambiguous names as conflicts. Keep examples on a separate sheet, default new rows to draft and provide a dry-run diff with create, update, skip and conflict counts. Preserve absent columns and require explicit clearing.
- **Acceptance.** Rehearse two identical names with distinct SKUs, a price-only update, blank versus omitted values and duplicates across rows 50 and 51. Preserve stock, status, slug, minimum, colours and photos unless explicitly changed. A repeat import produces no changes and the example creates zero items.

**Answer (28 December 2026): done, live with update 55.** The file now has SKU and minimum order. A product is found by SKU, or by name and category only when no other product shares them; in doubt the row is left out with the reason. Missing columns and empty cells change nothing, the word `clear` empties a field. New rows are drafts. The person first sees how many products are new, changed, the same or refused, and nothing is saved before that. The same product twice in one file is found over the whole file. The example has its own sheet and is never imported. Colours are not in the file.

#### FB-067 — Historical receipts and refunds can move between periods

**Finance reporting · P1 · NEW** — Admin sales, returns and revenue reports · FB-002, FB-052

- **Evidence · Source.** `AdminReportController.php:14–29,41–50,75–110` uses order creation date and current paid status for sales, but latest update time for refunded orders. Subtracting seven days and including both end dates covers eight calendar dates. Freight paid separately lives on shipping quotes.
- **Impact.** Consider an order created 30 November, paid 1 December, refunded 5 December and edited in January. Looking back can remove the sale and move the refund into January. This is a synthetic accounting example. No actual accounts were reviewed.
- **Recommendation.** Separate sales cohorts from cash movements. Record immutable payment, refund and freight events with actual decision and settlement dates, currency, amounts and reconciliation status. Use one reporting time zone and half-open ranges of the stated length.
- **Acceptance.** Freeze the clock in EAT. Verify 7, 30 and 90 calendar dates and equally long prior periods. The example shows December receipt and refund exactly once in the cash view after the January edit. Freight and goods reconcile independently to the test ledger.

**Answer (28 December 2026): done, live with update 55.** Orders keep `paid_at` and `refunded_at`, written once. The sales report puts each payment and refund on its own day, shipping money stands apart, and 7, 30 and 90 days are exactly that long on the clock of the person who looks. Tested with the example of this finding. Older orders got the day from their history where there was one, else the nearest known day. Not done: separate lines per payment and a comparison with the bank statement.

### Cost comparison for FB-001 and FB-038

Recalculated the five Tanzania examples recorded by the development team in [MILESTONES.md at update 39](https://github.com/zayqu/Alladin/blob/377f49cb7df9c42596c81bb8e8e0874d8c707d2a/MILESTONES.md). Figures are USD for 20 pieces using the recorded route or lowest quoted amount. They are dated scenarios. The same route was not always available for both quantities. No supplier connection, quote or stock was independently verified here.

| Product | Goods | Freight | Combined | Per piece | Freight share | Unit change vs buying 1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Wedding decoration | 15.00 | 28.18 | 43.18 | 2.16 | 65.3% | −36.5% |
| Artificial flower | 18.80 | 40.13 | 58.93 | 2.95 | 68.1% | −29.7% |
| Chair cover | 41.40 | 268.79 | 310.19 | 15.51 | 86.7% | +44.9% |
| Tablecloth | 143.60 | 624.98 | 768.58 | 38.43 | 81.3% | +24.4% |
| Folding chair | 589.20 | 2,224.29 | 2,813.49 | 140.67 | 79.1% | −49.4% |

**Commercial decision.** A larger batch increased the unit cost in two examples. Obtain comparable prices for 1, the real minimum, a full carton and the proposed batch before accepting a price tier. The folding chair alone needs USD 140.6745 per piece for goods and the quoted freight if Alladin absorbs both. It is a different product from the chairs on the storefront. Do not use this figure as an Alladin retail price.

For a fair comparison record the same specification, packing count, carton dimensions and weight, origin collection, destination, insurance, customs and tax assumptions, handling, last mile, FX time and expected breakage. Record missing charges as unknown. Calculate the maximum affordable freight as expected net sales less goods, other variable costs and target contribution, all for the same batch. If the buyer pays freight separately, compare the buyer’s complete delivered cost and the merchant’s goods margin separately. Keep the owner-approved CJ draft path. No order, new provider or expenditure is authorized by this table.

## 11. Prioritized implementation backlog

**38 new entries** — 3 P0, 26 P1, 8 P2 and 1 P3. Of these, 27 are NEW, 10 BLOCKED and 1 DEFERRED. The previously queued FB-001 and its later evidence are separate. Priorities are a reviewer assessment of urgency. They do not approve new work.

**Decision for the active milestone.** Escalate the three financial P0s immediately to the owner and Finance. Keep admin design as the existing active milestone. Use its order and refund work to resolve the affected states. Preserve FIFO and the approved progression of device-side image search, sourcing evaluation including FB-001, store release and later operations. Place additional work at the corresponding gate or end of the queue. Keep outreach on hold until the owner approves a specific placement again.

| Priority and gate | Item IDs | Responsible function | Evidence to close |
| --- | --- | --- | --- |
| P0 · Funds and customer statements | FB-002, FB-003, FB-004 | Finance, API, checkout and app | Reconciled refund, truthful state matrix, fixed settlement amount and matching receipts |
| P1 · Access and payment assurance | FB-005, FB-034, FB-035, FB-036, FB-037 | Owner, Finance and platform | Approved methods, permission and release records, recovery evidence |
| P1 · Checkout and fulfilment | FB-006, FB-007, FB-008, FB-012, FB-014, FB-015, FB-016, FB-032 | Commerce and operations | Both shipping choices and purchase paths, reservation and delivery tests, issue and receipt recovery |
| P1 · Admin and storefront | FB-009, FB-010, FB-013, FB-017, FB-018, FB-019 | Catalogue, design and frontend | Eligible counts, effective settings, usable tablet flow and accessible forms |
| P1 · Reliability | FB-029, FB-033 | Frontend and platform | Partial failure isolation and verified capacity report |
| P1 · Discovery and growth | FB-021, FB-022, FB-025, FB-026, FB-027 | Web, store owner and growth | Crawl evidence, approved listings, measured funnel and a new publication decision |
| P2 · Iteration | FB-011, FB-020, FB-023, FB-024, FB-028, FB-030, FB-031, FB-038 | Content, engineering and buyer support | Search fixtures, UX parity, field data, customer evidence and comparable quotes |
| P3 · Only after delivery | FB-039 | Retention | Consented, commercially viable reorder evidence |

**Implementation response.** For each ID append date, decision, implementation commit, environment, test and result, remaining blocker and independent reviewer. Move to READY_FOR_REVIEW only with evidence. Keep unresolved or refuted observations and explain the decision. Keep customer details and transaction references private.

### Update 39 implementation order

Proposed sequence within the existing owner-approved milestones. P0s are escalations for immediate review. FB-045 concerns the next bulk replacement. It does not require taking down unrelated browsing. Finance retains the bank and historical refund decisions in FB-002–005.

| Sequence | Finding IDs | Owner | Proof to attach before review |
| --- | --- | --- | --- |
| 1 · Money and goods | FB-040–044 | Payments, Finance, fulfilment | Full screen and captured email for unknown, expired and paid. Zero unpriced lines, invalid dispatches or invented stock. |
| 2 · Preserve existing products | FB-045, FB-066 | Catalogue operations | Gallery and colour rollback, dry-run diff and a second import with no changes. |
| 3 · Customer decisions | FB-046–049, FB-054–055, FB-068 | Commerce, web, mobile | Reconciled prices, one order on retry, consent on changes, accurate quantity and connection recovery. |
| 4 · After payment | FB-050–053, FB-067 | Operations, support, Finance | Shortage notice, two separate money trails, line-specific cases, immutable period totals. |
| 5 · Before relying on estimates | FB-064–065 | Sourcing and Finance | Missing-rate and missing-cost fixtures, option-specific gallery, quote quantity and private cost record. |
| 6 · Release checks | FB-056–058, FB-063 | Design, web and QA | Accessible state cues, correct page identity through navigation and removal, regression suite running in CI. |
| 7 · Measured improvements | FB-059–062, FB-069 | Catalogue, performance, operations | Swahili results and no-result recovery, review failure isolation, phone search budget and measurable mail recovery. |

**Response format for each new ID.** Record date, decision, responsible owner, implementation commit, environment, exact fixture, expected and observed results, residual risk and independent retest. Until that evidence is appended, the status here remains NEW. Never copy customer or banking details into the response.

### Mobile incident prioritization

| Priority | Finding | Responsible owner | Evidence required |
| --- | --- | --- | --- |
| P0 | FB-070 | Hosting owner, Asura, API lead | Correlated incident evidence and verified multi-network recovery |
| P1 | FB-071, FB-029 | Mobile lead, QA | Error matrix and partial catalogue recovery on physical device |

### Worldwide publication and hosting follow-up

| Priority | ID | Responsible | Required proof |
| --- | --- | --- | --- |
| P0 | FB-070 | Hosting provider and platform | Correlated native request / hosting rule evidence and permanent recovery |
| P1 | FB-071 | App/API | Distinct connectivity and API errors, correct JSON contract |
| P1 | FB-072 | Product, app/web/API, content QA | Extensible locale registry, language parity checks and phased reviewed coverage |

### Confirmed server and deployment action order

| Priority | ID | Required action |
| --- | --- | --- |
| P0 | FB-070 | Hosting must correlate exact four zero-byte 403 timestamps with security/server records; correct verified rule and retest three affected networks. |
| P1 | FB-071, FB-029 | Separate 403 and other HTTP errors from offline detection, and recover fresh catalogue data independently. |
| P1 | FB-073 | Align server and client capabilities before release; verify all routes and migrations in staging. |

## 12. Verification results

**Audit window** — 26 December 2026 EAT. Normal browsing only on the public shop. The first connected browser showed a signed-in navigation state. Only public storefront pages were used there. The guest path used a separate signed-out browser. No real customer account pages, credentials or payment sessions were used.

| Verification | Observed result | Coverage boundary |
| --- | --- | --- |
| Browser layouts | Home observed at desktop width 1,366 px, phone override 390×844 and tablet 768×1,024. Dark home and light guest product reviewed. | Browser overrides do not establish physical device behavior. No native build, complete zoom pass or full screen-reader session. |
| Public links | Categories, Chairs, Shop, New arrivals, Brands, three products, cart, Privacy Policy v1, login, sign-up and recovery opened. Support and store targets were visible. | No WhatsApp, phone, reset or form submission. No claim all external links work in every market. |
| Guest shopping | 5 products → USD max 24 gives 2 → switch to TZS gives 0 → clear returns 5. `viti vya harusi` gives 0. `Oval` gives 4. Gold gives 1. Ascending TZS prices and Newest option verified. | Counts are a point-in-time sample. No assumptions about unpublished stock. |
| Quantity and cart | Oval Medallion, 6 gold + 4 silver = 10 and TZS 648,239. At 6 + 3 it requested one more and showed TZS 583,415. Empty cart offered Continue shopping. Guest checkout led to sign-in. | No live cart changes, registration, authenticated checkout, shipment, refund, payment or review submission. Populated-cart and post-login paths inspected in source only. |
| Figma | Master and Adaptive inventories, rendered Discover, selected journey layers and separate proposal verified. Confirmed four screen groups and text layers and reopened the named proposal. | Approved designs unchanged. Static revisions have no live payment actions or prototype wiring. Full component and device parity remains open. |
| CI | [Run 51999081420](https://github.com/zayqu/Alladin/actions/runs/51999081420) on `71ab953` reported success for PHP tests, web/admin lint and builds, and the release job. | Reviewed an existing run. No live release or mobile build by this audit. CI success does not establish payment settlement, production performance or security. |
| Isolated checks | Four existing `shared/storefrontCurrency.test.mjs` tests passed with Node in scratch. Separate offline checks reproduced the FB-003 display branches, FB-004 rate example and FB-019 contrast. Shipping parser returned 0 for blank, 12500 for `12,500`, 12000.5 for `12000,50` and null for `1,00,0`. | These are pure-function and formula checks. No rendered native integration test was performed. |
| SEO and growth | Browser-rendered crawler paths, app listings and market examples reviewed. No matching Search Console property seen. | No verified index totals, live field vitals, publication, contact or attributable acquisition. |
| Capacity and controls | Existing test coverage reviewed and isolated acceptance plan defined. | All six load levels unrun. No intrusive testing, vulnerability discovery, public testing upload or private production data use. |

**Minimum regression set for the development agent.** In isolated staging run the API suite (`cd api && php artisan test`), especially `ProductColorsTest`, `PaymentFallbackTest`, `OrderConfirmationMailTest`, `CustomerCancelOrderTest`, `OrderStatusManagementTest`, `OrderProblemTest`, `AdminPermissionTest` and `CartOwnershipTest`. Run `node --test shared/storefrontCurrency.test.mjs` from the repository root and the existing web/admin lint and build checks through the approved workflow. Add fixtures for the above acceptance criteria. Maintain mixed-colour minimum, guest merge, ownership, signed confirmations and correct fallback behavior. Use privacy-safe evidence and distinguish implementation, staging verification and released behavior.

### Follow-up independent verification — 27 December 2026 (EAT)

Reviewed [4b105e3](https://github.com/zayqu/Alladin/commit/4b105e37d1e224d62268cf35fc165c2a5cf51614), 14 commits after the original audit. The current milestone register and implementation notes report extensive progress. The following results independently check selected fixes. They do not change the owner's milestone order or authorize a campaign, test purchase or deployment.

| Issue | Independent result and environment | Disposition and remaining acceptance |
| --- | --- | --- |
| FB-002 | Source inspection: both refund paths use `RefundRecorder`, require a reference for a paid order and prevent a second recorded refund. The tests cover correction of an older unproven label. This is a record of an external refund, without a provider transfer or verification. | **Partial.** Finance must reconcile the earlier case privately and confirm that the reference represents the right order, amount and currency. Pending, partial and failed states remain open. Until the actual transfer is confirmed or the old status corrected, the earlier case is unresolved. |
| FB-003 | Ran the current shared `orderOutcome` code locally. Cancelled/unpaid now gives “Order cancelled”, and unchecked paid data gives “Order saved”. However a refunded/refunded receipt with `checked=false` still returns “Order refunded”, because the refund branch precedes the unchecked branch. The failed-payment fixture still returns “Order placed”. | **Partial.** Treat an unverified saved outcome as unresolved or explicitly last known, and keep stale or unproven refund labels separate from confirmed transfers. Add fixtures for unchecked refund, old refund awaiting evidence, declined/unknown and renewed confirmation. Verify recovery on web and a physical phone. |
| FB-004, FB-005 | Source review confirms exact TZS bank instructions and invoice/receipt formatting; the owner has decided bank transfer only for now. The notes still require confirmation of the beneficiary and account currency. PayPal and AzamPay activation remains deferred. | **Partial, owner-dependent.** Verify the bank destination privately, verify the enabled method in the real release and check the same fixed payable TZS total throughout a synthetic order and receipt. Preserve original settlement data. No real payment made. |
| FB-007 | Public Oval Medallion product test at TZS 64,824 each. Entered six gold and four silver, then left the field. The displayed subtotal was exactly TZS 648,240, matching 10 × 64,824 (previously 648,239). | **Live sample passes.** Full checkout, discount, settlement, refund and multi-currency acceptance remain untested. |
| FB-009 | Public search results: USD maximum 24 gave two chairs. Switched display currency to TZS. The displayed maximum converted to 68,236 and two chairs remained. | **Live sample passes.** The original regression is fixed for this scenario. Back/forward, min/max and missing-rate acceptance remain open. |
| FB-011 | Public search for `viti vya harusi` now returns five matching chairs (previously zero). | **Live sample passes.** Additional language, relevance and empty-result fixtures remain open. |
| FB-017, FB-018, FB-020 | Public homepage now has the event-chair proposition, minimum quantity, separate freight explanation and photo-search button. Product gallery controls have readable names and separate colour quantities. | **Partial live verification.** No phone/tablet layout, full keyboard/screen-reader or native regression pass this time. |
| FB-021, FB-022 | Public `robots.txt` displays crawl rules and references the sitemap. `sitemap.xml` displays valid XML with ten URLs including five products. Homepage title reflects event chairs. Oval Medallion page has its own title, description, canonical and Product/Offer and BreadcrumbList data with USD 22.80 and minimum 10. | **Live sample passes.** Remaining acceptance includes initial response and all indexed routes, raw status/headers, removal/republication, Google rich-result eligibility and validation of additional pages. |
| FB-023, FB-024 | Source includes canonical and missing-page tests. The latest milestone notes report the owner's Search Console property created and the sitemap submitted. | **Partial.** Search Console access and live URL Inspection/index coverage have not been independently verified. A submitted/read sitemap is not a ranking or indexing result. |
| FB-010, FB-015 | Public catalogue still has five visible chairs, including two “Open Oval Ring Chair” entries at different prices. Footer still shows Brands and privacy, with no terms/returns link. | **Open.** Resolve catalogue distinctions and publish the approved purchasing, shipping, returns and refund terms before outreach. |
| FB-006, FB-008, FB-012, FB-014, FB-016, FB-019, FB-029–032 | Implementation commits and tests are present. No isolated end-to-end authenticated purchase, inventory concurrency, mail delivery, full keyboard or measured performance retest here. | **Await independent acceptance.** Keep existing evidence and check each original acceptance criterion. |
| FB-001, FB-038 | Milestone and TODO now report a successful CJ connection and freight samples. Their chair example costs USD 589.20 for 20 units plus USD 2,224.29 shipping. | **Research progress, reported by developer.** The sample favors evaluating 1688 and a shipping agent before expanding CJ. No provider commitment, actual order, matched landed-price comparison or independent supplier connection test in this follow-up. |

**Verification details.** [GitHub run 52039374017](https://github.com/zayqu/Alladin/actions/runs/52039374017) succeeded for API, web/admin lint/build and release jobs. The API log reports 1,247 assertions, 3 passed tests and 158 warnings (the lines show truncated `file_get_contents` diagnostics). Investigate the complete warning message and rerun cleanly before describing the PHP suite as warning-free. Independently ran 14 tests from the pinned revision in scratch using Node: currency, price range, quantity help, order outcome, time, order help and media URL. All 14 passed. The three outcome fixtures described above were also evaluated separately. The current build workflow does not explicitly invoke the shared Node test suite. Add it to the approved CI verification and cover the additional outcome cases. No mobile build or production changes made by this review.

**Release decision.** The public fixes sampled above are a meaningful improvement. The three P0 items are not all closed by their source changes. Keep the campaign draft on hold until the owner-approved bank-transfer journey, the refund case, payment recovery and policy requirements have been verified. The prior staging load-test and security-assurance gaps remain. No customer acquisition or payment was attempted during this follow-up.

**Answer to the follow-up (27 December 2026, update 42).** This note was overwritten by a later save of ours and is put back unchanged; `PROJECT_NOTES.md` now says to compare with GitHub before saving.
- **FB-003:** done. A copy on the device that could not be checked is never called refunded, cancelled or paid; a failed payment says so. Fixtures added. A test on a real phone is still open.
- **FB-004, FB-005:** the customer can now send the bank receipt inside the order. It never marks an order paid; staff confirm it after looking in the bank account. The owner still has to check the account details.
- **CI:** the shared tests run on GitHub too. The warnings came from a missing `.env` file and are gone.
- **FB-002, earlier PayPal case:** the owner says it was from a day of testing (27 December), so no customer is waiting for money. Not checked in PayPal: whether real money moved in that test. The order still needs its PayPal reference, or to be set back to paid.
- **FB-010:** done. Three different chairs shared one name. Each has its own now: "Gold or Silver", the plain one, and "Curved Seat".
- **FB-015:** the returns page is built and editable in the admin. It is empty and hidden until the owner decides on `returns-policy-draft.md`.
- **FB-013:** done. "Pause new orders" (was Maintenance) stops new orders only and says so in the shop. "Show out of stock products" now hides them when off. The guest checkout switch is gone until that is built. Tests: `StoreSwitchesTest`.
- **Still open for us:** traffic report (FB-026), evidence for sign-in, permissions and payment safety (FB-034, FB-035).

### Update 39 reproduction record

**27 December 2026 EAT.** Public guest observations are independent of source version. The local suite and helpers came from [79c0b02](https://github.com/zayqu/Alladin/tree/79c0b02e1c8f0ff0287eadfa2d47e3c6cb3071c6). The source comparison to [377f49c](https://github.com/zayqu/Alladin/tree/377f49cb7df9c42596c81bb8e8e0874d8c707d2a) leaves those tested helpers unchanged. The new CJ calculation and its controller, tests, source record and implementation notes were reviewed separately at 377f49c. The development team restored the earlier verification and appended its update 42 response. Both remain above.

| Check | Result | Boundary |
| --- | --- | --- |
| Public signed-out Chrome | Two quantity defects, stale metadata on two related-product transitions and zero results for the longer Swahili query. A direct load restored the correct identity and quantity. | No cart change, sign-in, account creation, checkout, bank contact or public post. |
| Local JS | 11 test files, 25 reported checks, 23 passed, two spacing assertions failed. Same counts on both runs. The 14-check subset from the earlier review remains a subset. | Node v24.24.0, no native app build. Includes photo model, idle-session, stock, currency and order helpers. |
| [Update 39 CI](https://github.com/zayqu/Alladin/actions/runs/52041771128) | API, web, admin and release jobs succeeded. The API log reports 1,286 assertions, 162 warnings and three passed tests. The four sourcing cases have warnings. | The log truncates file-read messages. No root cause inferred. PHP was unavailable locally. Reviewed Laravel paths and tests are not fresh local PHP executions. |
| CJ day-to-day rules | Source forces draft, checks the selected option again and rejects the same active source product. Offline calculator returned no estimate for an empty route list, changed destination or changed quantity. | Tests use fixtures. No private supplier session, image copying, import or publication. FB-064 and FB-065 remain open. |
| Scale and release | No isolated target with verified egress controls, host limits, synthetic database and telemetry was available. All six stages in FB-033 remain unrun. | No capacity, device, field Core Web Vitals, Search Console coverage, bank settlement or security sign-off. |

#### Local regression checks

Run the following from the reviewed repository root in an isolated development checkout. It invokes JavaScript only. The final command counts numeric disagreements independently of the two spacing tests. The example rate is synthetic.

```sh
node --test --test-reporter=spec shared/*.test.mjs admin/src/utils/*.test.js mobile/src/utils/*.test.js
```

```sh
LC_ALL=C node --input-type=module <<'JS'
import { formatWithRates, lineAmount } from './shared/productPriceMath.js'
const usd = { code: 'USD', symbol: 'USD', decimal_places: 2, rate_to_tzs: 2600 }
let mismatches = 0
for (let x = 1; x <= 26000; x++) {
  const shown = Number(formatWithRates(x, 'TZS', usd, [usd]).slice(4))
  const total = lineAmount(x, 10, 'TZS', usd, [usd])
  if (Math.round(shown * 1000) !== Math.round(total * 100)) mismatches++
  if (x === 6955) console.log({ shown, total })
}
console.log({ mismatches })
JS
```

Observed **480 mismatches in 26,000 synthetic unit prices** for this one rate and quantity. USD 2.68 × 10 should equal USD 26.80, while the line helper returned 26.70. This is a deterministic boundary test. It does not measure the fraction of customer orders affected.

#### Acceptance fixtures for the development agent

| Fixture and starting state | What to exercise | Expected after correction |
| --- | --- | --- |
| Saved pending manual transfer, authenticated lookup unavailable | Render outcome and every secondary instruction together. Then repeat with an expired reservation and a renewed one. | An unknown status only asks the buyer to check. An expired reservation requires availability confirmation before any instruction to pay. |
| Transfer held until 08:15 UTC | At 08:14:59.999 the shared helper gave kept and at 08:15:00 it gave ended. Leave the screen open over that boundary and resume from background. | Refresh without another tap. Show the full local deadline, hide stale details and never send a delayed invoice for an expired hold. |
| Cart and direct purchase × Alladin and own agent × regular and mixed colour × TZS and USD | Use 16 synthetic journey combinations. Simulate a lost response after commit for each. Check totals, beneficiary version, quote, reservation, coupon use and side effects. | One order per decision. The buyer’s agent receives the China handover path only. Alladin freight follows an accepted, separately reconciled quote. This end-to-end matrix is proposed. |
| Two different design IDs, same title | Add two distinct items to a synthetic order. Report one missing and one damaged. | Each report is tied to the correct order line, includes a structured quantity and can be resolved independently. |
| CJ cover fixture | Selected cost USD 2.07, freight USD 268.79 for 20 to TZ. TZS 26,000 sale. Compare a TZS-only rate list with that list plus USD at 2,600. | The rate-complete calculation is 10 − (2.07 + 268.79 ÷ 20). The missing USD target must suppress the result. The existing calculation reproduced FB-064 using lines 52–59 of the admin page and the shared converter. |

**Dispatch model, executed offline.** A private in-memory SQLite fixture set processing and zero historical shipping fee. Crossed two goods states (pending, paid), two shortage states and four shipping choices (own agent, Alladin without quote, accepted, paid). The current predicate accepted eight of 16. Requiring paid goods and no shortage reduced that to two. The six differences are logical counterexamples. Their frequency or reachability in production is unknown. Verify both the dashboard and mutation paths in staging.

**Stock model, executed offline.** A ten-unit line followed the status predicates from `OrderStock::follow`. Processing → cancelled → refunded returned ten once, delivered → refunded returned zero, delivered → cancelled → refunded returned ten. The latter should return zero absent a physical return. This modeled the service branch without executing Laravel.

#### Photo search measurements

Used the repository’s actual `packPhotoCode` and `rankProducts` with 1,280-component synthetic vectors, one photo per ID and an exact match at ID 1. Each size had one warm-up and five timed calls. Byte counts use compact, uncompressed JSON with `product_id` and `code`. The first result was ID 1 at every size. Times cover ranking alone on this local Node runtime. They exclude model loading, image analysis, network, rendering and database work.

| Synthetic photos | JSON bytes | Median ms | Observed range ms |
| ---: | ---: | ---: | ---: |
| 100 | 173,804 | 16.7 | 14.6–18.0 |
| 1,000 | 1,738,905 | 191.1 | 164.0–213.1 |
| 5,000 | 8,698,905 | 1,031.4 | 854.2–1,045.2 |

To reproduce, use sequential product IDs starting at 1 and normalize each vector with `toLengthOne`. Start with seed 80, update with `(Math.imul(seed, 1664525) + 1013904223) >>> 0` and divide by 4,294,967,296 for each component. Use the first vector as the query. Real catalogue relevance and phone latency need their own tests. The fixture sizes count photos. No concurrent requests were generated.

**Commercial and release result.** Keep the draft unpublished until payment and policy issues are resolved and the owner approves a placement. No customer outcome is attributed to this work. No production load, supplier requests, security probes, paid activity, deployment or mobile build were performed.

### Verification on 28 December 2026

**Review target:** [9484a0a](https://github.com/zayqu/Alladin/tree/9484a0ab136c1bcfe12b6f9ed6ab4f29564e3dd6). [GitHub Actions run 52151476083](https://github.com/zayqu/Alladin/actions/runs/52151476083) passed. The production deployment revision remains unverified. The latest browser recheck was blocked by the workspace credit limit, so the previous day's public observations remain dated evidence.

| Finding or area | Current independent evidence | Status or required verification |
| --- | --- | --- |
| Bank payment / FB-003, FB-040 | `web/src/pages/shop/OrderConfirmPage.jsx:44–52,121–123,147–149` and shared order helpers still allow a pending manual transfer to show conflicting next steps after a failed lookup or expired hold. A submitted receipt now correctly shows receipt received and reconciliation pending. `PaymentProofController.php:39–60` keeps payment pending and extends only a still-valid initial hold. | Partial improvement. Test failed fetch, expired reservation, rejected proof and repeated payment in isolated staging. |
| FB-041 | `OrderMailer.php:149–151`, `OrderConfirmationMail.php:29` and email template lines 16,22–26,49 still infer paid wording from absence of instructions. | Open. Verify disabled gateway and delayed retry emails. |
| FB-042 | `CheckoutController.php:174,183–208,580–592,668` still permits a null price to become zero. New `QuoteRequests.php:59–65,160–183` rejects missing exchange rates and locks accepted TZS pricing. | Open for ordinary checkout. Add equivalent regression coverage. |
| FB-043–045 | `AdminDashboardController.php:139–150`, `ShippingQuotes.php:137–141`, `OrderAdminController.php:169–170` still lack the combined paid/allocated dispatch gate. `OrderStock.php:135–141` and the bulk gallery replacement path remain unchanged. | Open. Verify settlement and inventory exception matrix and gallery rollback before enabling operational use. |
| FB-050, FB-052 | Synthetic shortage fixture still promises packing, with shortage information removed in `CustomerController.php:159`. Delivered and paid fixture still promises shipping now. | Open. Verify consistent customer/agent state messages. |
| FB-054–055, FB-059 | `ProductDetailPage.jsx:72,86,344` still lacks a single-product quantity reset; mobile quantity parsing still strips non-digits. `SearchWords.php:25–42` still requires unmatched non-use terms; dictionary lacks jumla/wholesale. | Code risks remain. Recheck live controls after deployment identification. |
| FB-063 | API CI log: 217 PHP tests, 1,622 assertions, 33 shared JS checks passed, including receipt, quote and notification feature tests. Independent offline Node v24.24.0 run of shared/admin/mobile utility tests: 40/42 passed. `admin/src/utils/formatProductPrice.test.js:16,20` still fails due to non-breaking space versus ASCII space. CI currently runs only shared JS tests. | Open. Include all utility suites in CI and choose an explicit locale spacing contract. |
| FB-064–066 | Synthetic rerun found 480 rounding disagreements in 26,000 inputs. USD 2.68 displayed per unit can total USD 26.70 for 10. TZS 648239.10 can display as 648,239 versus bank amount 648,240. Missing CJ USD exchange rate can materially distort margin. | Open. Use one settlement amount and fail closed on missing rate. |
| FB-002, FB-004–005 | Developer's recorded answer identifies earlier order as a test. Private refund reconciliation, verified bank beneficiary and approved returns policy remain outstanding. | No verified actual customer loss or successful genuine transaction. |
| FB-025, acquisition and scalability | Developer reports mobile download banner removed and product naming improved. No latest independent live retest. No customer acquisition, publishing, real payments or load testing performed. | Retest UI and store release. Keep campaign draft. Capacity at 1,000 and 1,500 users remains unverified. |

The source review and offline fixtures used only authorized repository material. No mobile build, deployment, production infrastructure changes, payment submission, intrusive assessment or production load test was performed.

### Mobile incident verification and latest status — 28 December 2026 (EAT)

**Source target:** [d5e00fc](https://github.com/zayqu/Alladin/tree/d5e00fc82a5892c524cd7b7bafb9e67c7cac9f9c). At the time of this review, no new commit followed the previous audit commit on `maziku`. Thus no new source fixes to FB-040–069 were independently demonstrated. Live catalogue data can change independently of Git. [CI run 52236403043](https://github.com/zayqu/Alladin/actions/runs/52236403043) completed successfully for API, admin/web and release jobs. Its API log confirms 217 PHP tests and 1,622 assertions passed. The previous independent standalone JS result remains 40/42, pending a change and rerun.

| Issue(s) | Disposition based on independent evidence and remaining criteria |
| --- | --- |
| FB-070/071 | New owner screenshots plus source and offline tests. Public shop and API reached from connected browser; exact cause of current phone error remains unverified. Prior host blocks reported by developer. Urgent platform investigation and app error classification needed. |
| FB-010 | Partial. Live home now shows "Open Oval Ring Chair, Gold or Silver", and related recommendations show "Open Oval Ring Chair" separately. New CJ listing "Influencer-style Makeup Chair, Nordic Dining Chair" is public. Complete naming, specification, SKU and landed-cost review remains. Milestone notes separately say CJ has no Tanzania route for that item, so confirm own-agent fulfilment or draft decision. |
| FB-054 | Independently retested on live Oval Medallion Chair. Entering 10.5 in Gold becomes 105 pieces and TZS 6,738,060 (current live price TZS 64,172 per piece). No cart addition/order/payment. Bug still open. |
| FB-007/009/011/021/022 | Earlier live sample passes retained. Wider rounding (FB-046), wholesale search (FB-059), navigation metadata (FB-057/058) and full index coverage acceptance remain pending. |
| FB-017/018/020 | Homepage proposition, minimum, separate freight, named quantity controls and navigation remain visible. Full native, tablet and accessibility regression evidence pending. |
| FB-003/004/005/006/013/015/016 | Developer progress and previously verified source/test evidence retained: receipt upload, revised order outcomes, admin switches, shipping choice, reservation workflow, returns screen. Payment/messaging errors, dispatch, shipping amounts, finance reconciliation and policy publication remain pending. |
| FB-029 | Mobile portion reopened. HomeScreen still awaits both product and category requests in a single Promise.all, then awaits every selected category row in another Promise.all; extracted promise fixture with successful products and failed categories rejects the whole result. One metadata/row failure can retain stale content even if catalogue data succeeds. Split first page from secondary rows, use partial successful results, and show local errors. |
| FB-008/012/014/019/023/030–032 | Prior developer fixes and source/test evidence retained, independent end-to-end acceptance still outstanding. |
| FB-024–028, FB-033–039, FB-040–069 | Prior statuses and remaining blockers retained, including search/traffic measurement, security assurance, capacity, first genuine customer and the financial/catalogue P0s. No independent evidence of closure from a later branch commit. |

**Release constraint.** The observed phone error may be a hosting block, API deployment mismatch, a different API response, or network reachability failure. Do not label any one of these the proven current root cause until correlated logs are available. The preview/release profiles point to `https://api.daraja.co.tz`; true development configurations can use a LAN or loopback address. Verify actual installed app settings, runtime and channel; do not infer them from source. No real account or private message read and no changes made to the server, app, payment systems or campaign. Only normal public browsing and isolated JS fixtures were performed.

### Server investigation and proposed permanent correction — FB-070 / FB-071 (28 December 2026 EAT)

**Evidence from authorized support correspondence and public checks**

| Evidence | Finding |
| --- | --- |
| Asura ticket 471606, 27 December at 22:47 EAT | Provider reports no detected blocks for the two addresses it checked in CSF, CrowdSec and available web-server logs. Do not describe a firewall ban as established fact. |
| Asura response, 28 December at 09:08 EAT | Provider confirms investigation is ongoing, not resolved. |
| Owner's escalated ticket message, 28 December at 09:30 EAT | Reports bot-verification pages on the storefront and daraja.co.tz, plus resets and failures on three connections. Requests a narrowly scoped API interactive-challenge exception and identification of the rule. This is reported evidence, not an independent capture of a challenged API request. |
| Independent browser check today | GET on `https://api.daraja.co.tz/api/v1/getProductsPublic?per_page=1` returned a successful JSON catalogue payload. This verifies one browser route and time only. It neither reproduces an affected native request nor disproves intermittent challenges. |
| Direct hosting access attempt | The server's connected remote tool is offline. A read-only diagnostic and existing SSH access check from the connected Kali device timed out without a response from that device. The known cPanel login screen is reachable but an authenticated session was unavailable. Requested the owner sign into cPanel. A subsequent device-status check confirmed both the hosting connector and Kali access are offline, and no newer provider reply was found. No server logs, network identifiers, support-ticket login links or credentials are included here. |

**The leading actionable hypothesis:** an interactive anti-bot challenge or connection reset before a native API request reaches Laravel. The app sends `Accept: application/json` to `https://api.daraja.co.tz/api/v1/...` (`mobile/src/constants/config.js`, `mobile/src/api/http.js`). A browser challenge can respond with HTML, including HTTP 200, or interrupt the TLS connection. `fetchCatalogPage` expects a JSON products collection, treats other responses as invalid, and the Shop and Messages catch paths can present connection errors. A browser being able to load the API does not establish that the native request is treated the same way. This is a plausible causal path, not a confirmed provider rule or current phone HTTP status.

**Exact evidence required for RCA.** From each affected connection, preserve the installed app's version, runtime, channel and resolved API origin; UTC failure time, endpoint, HTTP status, sanitized response content type, duration, retry count, and any existing correlation/incident ID. On the affected phone, reproduce read-only public catalogue GET and have a permitted synthetic account reproduce the Messages GET in staging. Do not copy authorization headers, cookies, receipt or message payloads or personal data. Compare the same timestamps with cPanel Raw Access / Errors for the API virtual host, PHP/Laravel error logs, and provider-managed front-end TLS/WAF/bot-verification, CSF and CrowdSec records. The hosting team must supply its event/rule ID and whether the request reached the application. Where a log contains customer identifiers, analyze in place and retain only aggregate or redacted results. Compare the actual A/AAAA routing and certificate validity from affected routes. Check server-side route registration and relevant conversation migrations against the deployed version if Laravel received the request. Never enable verbose public debug mode.

| Native request result | Evidence and remedial owner |
| --- | --- |
| TLS reset, DNS error, connect timeout, no app log | Hosting/network owner traces DNS, IPv4/IPv6, TLS/SNI, edge connection handling and security events by time and request route. Fix the verified routing or narrow false-positive rule. |
| HTML challenge or unexpected HTML instead of JSON | Hosting must remove the interactive browser-verification requirement specifically for the intended API hostname/routes. Keep API authentication/authorization, server-side validation, abuse protection, rate limiting, resource limits and protections for all other traffic. Never disable the whole firewall or try to evade challenges from the app with spoofed identities, proxies, CAPTCHA automation or hard-coded challenge cookies. |
| JSON 401/403, 404, 429 or 5xx | API and application teams distinguish expired session, authorization denial, route/deployment mismatch, throttling, and app/database error. Use endpoint-specific logs and correct the relevant cause. Retry only idempotent reads with backoff and jitter, honor Retry-After, and return an appropriate JSON error. |
| JSON 200 with healthy product results | Check installed API URL, app runtime and cache; test independent categories and messages requests, and inspect failure classification (FB-071, FB-029). Successful catalogue results must display even if secondary categories fail. |

**Proposed provider change, subject to owner and provider approval:** configure the API virtual host to serve machine-readable responses without interactive HTML verification, while retaining non-interactive security protections. Use narrowly scoped host/path policy, distinct rate limits on public reads and authenticated or sensitive actions, consistent response content types and appropriate statuses. Maintain browser protections on the shop/admin and investigate erroneous challenges there separately. Apply through Asura's approved configuration process, document exact before/after rule and rollback method. Do not make changes from the audit role. There is already an active owner escalation, so avoid duplicate tickets.

**Acceptance:** normal public reads on all three reported connections must produce the expected JSON over valid HTTPS, and an unsigned customer endpoint must return its intended authorization response without challenge. An authorized synthetic Messages account must work in staging and the owner's phone app must recover after the approved production correction. Correlate at least one failed request to a specific rule or application fault, verify no unexpected HTML responses, confirm subsequent public checks at low frequency over 24 hours, and verify authentication and rate-limit controls remain effective in isolated staging. Document server/app versions, timestamps and before/after result. No production changes, credentials, real customer messages, intrusive tests or actual payments performed in this review.

### Authenticated server recheck — 28 December 2026 (EAT)

**Supersedes the earlier access blocker.** The owner authorized the redacted report and secure sign-in. Authenticated cPanel access was obtained; terminal commands were read-only, returning aggregated endpoint status counts and route names without copying customer data, credentials, addresses, or raw logs to GitHub.

| 28 Dec API SSL access-log filter | Total | Native-client-like (user-agent keyword heuristic) |
| --- | ---: | ---: |
| Conversations HTTP 200 | 6 | 2 |
| Conversations HTTP 204 | 4 | 0 |
| Conversations HTTP 401 | 1 | 0 |
| Conversations HTTP 403 | 4 | 4 |
| Products public HTTP 200 | 10 | 3 |
| Products public HTTP 204 | 1 | 0 |
| Categories public HTTP 200 | 4 | 3 |
| Categories public HTTP 204 | 1 | 0 |

These are counts from the current accessible log at inspection, including all request methods in the aggregate; they are not a complete historical incident count or proof of an individual user's identity. The four native-like HTTP 403 observations were specifically GETs to `/api/v1/customer/getConversations`. The log recorded each with zero response bytes. Their timestamps were 28 December 2026 at **08:56:16, 08:56:17 (twice), 08:56:20 EAT** (log timezone +0100 corresponds to 06:56:16–20 local server time, or 05:56:16–20 UTC). Native-like successful GETs were logged at 08:56:15 and 08:56:20 EAT with 1,140 bytes. Ask the provider to identify the security event/rule or other component that returned the empty 403 responses at these exact times, and explain the simultaneous successes. Do not infer a specific client identity from user-agent classification.

**Independent live checks from the host:** ordinary `Accept: application/json` requests without credentials to public catalogue and protected conversations returned HTTP 200 application/json (5,179 bytes, 0.323 s) and HTTP 401 application/json (30 bytes, 0.318 s) respectively. The deployed conversations route uses Sanctum authentication and its controller returns a JSON list. The existing Laravel log had zero entries dated 28 December and was last modified 27 December. The checked API .htaccess files had no matching deny, forbid, challenge, bot, ModSecurity or User-Agent directives. These checks do not exclude unlogged application authorization errors, server-level rules or other frontend infrastructure. Hosting-owned Apache/ModSecurity/LiteSpeed error/audit logs were not readable by the account, so no rule ID is confirmed. A subsequent account-level error-view navigation was unavailable. No access-control settings were changed.

**Revised diagnosis:** a server-side rejection of actual native-like Messages requests is proven, and the app's general connection error text is demonstrably misleading for those requests (FB-070/071). The source and recorded access behavior are consistent with a pre-application security/edge denial, but a 403 with an empty response alone cannot establish which layer generated it. Public product and category requests that reached the access log succeeded; the screenshot's Shop refresh failure may reflect other requests that timed out or failed before logging. Correlate failed native requests and server logs before making a specific assertion or broad firewall change. The current public API test from the host is healthy.

**Separate production release mismatch (FB-073):** live API route file lacked getNotices, getNoticeSettings, addQuoteRequest, sendPaymentProof, all present in the authorized repository branch. Retest on a version-aligned staging environment and do not use the presence of new app features as evidence of live backend readiness. The previously approved fix plan remains appropriate. Send no additional provider communications without authorization; the existing owner escalation remains active.


### Independent follow-up — 1 January 2027 (EAT), source baseline `0ea49af2856ee4ec503a2236a3e5a568370cfde4`

**This dated checkpoint supersedes conflicting earlier status summaries, not their historical evidence.** Owner approved this documentation-only update and states the hosting incident is resolved. No deployment, production setting change, mobile build, purchase, outreach, or intrusive test. Preserve the developer's responses and existing milestone sequence. Status here distinguishes verified source, observed production behavior, provider confirmation, developer reports, and untested hypotheses.

#### A. Hosting incident closure and regression watch — FB-070

- **Status: VERIFIED for the provider remediation; physical-device regression acceptance remains READY_FOR_REVIEW under FB-071/073.** Redacted support correspondence checked in Gmail: on 29 December the provider confirmed two empty HTTP 403 responses on the Conversations endpoint and later reported adjusting challenge sensitivity. At **01:34 EAT on 30 December** Asura confirmed interactive bot verification was disabled for the Alladin web and API hosts, and both returned full responses. The provider retained verification on other hosts; no broad security change is recommended. No private IP addresses, raw emails, ticket links or credentials are copied here. The exact historical rule ID was not supplied; do not claim that every individual denial was correlated to that rule.
- A separate previous chat documented normal storefront and API authentication responses after the correction. Owner confirms resolution. `MILESTONES.md` at the pinned commit additionally reports 145 phone requests on 31 December with zero refusals (developer-reported aggregate, not independently reread from logs). The independent 1 January browser recheck loaded the storefront and public product/category JSON. These support remediation. Do not continue to list a presumed active P0 hosting outage.
- Monitor unexpected 403s/HTML challenges and transport failures; reopen the incident only if a correlated regression appears. Physical Android/iOS on Wi-Fi and mobile data, fresh install and cached session: catalogue, refresh, sign-in and Messages must pass; record installed version/channel, request time, status and request correlation ID privately. Do not disable authentication, throttling or other safeguards. No new support messages sent.

#### B. Latest verification matrix (existing IDs)

| Finding | Independent disposition and evidence | Remaining acceptance |
| --- | --- | --- |
| FB-054 / 020 | VERIFIED for sampled live product page: entering `10.5` into Gold quantity on Oval Medallion Chair and leaving field retained 0 with whole-number warning; MOQ 10, per-colour quantities and shipping exclusion visible. | Real-device parity, other malformed and boundary inputs; no cart submission. |
| FB-017 / 006 | READY_FOR_REVIEW; live homepage shows chair/table category rows, MOQ and separate freight; product page states buyer chooses carrier. | Full tablet/phone viewport and both authenticated shipping journeys; attempted 390px viewport did not actually apply, no responsive pass claimed. |
| FB-021–024, 057–059 | READY_FOR_REVIEW; live product title, description, canonical URL and JSON-LD graph observed on Oval Medallion Chair; no structured-data validator or Search Console readback this pass. | Crawl/index status, real multilingual landing pages, sitemap validity, canonical on related navigation and removed products. Web search could not retrieve shop/robots/sitemap in this follow-up; this is a tool limitation, not a verified site outage. |
| FB-029 / 071 | IN_PROGRESS; typed error handling and retries present in source, but mobile partial product failures remain (FB-077/078 below). | A successful catalogue result survives secondary failures, distinct API/transport/auth states and physical-device recovery. |
| FB-040–045, 046–052, 053/055/056, 064–068 | READY_FOR_REVIEW where developer reports implemented and tests exist; independent financial/returns source findings below qualify acceptance. | Staging full checkout, all order states, late payment, actual amount, final refunds, concurrency, returns and stock; no real transaction. |
| FB-063 | VERIFIED at CI baseline: [workflow run 53106293593](https://github.com/zayqu/Alladin/actions/runs/53106293593), API job 164450124713, 270 PHP tests (3,280 assertions) and 61 JS tests passed, 0 failures; web/admin lint/build and release packaging jobs successful. CI packages artifacts, not a proof of deployment or native build. | Repeat current release tests; no additional workflow triggered manually. |
| FB-073 | READY_FOR_REVIEW; four previously missing routes present in `api/routes/api.php:144–158`; `ClientRoutesTest` passed. Developer reported update 44 deployed and update 57 live; update 58 was described as built/not live yet. | Exact deployed API/web/admin hashes, migration inventory and compatibility with old store app and V2; unsigned browser 500 observation below is distinct from prior host challenge. Dynamic route names skipped by static checker; runtime contract tests still needed. |
| FB-072 | IN_PROGRESS; live dropdown offers English, Kiswahili, French, Portuguese and Spanish; `shared/i18n/languages.js` registry and bundle tests exist, broader search dictionary covers selected terms in 13 languages. | Worldwide locale expansion, scripts, RTL, plural/interpolation, localized API errors/emails/product/terms, language-specific SEO. See expanded gate below. |
| FB-025 / 036 | READY_FOR_REVIEW for draft store metadata; public Google Play listing on 1 January is still old electronics/Tanzania/free-shipping copy, update date July 18 2026, and declares no data collected despite account/order flows. Source app version 1.1.0 (iOS build 26/Android versionCode 18 in app.json; remote build numbers may differ). | Publish only with owner's approval, reconcile actual privacy disclosures, verify store listing and installed runtime, old-client migration/website fallback, device tests. Apple listing current version not independently established. |
| FB-033 / 034–037 | BLOCKED for real load, configuration, dependency/recovery and full security sign-off; no staging endpoint or infrastructure telemetry furnished. | Isolated tests and measured evidence below. |
| FB-027/028 | BLOCKED; unpaid feedback invitation remains draft until payment issues resolved; no genuine user, paying customer or feedback independently acquired. | Owner authorizes specific launch/outreach after acceptance gates; no fake engagement. |

#### C. New independent findings (stable IDs; source links pinned by baseline above)

##### FB-074 — Goods payment confirmation lacks bank reconciliation

- **Category / priority / status:** Financial integrity; P0; NEW (source-confirmed missing mandatory fields, no production transaction).
- **Affected:** Admin order/payment confirmation. `api/app/Http/Controllers/OrderAdminController.php:176–246` validates payment status and optional refund reference, calls fulfillment/status update without requiring received amount, transfer reference or reconciliation. `api/app/Services/OrderPaymentFulfillmentService.php` marks payment completed, takes stock and queues receipt. Contrast `ShippingQuotes::markPaid`, which records received amount and rejects a short amount (its bank reference is still nullable).
- **Impact:** A staff mistake or ambiguous transfer can confirm insufficient, duplicate, wrong-order or unreceived funds; inventory/receipt consequences precede actual settlement. This is a release control gap, not evidence of missing money or unauthorized access.
- **Fix:** Reuse one bank reconciliation service for goods and freight; require actual received TZS and bank transaction reference, received date, staff identity, match to intended order/payment and confirmed bank evidence. Distinguish partial, overpaid, duplicate, unmatched and late funds; reserve stock and issue paid receipt only on verified settlement. Store immutable reconciliation events, audit corrections, redact private bank references from customer/public outputs. Zero-total coupon orders use explicit zero-payment path. Do not enable alternate payment methods against owner direction.
- **Acceptance (staging):** missing reference/amount, underpayment and reuse of same bank transfer across two orders refuse confirmation; overpayment enters an explicit reconciliation queue; exact receipt confirms once; partial receipts accumulate accurately without premature paid status; same event retry produces one payment/stock/email action; unrelated customer cannot read bank reference. Finance signs off before customer acquisition.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). Confirmed in the code. An order is paid only through `OrderMoney`: staff writes the whole amount in TZS, the bank's own reference and the day. Every transfer is a line in the new table `order_receipts` with the staff member, and one reference counts once in the whole shop, goods and shipping together, whatever spaces or signs it is typed with. The order number is refused as a reference. Money may come in parts: the order stays unpaid, the customer gets an email and sees what is missing, and cannot cancel or pay the full amount another way. Less money is enough only with a written reason. Too much money, or money for a cancelled order, waits on the dashboard ("Money to send back") until the return is written down. A wrong mark is taken back with its line kept. Staff who only ship can no longer mark money. Shipping money now needs a reference and a day too. An order paid in full by a coupon needs none, as before. The first version let staff write "part 2" for one transfer that paid two orders. That was wrong and is gone, see FB-106. Tests: `OrderMoneyTest` (9). Open: the owner tries it on a real transfer.

##### FB-075 — Payment retry and cancellation can race

- **Category / priority / status:** Order integrity; P1, escalate to P0 if staging proves invalid settlement; NEW, source-supported concurrency risk, not reproduced.
- **Affected:** `OrderPaymentController::pay/cancel` (23–78), `OrderStock::renew`, `OrderPaymentStarter::start`, and `OrderAdminController::updatePaymentStatus`. Eligibility read in pay is outside the later update; cancel locks the order, renew releases its transaction before starter resets statuses, and admin reads old state before its transaction. Checkout idempotency tests cover repeated order creation but do not alone demonstrate these competing state transitions.
- **Impact:** Stale requests can reopen or overwrite a recently cancelled or settled order; repeated gateway sessions are a separate risk when online methods are enabled.
- **Fix:** Serialize state transitions using a fresh locked/conditional order version and explicit transition rules; claim payment attempt before external handoff, reconcile provider events idempotently, and do not hold database locks across external calls. Preserve late genuine payments in a reconciliation state, not an automatic dispatch.
- **Acceptance:** MySQL staging with synchronized independent sessions for pay vs cancel, admin pay vs refund/cancel, two pay attempts and lost response; assert one legal final state, one financial event, correct stock, no duplicate email/session and no resurrection of terminal order. Execute with synthetic data only.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). Confirmed: the check stood outside the lock, and the payment start wrote `pending_payment` back. Now `pay`, `cancel` and the staff decide on the locked order; a payment page that opens after the order was cancelled or paid changes nothing. Money for a cancelled order is written down but never opens it or takes stock. Tested on MariaDB with 8 workers, 75 rounds each of: pay and cancel, one transfer on two orders, one transfer sent three times, staff pays while the customer cancels, two returns, one delivery received twice. 450 rounds, no wrong result and no server error. The first run found a database deadlock (one of two answers was a 500, the data was right); fixed before these rounds.

##### FB-076 — Admin returns bypass the line/quantity safeguards

- **Category / priority / status:** Returns and data integrity; P1; NEW, source-confirmed.
- **Affected:** `AdminReturnController::addReturn/updateReturn` (102–165+) accepts an existing order/product separately, permits product reassignment without tying it to an order line, and does not require return quantity; `OrderProblemController::report` validates purchased line, quantity and sums under order lock. `OrderProblemTest` covers customer paths, not parity with admin actions.
- **Impact:** Staff-entered reports may refer to products not purchased, collide with colour variants or duplicate returned pieces; unreliable refund and inventory records.
- **Fix:** Shared returns service for all channels, requiring immutable order-item identity, valid quantity, authorization, allowed transitions and audited correction. Preserve legacy ambiguous records as unresolved rather than silently mapping. A verified warehouse intake (condition, count, date, staff) credits sellable stock once; damaged stock goes to a separate location. Separate refund from physical return.
- **Acceptance:** two variants with same name, unrelated product, 0/excess quantity, duplicate and simultaneous customer/admin report, rejection/reopen, partial return and repeat intake. Total non-rejected quantity never exceeds purchased amount; no double stock credit or refund. Regression suite covers both surfaces.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). Confirmed. Customers and staff now use the same `OrderReturns`: a line of that order, a number of pieces, only after the goods left, and all returns of a line that were not refused are never more than was bought. Taking back a refusal checks again. The product of a return can no longer be changed. Every step stands in the history of the order, for staff only. Old returns without a line stay as they are and can be answered. Returned goods still never raise the stock by themselves: a person counts them. Tests: `ReturnsAndSuppliesTest`. Later, with a real warehouse: a place for damaged pieces.

##### FB-077 — One mobile homepage failure hides successful catalogue data (extends FB-029)

- **Category / priority / status:** App performance and conversion; P1; NEW / previously partially fixed in web only.
- **Affected:** `mobile/src/screens/HomeScreen.jsx:92–109`: all-products and categories share a Promise.all, then category rows use another Promise.all; any failed request hits a single catch and marks prior data saved. `mobile/src/api/catalog.js:27–38`: up to two 20-second requests; homepage retries after 10 seconds and lacks bounded backoff. Prior device screenshot is consistent with this behavior, but not proof that it caused that incident.
- **Fix:** Render first successful catalogue immediately; retain valid per-section results on failures; use independent result states and scoped retry, abort/dedupe superseded queries, bounded exponential backoff with jitter and Retry-After; local cache clearly dated, never used to authorize purchase. Skeletons on cold load and stable layout; no speculative infrastructure.
- **Acceptance:** deterministic synthetic tests for primary success/category failure, one row 503, offline cache, empty valid list, no cache, currency change mid-request, repeated refresh, timeout, 429 and reconnection. Successful rows stay usable, failure only affects its section and no duplicate in-flight request per key. Physical low-end Android slow-network trace with request counts and perceived loading; review existing web optimization without rewriting it.

**Answer (1 January 2027):** Done, tested, not live yet (update 58, next app version). Confirmed. On the Shop page of the app each part stands alone: the newest products show as soon as they are here, a category that fails says so in its own row with a button, and a row from before stays to look at, not to buy. A new try stops the old one. The app tries again after 10, 20, 40 seconds up to 5 minutes, not all phones at once, and waits as long as the server asks (`Retry-After`). Tests: `homeRows.test.js`, `connection.test.mjs`, and by hand with one category, the category list and everything failing. Open: a slow real phone.

##### FB-078 — API error contract is inconsistent and invalid payloads can still be treated as offline

- **Category / priority / status:** API/mobile compatibility; P1; NEW (observed public browser symptom and source gap, not active hosting outage).
- **Evidence:** on 1 January ordinary unsigned browser navigation to `/api/v1/customer/getConversations` and `/api/v1/customer/getNotices` displayed a generic 500 server error page; public catalogue and categories returned JSON. App sends Accept: application/json; this browser observation does not establish its status with those headers, nor authenticated failure. `api/bootstrap/app.php:27–36` guest redirect callback does not configure API-wide JSON exception rendering. `shared/connection.js` groups missing response as offline, generic 401/403/500 as server; mobile catalog throws an Error without response for invalid JSON shape; `http.js` already rejects HTML-like string payloads and handles matching-token 401.
- **Fix:** API-wide JSON error contract for /api paths independent of Accept, stable error codes and opaque correlation IDs; correct 401/session-expired, 403/denied, 404/405 route/version, 429/rate, 5xx/server, timeout, invalid/unknown payload distinctions. Do not conclude device internet is off from a failed transport probe. Return action-specific, translated copy and one retry at a time. Log only redacted diagnostics.
- **Acceptance:** low-rate unsigned GET with browser and JSON headers yields intended 401 JSON, not 500/challenge; auth with synthetic user yields expected list; missing endpoint 404, forbidden 403, throttle 429, 5xx and malformed/HTML 200 all classify correctly. No customer account or intrusive production test. Confirm actual server exception with read-only logs before claiming root cause.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). Cause found in the source: for a visit without `Accept: application/json` Laravel looks for a login page that we do not have, and that gives the 500. The app sends the header and got its 401. Now everything under `/api` answers with data, whoever asks: 401, 404, 405, 500 tested with the headers of a browser, and a 500 never shows its cause. An answer the app cannot read counts as our problem, never as the internet. Two places that showed a raw database message (starting a payment, a supplier order with a product without SKU) are fixed too. Not added: error codes and request numbers; nobody would read them today.

##### FB-079 — Database backup is not yet complete disaster recovery (extends FB-037)

- **Category / priority / status:** Recovery; P1; NEW, scope limitation confirmed. `DatabaseBackup::make/sql` exports database only; existing test checks database restoration and access, not media. Project notes report MariaDB 61-table restore and nightly cron; milestone explicitly excludes photos/customer files. Provider confirms plan's backups weekly, not daily.
- **Impact:** A full storage failure could restore order rows while losing product photos, receipts, customer attachments and handover evidence. Same-host copies alone cannot recover host loss.
- **Fix:** Preserve current encrypted DB backup; design coordinated encrypted independent backups of public/private media and required config/secrets via approved secure channel; no Google Drive per owner decision. Set provisional RPO 24h and RTO 4h subject to owner/infrastructure validation, retention, capacity and restore ownership. Use approved offline/off-host copy and verify checksum, manifest, permissions, key recovery and alert when stale.
- **Acceptance:** Restore synthetic DB + public/private media into isolated environment; compare counts, checksums, links, order balances and access permissions. Report elapsed time, data age, lost-file scenario and recovery runbook; confirm actual cron files and external monitoring privately before operational sign-off.

**Answer (1 January 2027):** Right, still open. The nightly backup holds the database only. Photos of products, receipts and files of customers are not in it, and the copy outside the server is not running yet. Waits for the owner: the weekly copy to his own computer or USB disk (he said no to Google Drive). Listed in `MILESTONES.md`.

##### FB-080 — Store disclosures and release migration must match the actual app (extends FB-025/036/073)

- **Category / priority / status:** Customer trust/privacy and release; P1; READY_FOR_REVIEW for source preparations, actual store update pending.
- **Evidence:** [Google Play](https://play.google.com/store/apps/details?id=com.alladinevents.app) still publicly presents old tech-focused/Tanzania/free-freight claims and no data collection as of 1 January, while existing app/account flows use account/contact/order information. `MILESTONES.md` reports prepared generalized store copy and data safety answers. Existing app source uses API and runtime 1.1.0.
- **Fix:** Compare real data inventory, purposes, sharing/retention, deletion, security and privacy policy to Google/Apple declarations; confirm legal/owner review, update general brand copy/screenshots, review localized store listings. Preserve no product-specific, country-specific or payment-method promises in enduring store text. Publish only after explicit owner release approval; old app fallback must explain why and link to working web, not accept an incorrect payment.
- **Acceptance:** Inspect both public listings, install approved artifact on actual Android+iOS, validate version, build/channel, login, old-version fallback, deep links, notifications, device permissions, account deletion and privacy terms; independently match declarations to actual behavior. No submission or signing changes in this audit.

**Answer (1 January 2027):** Prepared, waits for the owner. Texts in five languages, general on purpose, and data safety answers that fit what the app really keeps are in `store/google-play`. Nothing is sent before he says yes.

##### FB-081 — Worldwide localization must cover the customer decision, not only navigation (extends FB-072)

- **Category / priority / status:** International UX, content and SEO; P1; IN_PROGRESS.
- **Evidence:** five live UI choices; code registry and translations exist, developer notes product content remains English and search covers selected vocabulary in 13 languages. Explicitly selected locale should outrank any inferred country; `startLanguage` can favor non-English device preferences/time zone over an English primary device language when there is no saved choice, so test device precedence and provide persistent choice. No proof of RTL coverage or native linguistic review.
- **Fix:** owner requirement is worldwide language capability, not five or thirteen as a fixed limit. Data-driven BCP 47/CLDR registry, scalable searchable native-name picker, device and explicit choice, fallback per missing key, no hard-coded relationship between language, shipping destination or currency. Prioritize reviewed payment/returns/error translations; Arabic RTL, Chinese, Hindi, German, Russian, Turkish and other requested locales progressively. Support pluralization, locale-safe quantities, dates, currencies, addresses, fonts/script shaping, universal Unicode and translated catalogue, emails, support, SEO and legal content. Do not promise every language today or pay for translation without approval.
- **Acceptance:** parity check for keys/parameters, native review critical wording, fixtures for RTL/CJK/accents and varied locale/region switches, no truncation on phone/tablet/desktop, meaningful fallback, localized indexable URL/canonical/hreflang only for actually translated verified pages. Track locale completeness and untranslated content per release.

**Answer (1 January 2027):** Partly done (updates 57 and 58): five languages, also in emails, phone notifications and country names; currency and country do not depend on the language; the choice is one searchable list. `startLanguage` puts another language of the phone before English on purpose, because English is often only the factory setting; a choice of the customer always wins. Later: languages written from right to left, Chinese, translated product texts (costs money), and a native reader for the words about paying and returning.

##### FB-082 — Catalogue purchase readiness and operational growth

- **Category / priority / status:** Product merchandising, growth/operations; P2; QUEUED as evidence-backed improvements and hypotheses, not claimed defects where a feature is untested. Extends FB-010/015/026–028/038/039/065.
- **Evidence:** sample live Oval Medallion Chair showed name, USD 22.80, MOQ 10, colours, estimated delivery and in-stock label; description/specs did not establish dimensions, material, weight/packaging, stackability, assembly, verified load capacity or landed cost. Public competitor samples: Alibaba [gold chair listings](https://www.alibaba.com/countrysearch/CN/chair-gold_2.html) offered a gold event chair around USD 23.50, MOQ 10 and other differing MOQs; [local Jiji banquet chair](https://jiji.co.tz/temeke/furniture/banquet-chair-zpvQteRLrv5Wpc4Hv19gjPm0.html) advertised TZS 75,000. Non-identical products, unverified current stock, supplier terms or landed pricing. Do not claim a price advantage from this sample.
- **Fix:** verified supplier specs, front/back and variation photos (white background, original product), stable SKU identity and duplicate detection, MOQ/quantity-tier transparency and comparable landed-cost or clearly marked freight quote. Provide approved delivery, returns, warranty/damaged-goods and customs information for eligible destinations. Maintain owner-approved optional own shipping and bank transfer. Source buyer needs before adding comparison, quote/pro-forma download, saved lists, stock alerts, business purchasing accounts, volume tiers, repeat ordering, supplier performance/cost history, margin alerts, inventory movement reporting and financial exports. Use existing request/quote, wishlist, reviews and admin modules first; no duplicate feature. Prioritize actual buyer friction over decorative UI.
- **Acceptance:** 10 representative chairs/tables with verified supplier dimensions, materials, variants, weights, carton/MOQ, price and images; 3 like-for-like supplier quotes with taxes, freight/duties responsibility, lead times, warranty and commercial terms. No unverified load rating or free freight. Owner approves terms, then evaluate actual consented buyer feedback from event planners, venues, hotels and rentals; prospect outreach/campaign publication remains on hold. Measure product view → valid MOQ → registration → order → confirmed payment → delivery/repeat with redacted first-party events and genuine purchases only.

**Answer (1 January 2027):** Waits for facts from suppliers: size, material, weight, carton and load of each product. We do not invent them.

#### D. Prioritized next implementation gates (reconciled, no change to owner sequence)

| Order | Priority / IDs | Owner | Acceptance before closure |
| --- | --- | --- | --- |
| Immediate finance gate | P0 FB-074; FB-075 staging concurrency; prior FB-002–005/040–052 | Finance/API | Bank matched payment, truthful accounting/refund, no race or duplicate settlement; only synthetic tests. |
| Release blocker | P1 FB-073/078/077/071/080 | Platform/mobile/QA | Server version/route/schema compatibility; graceful partial load; real Android+iOS app, current store/privacy metadata; FB-070 watch only. |
| Fulfilment and recovery | P1 FB-076/079, FB-015/034–037 | Operations/security | Accurate line returns, stock/warehouse, media + database restore, permission/secret/security evidence. |
| Worldwide shop | P1 FB-072/081 and FB-006/015/021–024 | Product/content/SEO | Reviewed locale, destination-specific policies, truthful pricing and discovery, no invented commitments. |
| Service scale | P1 FB-029/031/032/033/069 | Platform/QA | Accessible staging and telemetry; isolated load at 50/100/250/500/1000/1500, P95/P99/failures/DB/CPU/RAM, checkout stability. Stop on errors >1% sustained, p95 >2s sustained for critical reads or resource saturation/unsafe side effects; calibrate thresholds before test. No live load. |
| Customer growth | P2 FB-082/038/039 and FB-026–028 | Owner/growth | No acquisition execution until explicit approval/payment readiness; measure genuine funnel and feedback. |

**Verification boundaries:** no authenticated cPanel inspection in 1 January pass (login required; direct device offline), no provider-owned log access, no real purchase/registered user, no authenticated customer data checked, no Figma revisions, no load/security intrusion, native build/OTA, campaign publication or deployment. Source findings rechecked against pinned commit and code paths; proposed acceptance tests were not executed against staging. The prior 270 PHP/61 JS pass was independently read from CI logs, not a fresh audit-run test suite. Keep developer reported release/restore/phone counts distinct. If deploy revision differs, repeat acceptance against deployed version. Use this appendix over stale historical incident statuses while preserving every earlier finding and response.


---

## Global commerce, operational automation and international expansion — independent audit, 1 January 2027 (EAT)

Scope: expanded owner brief (25 sections). Pinned read-only source: [9282fd6](https://github.com/zayqu/Alladin/tree/9282fd68fb139a6576eafe62cef986ca70fda69f) (feedback-only change; code at 0ea49af2856ee4ec503a2236a3e5a568370cfde4). The 82 existing IDs, historical evidence and milestone order remain authoritative. This supplement is the global-business index and proposal; no scope expansion is implementation authority. Evidence grades: V = directly observed/reproduced, C = inspected code/CI only, R = provider/owner/developer report, H = hypothesis or proposed design, U = not verified. Public provider descriptions are not commercial contracts. No genuine prospect outreach, purchases, accounts, payment, domain reservation, live load, deployment or production configuration changes. No private source/PII transmitted to research services.

### 1. Executive summary
**NOT READY for unrestricted international checkout.** Browsing global catalogue is not selling globally. A narrower supervised wholesale pilot can follow financial integrity, route, settlement, legal and supplier-validation gates. The recommended model is a merchant-led, order-backed cross-border store, starting with commercial event furniture, using hired consolidators and independent freight agents. Do not become a multi-seller marketplace, operate customer escrow, or own warehouses now. Remain the accountable merchant in legal/customer communications even if logistics are delegated. Global branding can be country-neutral without concealing mandatory identity/origin.

### 2. Current platform status
V1 website and native stores exist. V2 pinned source has country selector, currencies, product variants/MOQ, quote requests, manual proof, stock, suppliers, purchase orders, warehouses, shipping-agent offer and tracking flow, CJ draft imports, reporting and admin. Source is not a live contract or release. PROJECT_NOTES.md lines 12–13 and 188 retain bank transfer only and TZS settlement. The owner vision in line 30 is a general shop from China selling globally, not limited to events; begin niche and expand after repeatable economics.

### 3. Latest verified improvements
See 1 January verification in the existing register: 270 PHP and 61 JS tests passed on latest code, not newly rerun in this supplement. Public catalogue/home reachability and existing mobile cached product appearance are compatible with recovery. CJ authentication, search and draft import were reported working in updates 38–39; documented actual freight trial failed commercially for five products; not a full fulfillment integration. Existing shipping-agent workflow is a useful foundation rather than a reason to rebuild.

### 4. Resolved issues
Existing hosting incident FB-070: provider confirmation and developer's subsequent 145 native requests without refusal support recovery; preserve historic four 403s and distinction between provider-reported fix and independent physical-device sign-off. Do not reopen as a blanket outage without new evidence. Prior issue-by-issue status in existing feedback remains unchanged; do not change fixed/verified status based on proposals here.

### 5. Outstanding issues
First resolve FB-074 bank receipt amount/reference and FB-075 payment/cancel concurrency validation; FB-076 line-level returns, FB-078 API JSON error, FB-079 restore evidence, FB-080 app store release parity, FB-081 localization. Existing payment/dispatch/stock/SEO backlog remains. New IDs below distinguish code observations from proposed launch gates.

### 6. Regressions
No new live regression reproduced in this supplement. Prior unsigned Messages/Notices 500 is distinct from the resolved host firewall; compare FB-078, expected authenticated JSON contract and app version. No latest authenticated device/log replay or current cPanel access. Do not infer source fixes reached V1. Existing live vs branch parity issue FB-073 remains subject to release evidence.

### 7. Global sales readiness
Country dropdown accepts many countries (api/config/delivery.php, line 6 onward); not proof of available freight, address validation, tax, payment or return. Introduce per-country and per-SKU checkout capability matrix. Discovery may remain worldwide; checkout unavailable markets use non-binding quote request with clear expectations. One test order in staging must prove exact variant, MOQ, country/postcode, quote, tax responsibility, cleared payment, PO, partner handoff, tracking, partial shipment, delivery, refund and ledger reconciliation before activation. Release by country/lane, not one global switch.

### 8. International market barriers
The following is an initial launch sequence, not legal clearance. All route, PSP/KYB and returns gates remain U unless stated. Prices shown according to lawful currency rules; country of payment and destination can differ. Require HS classification and local licensed broker confirmation before quoting, and tax registration/product safety/consumer rules as applicable.

| Market | Candidate payment/display | Candidate logistics model | Main gate before sales | Order |
|---|---|---|---|---|
| Tanzania | TZS bank (approved), local PSP sandbox | China consolidator → Dar es Salaam, pickup/own agent | payment reference, local pricing law, TRA/TBS compliance, delivered price | 1 |
| Kenya | KES reference where lawful; international card/approved regional PSP | China→Mombasa/Nairobi or vetted regional route | local import/tax/standards and Kenyan broker, returns | 2 |
| Uganda | UGX reference; verified card | direct consolidation or regional transit | border and transit handling, local tax/returns | 2 |
| Rwanda | RWF reference; verified card | regional corridor or direct freight agent | customs/transit, delivery proof | 2 |
| South Africa | ZAR; card | China→port/approved inland agent | SARS import/consumer and product rules | 3 |
| Nigeria | NGN; card subject to FX/PSP | direct freight+broker | FX settlement, customs/product compliance | 4 |
| USA | USD; card | China→US importer/broker, regional return partner | current CBP tariffs/origin, state tax, product liability | 4 |
| Canada | CAD; card | China→Canadian broker | GST/HST/import and bilingual/label rules where applicable | 4 |
| UK | GBP; card | direct import/return partner | VAT/duty, consumer returns and importer responsibility | 4 |
| EU (country-by-country) | EUR/local; card | local importer/return consolidation | VAT/IOSS where eligible, GPSR, EPR, customs rules and language | 4 |
| UAE | AED; card | China→UAE freight partner | VAT/importer, labeling and returns | 3 |
| India | INR; card | direct import agent | import duties/GST, product standards and FX | 4 |
| China | CNY; local partner | domestic forwarding/pickup | domestic merchant/payment and tax rules | sourcing first |
| Australia | AUD; card | direct import/return partner | GST/import, product safety and consumer guarantees | 4 |

Priority is operational proximity and partner proof, not estimated country demand. Kenya/Uganda/Rwanda are candidate next markets, not confirmed served. Do not promise duty-free treatment because of EAC transit; eligibility depends on origin and exact classification. [PwC Tanzania customs tax summary](https://taxsummaries.pwc.com/tanzania/corporate/other-taxes) describes varying EAC duty bands; obtain binding classification/TRA advice before applying any rate. [UK government import guide](https://www.gov.uk/goods-sent-from-abroad/tax-and-duty) distinguishes VAT and duties. [EU Commission update](https://trade.ec.europa.eu/access-to-markets/en/news/eu-applies-eu3-customs-duty-item-low-value-e-commerce-consignments) describes temporary low-value import duty from July 2026; avoid stale de-minimis assumptions. Other market legal checks not completed; engage qualified advisors or official authority guidance per lane.

### 9. Business model and competitive positioning
Start as reseller/merchant of record for a restricted assortment, procure only against a validated order; partner handles physical cargo while Alladin owns customer promise and dispute resolution. For uncertain bespoke products use RFQ, not instant cart. Keep own-agent option; explain exact handover address, inspection and risk transfer. Financial model below shows why buying on demand reduces inventory but does not eliminate risk. Later consider supplier marketplace only if payouts, seller verification, liability and tax regime are approved.
- Amazon: learn structured fulfillment fees and customer promises, not owned warehouses (see [FBA fee guidance](https://sellercentral.amazon.com/gp/help/external/201411300)).
- Alibaba: use MOQ, tier prices, procurement specifications and contractual buyer protection; [Trade Assurance](https://helpcenter.alibaba.com/s/buyer/knowledge?categoryId=275875291&m_station=buyer&questionId=92572963d7b2496680fabbb2038ac60asgvpc278077001). Never claim Alladin offers escrow without regulated and approved arrangement.
- eBay: reconcile net proceeds, funds available/held and payout separately; [payment guide](https://www.ebay.com/help/selling/getting-paid/securing-payments?id=4814).
- AliExpress/Temu: benchmark clear delivery/returns/cart confidence; no verified margin or supplier access. Jiji/local importers: buyer can inspect locally and may obtain quicker delivery; compare same materials, diameter, ratings, MOQ, delivery and total cost. Earlier FB-082 has observable listings but no like-for-like landed benchmark.
- Offer: verified commercial-grade furniture, honest bulk quoting, variants and minimum quantity, transparent optional shipping, one point of support. No unsupported lowest-price or delivery-guarantee claims.

### 10. Third-party warehouse strategy
Start with a virtual network (not fake locations). Use one approved China consolidator at first, a backup, and only add regional returns/cross-dock when volume justifies. Partner selection: legal entity/ownership, location, insurance, inventory accountability, inspection, carton measurements, inbound barcode, photos, dispatch SLA, liability, damage claims, free-days and overage, return handling, export documentation, API/webhook/CSV, data privacy, cash terms and exit rights. Avoid rent/minimum volumes until quotes prove demand.
| Candidate (public capability) | Role | Verified limit / decision |
|---|---|---|
| [Silent Ocean Africa](https://www.silentoceanafrica.com/) | China consolidation, ocean/road/air, East Africa | advertises multiple China and African facilities; confirm exact contracting entity (including Tanzania), warehouse address, delivery lane, insurance, storage/handling fees and DDP obligations; quote required |
| [CJ fulfillment](https://cjdropshipping.com/fulfillmentservice) | sourcing/3PL for appropriate smaller products | advertises up to 90 days free storage under terms; unit size, handling, bulk MOQ, freight and actual eligibility unverified; earlier bulky freight uneconomic |
| [DHL Global Forwarding LCL](https://www.dhl.com/us-en/home/global-forwarding/products-and-solutions/ocean-freight/less-than-container-load.html) | LCL, approved warehouses and consolidation | verified advertised global service; named China/TZ warehouse, quote/API and minimum volume unverified |
| [Maersk LCL](https://www.maersk.com/transportation-services/ocean-transport/lcl) | pallet/crate consolidation, customs as agreed | published LCL model, not confirmed Alladin contract/route |
| Regional/overseas return partner | later, per supported market | no named contracted warehouse; screen local 3PL and customs broker after pilot |

Do NOT commit to any provider. Create a warehouse register extending existing code rather than duplicate system: type (supplier, consolidation, transit, returns), legal/operational address, verified status, contact, supported lanes, rates/expiry/currency, stock provenance, reference IDs, capacity, access scopes, insurance, SLA alerts; intake expected→received→QC hold→available→allocated→released→in transit; immutable movements with actual vs supplier-reported quantities. Partner cannot access other warehouse/customer records. Pay per use/quoted sale, scheduled invoice reconciliation. Use unique PO and carton IDs and photo evidence for shortages. Keep return-to-origin versus local disposal decision controlled. API integration only after credentials and contract approved; first CSV/manual structured events.

### 11. Shipping agent integrations
Current [ShippingAgents.php](api/app/Services/ShippingAgents.php) lines 22–98 supports ask/offer/choose after paid goods and closes competing jobs after shipping paid; lines 103–129 record received/place/delivered. Preserve. Product master requires item and package dimensions, gross weight, carton quantity, stackability and pallet restriction; quote by origin address, destination postal code, packaging, service, date, currency, validity, quantity and duty responsibility. Carrier chargeable weight=max(actual, volumetric by carrier factor); LCL W/M based on chargeable CBM/ton plus minima (never assume a divisor/rate); compare LCL, FCL, air, road, express, own shipping; include pickup, packing, inspection, storage, insurance, clearance, duties/taxes, remote area, final mile and exceptions. Quote must explicitly identify DAP/DDP/own agent responsibilities and validity; no route is not zero.
- First China→TZ agent RFQ: Silent Ocean and DHL, Maersk benchmark. Courier/express for light products only after actual quote. Use freight forwarder for furniture rather than parcel-only rates; CJ earlier quote shows why. Unknown fees, transit times, API access, claims terms: request only after owner approves contact. Backups by lane; no single vendor dependence.
- Auto quote eligible packages, manual quote for oversized, out-of-route and mixed-supplier shipments, show cost breakup and permit decline. Customer pays goods and optional freight separately per existing rules; no price increases after acceptance without new consent. Tracking normalizes events idempotently, source timestamp, location, ETA uncertainty, last refresh and exception queue. Never dispatch without intervention on damaged/missing cargo, payment or fraud exception.

### 12. Supplier and procurement management
Existing [AdminSupplierController.php](api/app/Http/Controllers/AdminSupplierController.php) lines 55–108 has company/contact/address/notes/active status; [AdminPurchaseOrderController.php](api/app/Http/Controllers/AdminPurchaseOrderController.php) lines 83–166 creates manual PO and TZS costs. Supplier register is not verified commercial onboarding. Add legal entity, verified factory/trader, supplier SKU/variant mapping, quote validity/currency/tiers and MOQ, material/certificates, packaging, stock update, lead time, QC returns SLA, bank beneficiary independently verified, scorecard (fill rate, defect rate, lead time, landed cost, dispute), substitute supplier approval and suspension. Do not auto select cheapest without quality/route. Bank details changes require out-of-band verification and dual control where possible.
- Alibaba Trade Assurance candidate for bulk at negotiated terms; 1688 Chinese domestic marketplace via approved sourcing/translation agent and independent QC, no assumption of universal API access. CJ for suitable low-MOQ/décor use, [developer docs](https://developers.cjdropshipping.com/en/summary/), [logistics](https://developers.cjdropshipping.com/en/api/api2/api/logistic.html), [webhooks](https://developers.cjdropshipping.com/en/api/start/webhook.html), [order sync](https://developers.cjdropshipping.com/en/api/start/Orders-Synchronization-Processing.html). Existing FB-001 limits and sourcing history unchanged. Direct verified suppliers preferred for repeat wholesale orders; no sourcing request sent. No unapproved scraping, copying images or automatic orders. Supplier portal scoped to own PO/line/packing/tracking; no buyer payment/address unless strictly necessary. Use CSV/email initially, verified API later.
- Workflow: RFQ→compare equivalent specs and landed costs→approved quote snapshot→cleared payment/reservation→split order per supplier/warehouse→draft PO→approve only within margin and cash caps→supplier acknowledges→receive/QC→partial or exception→consolidate→shipping choice & paid quote→handover→reconcile invoices and delivery→refund/claim if applicable.

### 13. End-to-end automation
Reuse existing order state and RBAC, transactional outbox, durable queue, idempotency keyed by order/line/version/provider, explicit state transitions, retry with backoff/dead-letter and reconciliation before external retry, audit logs and redacted correlation ID. No direct side effects in UI or AI. Payment status, settlement availability, PO status, cargo custody, shipping payment and return/refund are separate states; financial event immutable and reversed via compensating entries. Exception inbox with SLA, severity, owner, next action, aging, notifications and escalation; daily reconciliation reports, suspend affected lane/offer on timeout/FX/stock/price mismatch. Start automation of draft POs, alerts, quote expiry, internal status transitions, invoice drafts and tracking polling; exception approvals retained. Automated payouts only later with explicit caps, verified beneficiaries, account controls and separate approval. No promise of zero human judgment: QC, fraud/disputes, mismatch, customs changes and partner failures require people, even outsourced.

### 14. Payments and settlements
| Provider / approach | Capability evidence | Decision / unknown |
|---|---|---|
| Bank transfer | owner approved, exact TZS amount and manual proof in source | retain; fix FB-074/075 first, match cleared bank amount/date/ref/currency and reject replay or screenshot-only confirmation |
| [Pesapal TZ](https://www.pesapal.com/tz/business/faqs) | cards, mobile money, mobile banking; merchant agreement and documentation; withdrawal to registered-country bank | first evaluate existing relationship; require signed fees, supported international cards, TZS/USD lawful settlement, payout dates, reserves, dispute/refund and webhook/idempotency test |
| AzamPay | existing code switched off; sandbox/onboarding context from earlier review | do not enable. Confirm merchant KYB, card/country support, settlement bank/currency, signed fees, refunds/chargebacks; sandbox first; current public pricing/eligibility not independently established |
| [Flutterwave TZ pricing](https://flutterwave.com/tz/pricing) | public benchmark 4.8% cards, 2.5% local mobile money, excluding VAT; default local currency on international cards | evaluate as fallback only; actual contract, FX, bank settlement/reserve/chargeback unknown |
| [DPO TZ](https://dpogroup.com/online-payments/tanzania/) | advertises card/mobile money and multiple transaction currencies | candidate; settlement isn't same as acceptance, confirm eligible business and charges |
| [Stripe](https://stripe.com/global) | Tanzania not in supported merchant locations at research | not a direct Tanzania option; no artificial foreign registration |
| [PayPal merchant onboarding](https://developer.paypal.com/platforms/seller-onboarding) | lists Tanzania send-only for described marketplace onboarding | not verified receiving/checkout solution for this business; never enable based on country dropdown |
| [Payoneer Checkout](https://www.payoneer.com/checkout/) | product offered subject to eligibility | not proven locally eligible; do not confuse receiving-account service with customer checkout |

Use licensed acquirer/merchant account in Alladin legal name, pay out to verified business bank in Tanzania after actual settlement, reconcile gross order to fees, FX, reserve, refund, chargeback and net bank deposit. Suppliers/agents paid from cleared operating funds by approved bank/contract channels against matched PO/receipt/invoice; never route money through personal/unverified accounts. Customer funds are not a supplier payout instruction. Currency: preserve TZS base/settlement for current implementation. [Bank of Tanzania notice, 2 May 2025](https://bot.go.tz/Adverts/PressRelease/en/2025050221310087.pdf) requires domestic prices and payments in TZS subject to specified exceptions. USD can be an internal procurement/reference currency and for lawful cross-border contexts after tax/bank advice; do not display foreign currency for covered local transactions or migrate ledger base merely for brand neutrality. Separate presentment, settlement, reporting and supplier currencies with time-stamped FX and rounding. No actual FX account/merchant approval verified. Live payment/merchant terms must be confirmed before pilot.

### 15. Accounting and profitability
Order profitability: recognized revenue net of tax/discount/refund + logistics revenue - supplier cost converted at transaction rate - domestic/international cargo, QC/packing/storage, insurance, clearance/duties not recoverable, final mile, gateway/FX/chargeback/refund and warranty cost. Separate refundable taxes, liabilities, withheld reserve and actual cash from profit. Immutable double-entry subledger (order/invoice/credit note/PO/supplier invoice/partner bills/settlement/bank match; logical debit/credit balance, periods, actual vs projected, tax and FX gain/loss, export for accountant). No revenue recognition solely because a payment proof exists; accountant confirms policy. Reconcile daily; show overdue payables, receivables, margin by order/SKU/market, supplier variance and cash at risk. 
**Simulation only (USD internal reference; not quotes/orders).** Inputs: example supplier catalogue 140 CNY chair benchmark from owner-provided material, illustrative 600 CNY table and 100 CNY décor; assumed 7 CNY/USD, not live FX; assumed sale chair $22.80, table $90, décor $15; 4.8% benchmark gateway fee on full payment including separately charged freight; reserve 2% goods (not realized loss), FX cost 1% supplier, handling $0.50/chair/$2/table/combined $30 mixed. Freight $300 or $1000 sensitivity (not quotes), passed through at cost; own agent freight zero only in Alladin bill, buyer still pays agent independently. Excludes tax, fixed costs, actual domestic freight/QC/returns and finance; numbers optimistic. Capital proxy = supplier + handling + FX + reserve + freight before settlement, not full cash-flow plan.
| Scenario | Goods revenue | Supplier | Freight collected/spent | Gateway | Contribution after modeled reserve | Cash risk proxy |
|---|---:|---:|---:|---:|---:|---:|
| 10 chairs | 228.00 | 200.00 | 0.00 | 10.94 | 5.50 | 211.56 |
| 100 chairs | 2280.00 | 2000.00 | 0.00 | 109.44 | 54.96 | 2115.60 |
| 500 chairs | 11400.00 | 10000.00 | 0.00 | 547.20 | 274.80 | 10578.00 |
| 10 tables | 900.00 | 857.14 | 0.00 | 43.20 | -46.91 | 903.71 |
| Mixed (10 chairs,10 tables,10 décor) | 1278.00 | 1200.00 | 0.00 | 61.34 | -50.90 | 1267.56 |
| 10 chairs, Alladin logistics | 228.00 | 200.00 | 300.00 | 25.34 | -8.90 | 511.56 |
| 10 chairs, bulky air sensitivity | 228.00 | 200.00 | 1000.00 | 58.94 | -42.50 | 1211.56 |
Each table/mixed/Alladin-route case loses money under these assumptions. 10 chairs $5.50 contribution only 2.4% of sales; at $25 fixed monthly cost, at least 5 such orders (50 chairs) before omitted costs; at $100 fixed, at least 19 orders. For contribution target 15% of goods before omitted costs, chair price floor = (20 + 0.50 + 0.20) / (1 - .048 - .02 - .15) = $26.47, excluding tax/freight; use real quotes to adjust. 10% CNY cost rise reduces $5.50 by ~$20.20, making pilot unprofitable. Freight charged at cost through card gives negative margin; gross up for fees and verified handling (transparent). Do not borrow/commit orders until cash timing and cost verified. Limit first order to cash coverage including refund/dispute buffer; 100 and 500 need materially more working capital if provider payout delayed; avoid committing multiple overlapping orders. 
Pay after cleared settlement where supplier terms allow, negotiated deposits, milestone payments/inspection, transparent shipping quote. Hold a reserve separate from operating cash; avoid claims that customer prepayment eliminates capital requirements.

### 16. Administration and business control
Dashboard should show actionable exceptions rather than vanity counts: orders requiring payment match, expired quotes, pending PO approval, shortage/QC hold, shipment delay, refund due, unmatched settlements, low contribution, liquidity, aging and partner scorecards. Existing admin roles and logs reuse; scoped supplier/warehouse/agent accounts, no unrestricted admin; approval limits for payment adjustments, PO, refunds and partner bank change; immutable logs, accessible bulk actions preflight, undo or compensating entry. Export accounting/PO/stock and support handover. Keep supplier PII out of customer UI. One founder can operate capped pilot with outsourced freight/QC plus accountant; no evidence for headcount forecast. Add ops/support when exception backlog exceeds agreed SLA, finance reviewer when reconciliation cannot be daily; later engineering/on-call and compliance coverage. Do not automate high-risk approvals just to avoid staffing.

### 17. Customer experience
Preserve guest browsing, own-agent option, localized delivery details, exact MOQ/variant/price, truthful stock and fresh quote. Before paying customers need clear product specs, seller identity, total goods vs shipping, estimated timeline, tax/import responsibility, payment/refund, origin/handover location, support and order tracking. Cart show bundled orders by supplier ETA if applicable; expose mixed fulfillment before commitment; pay only once, retry with stable payment identity. Self-service cancellation where feasible, case reference, return label/partner where offered, pro forma invoice and B2B reorder. Do not claim free shipping or guaranteed date until quote. Accessibility and mobile testing existing FB-017–020 and FB-071/081; localized error states. No fake reviews or trust icons.

### 18. Product catalogue
Focus verified hero images front/back, color variants original supplier rights, white backgrounds, standard taxonomy/known names, no duplicate SKUs; catalogue bulk verified MOQ 10 when applicable; exact dimensions/use/stacking/load test/cleaning/warranty and packaging. Supplier costs and quotes private, public tier price and delivery terms. Track listing quality completeness, stock freshness, quote expiry and return reason; disable checkout for missing essential route/pack/cost data (keep RFQ). Current FB-082 evidence and photo workflow remain. A general shop can scale taxonomy without adding categories until viable sourcing and compliance. No invented specs or automated publish.

### 19. UI/UX and Figma
Reuse existing Alladin 2.0/Adaptive customer app and admin review in previous register and PROJECT_NOTES lines 54,63; new designs proposed on separate page/file only after owner approval. No new Figma edit in this pass. Design variants: country/language picker, only available markets, quote cost breakdown, timeline, own-agent handover, partial fulfillment/shortage, fee/FX disclosure, supplier onboarding, warehouse check-in QC, exception inbox, reconciliation and return line states. Test 320/390px mobile, tablet, desktop, keyboard and screen reader, RTL/mixed scripts, long strings and text scale; gold contrast, light/dark error semantics. No fake "offline" for server error. Prioritize task completion and measurable error recovery, not a visual clone of another marketplace.

### 20. Security
Existing FB-034–037/070/074–079. Proposed partner extensions require least privilege, MFA, short-lived scoped tokens, key rotation, signed/replay-safe callbacks, allowlisted outbound provider URLs, encrypted private docs, PII-minimization, redacted logs, retention, deletion, audit and backup/restore. Separate production/staging. Test invalid amount/currency, duplicate/out-of-order callbacks, tenant scopes, malicious CSV, fraud and beneficiary change using synthetic accounts only. Never send customer addresses to AI or partner until contract and necessity. Maintain OWASP ASVS/MASVS gate; no intrusive test conducted. No public hacking platforms.

### 21. Performance and scalability
Existing FB-029–033 and staging protocol remain. [queue.php](api/config/queue.php) line 16 defaults database queue; does not show live worker or throughput. Keep monolith until measured bottleneck; optimize catalogue image variants/CDN/cache, index/paginate, avoid N+1, queue emails/provider jobs, stale-while-revalidate with clear expiry, backpressure and separate external integration timeouts, worker health and failed-job metrics. Start no-cost measurements in isolated staging; 50→100→250→500→1000→1500 concurrent synthetic users only with authorization, budgets, monitoring, thresholds and no external calls; record p95/p99/errors, DB, CPU/RAM and queue lag. Stop for data integrity errors, repeated 5xx or >1% errors, p95>2s sustained, CPU>85%/memory pressure or infrastructure alarm (final thresholds to agree). Current capacity unknown; no 1000-user claim. Mobile weak signal/captive portal, retry, stale price and server error states; Android/iOS physical device proof before release.

### 22. SEO and customer acquisition
Existing FB-021–028 remain. Site crawl/metadata/canonical/sitemap/product schema, correct currency/availability, index only meaningful locales, hreflang if fully translated, localized category/editorial pages where demand validated. B2B keyword hypotheses: wholesale banquet chairs, stackable event chairs, Chiavari chairs bulk, folding banquet tables, wedding furniture supplier, Tanzania event equipment, Kenya event furniture; no volume/ranking claim. Proposed titles: "Wholesale Event Chairs | Alladin" / "Banquet Tables in Bulk | Alladin"; descriptions: "Compare commercial event furniture, quantities and colour options. Request a delivery quote or arrange your own shipping." Do not promise unverified timelines. Search Console/GA4 if authorized; measure index coverage and funnel events without personal identifiers. First customer experiment remains draft: 10 opt-in event planner/rental/hotel interviews, show exact price/MOQ/lane and ask for real quote intent, consent feedback; after approved launch one real registration and paid/fulfilled order, track 7/14/30-day conversion/complaints/contribution. No outreach/publishing or customer acquisition verified. Keep user instruction to hold marketing until payment resolved.

### 23. AI integration
Low-cost rule-based automation first. AI only for draft translation/descriptions, classification/duplicate hints, RFQ summary, support response draft, anomaly triage and demand suggestions. Human verifies supplier specs, translation, costs, customs and sensitive decisions. Do not allow model to make payments, commit POs, disclose private data, invent customer reviews/specifications, override pricing or issue refunds. Use facts from current records, audit each suggestion, evaluate on small gold set, fallback with no AI, configurable cost cap. No external calls or additional spending authorized.

### 24. Domain and global rebranding
Current alladinevents.com is product-category-specific; a neutral name may improve breadth but no proven conversion gain. Preserve Alladin brand and existing domain until real clearance; UX globally neutral, legal seller/origin/ship-from transparent. Candidate ideas (availability, premium status, trademark and handle U): AlladinMarket.com*, AlladinTrade.com*, ShopAlladin.com*, AlladinDirect.com*, AlladinGlobal.com*, AlladinHub.com, AlladinCart.com, AlladinMart.com, AlladinShop.com, AlladinB2B.com, GetAlladin.com, AlladinWorld.com, AlladinSource.com, AlladinGoods.com, AlladinCommerce.com. *shortlist ranked in listed order: general marketplace meaning; B2B clarity; retail/action; direct sourcing; breadth. Candidate ranking is recommendation, not clearance. ICANN [RDAP lookup](https://lookup.icann.org/) and [WIPO Global Brand Database](https://www.wipo.int/en/web/global-brand-database/index) verified as tools; individual registration/availability and confusingly similar ALLADIN/ALADDIN marks not verified, no purchase. Obtain retail renewal/transfer, premium and privacy pricing for each; [registrar comparison](https://porkbun.com/about/domain-cost-calculator) illustrates how first-year promotions differ from renewals, [registry price notice](https://itp.cdn.icann.org/en/files/correspondence/stewart-to-lindqvist-23-04-2026-en.pdf) verify exact registry and retail pricing at decision. Preliminary budget assumption $12–30/year non-premium only, quote unknown. Check local and relevant international trademarks in appropriate retail, software and goods classes, company/domain records and social usernames. Avoid any implication of affiliation with known names; legal check required before selection. If approved, map all URLs 301, canonicals, sitemap, Search Console change, DNS/TLS/email SPF/DKIM/DMARC, OAuth/callbacks, API endpoints, deep links/store URLs, tracking, old domain redirects and monitoring. Maintain old API compatibility; domain migration not authorized and not a launch blocker.

### 25. International compliance
Country-neutral design does not permit hiding legally required business location, product origin, ship-from, tax registration or importer identity. Require legal entity/merchant identity, invoices, privacy/consent/retention, accessibility, consumer returns/warranty, sanctions/restricted destinations and goods screening, verified HS code, declared value and origin, safety/standards/supplier traceability, insurance, delivery risk and customs/tax responsibility. No blanket duty rates or legal clearance. For EU see Commission import update above, verify GPSR/EPR and IOSS eligibility with advisor; UK HMRC import rules; each country matrix requires official authority checks. Counsel/accountant/broker confirms domestic vs export currency regime, taxes, importer of record, data flows and returns before allowing payments. No regulated escrow or multi-seller fund distribution without appropriate authorization.

### 26. Minimum-cost operating plan
Illustrative incremental monthly fixed budgets, not provider quotes or spending authority; existing hosting capacity unknown. A research/draft $0–15 (existing hosting, no stock/no fees until real sale); B capped pilot $25–100 (monitoring, bookkeeping/support allowance); C growth $150–600 (operations support, infrastructure/monitoring, reserve administration); D scale $1,000–5,000+ (staff, redundancy, compliance/support), depends on volume and market. Payment fees, FX, samples/QC, transport, clearance, claims/refunds, taxes, insurance and working capital per order are unavoidable if applicable, not included in fixed budget. Domain optional later, no paid subscription required now. At modeled $5.50/10 chair order, $25/100/600 fixed needs 5/19/110 orders per month before omitted expenses; never treat as forecast. Cap pilot by cash, not traffic. Zero extra spending now: source audit, draft designs/localization, staging synthetic financial tests within existing capacity, free public research, quote templates, catalogue QC, consent-based acquisition plan. Real global operations cannot be guaranteed free.

### 27. Partnership research / RFQ checklist
No contacts made. Send only after owner approval: request 10/100/500 identical chairs and 10 tables, carton dimensions and actual weights, supplier ex-works vs delivered China warehouse prices, MOQ and price tier, sample/QC, stock lead times, payment and refund terms, insurance/damage terms, destination port/postcode, import/export responsibilities and itemized all-in LCL/air/own-agent cost, free storage days/overage, API/CSV/events and data terms. Compare same specs, route and Incoterms; signed quotes valid through acceptance; rate providers on cost (30%), reliability (25%), quality/claims (20%), cash terms (15%), API/visibility (10%); no score until real evidence. Do not infer all providers serve all destinations. References above retrieved 1 January 2027 EAT, public material subject to change.

### 28. Prioritized implementation backlog — new permanent issues
Each entry below last checked 1 January 2027 EAT. Effort is illustrative engineering person-days (PD), excludes review, commercial/legal work and actual hosting/partner fees; no cost authorized. Existing milestones retain order except confirmed P0 escalation. Review code again at implementation.

#### FB-083 — Purchase-order lifecycle accepts inconsistent receipt state
- Category / component / affected platform: procurement and stock integrity; admin API, [AdminPurchaseOrderController.php](api/app/Http/Controllers/AdminPurchaseOrderController.php) lines 83–166, 167–244. **P1 / NEW, C**. Potential P0 if stock/payment effects reproduced. 
- Evidence/root cause: creation input accepts draft/ordered/partial/received/cancelled while every new PO line initializes quantity_received=0; status may be received even with zero pieces. Draft edit path also accepts statuses; line cost is TZS float and tax initialized zero. Exact UI availability and downstream stock effect not tested. 
- Impact: contradictory records, inaccurate inventory, payable and margin, risk of procurement paid/stock promised before verified receipt. 
- Fix: explicit allowed state transitions, create only draft, order via approved PO, receipt per SKU/variant/warehouse and movement ledger with transactional quantity ceilings; derive partial/received from actual line receipts, validate active supplier/warehouse, require currency quote and tax treatment. Cancel residual only with audit state.
- Dependencies/effort/cost: stock/returns FB-016/076 and payment; 4–8 PD, partner/implementation costs unknown.
- Acceptance/verification: staging API tests create received/cancelled reject; two partial receipts sum exact quantity, duplicate receipt idempotent, excess rejected, concurrent receipt and cancelled PO reject, correct movement and PO status, unchanged existing stock. No production attempt. Implementation response pending.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). Confirmed, and worse than written: after "ordered" nothing could be received at all. Now an order starts as draft or ordered, only with a supplier and warehouse in use. "What arrived" counts pieces per product, never more than ordered, and the same delivery sent twice counts once. Partial and received follow from that count. Staff says each time if the pieces go into the stock of the shop; the warehouse of the order counts them always. "Nothing more comes" closes the rest. Orders of which pieces arrived cannot be deleted. Found on the way: a product without SKU could not be ordered; fixed. Tests: `ReturnsAndSuppliesTest`. Later: cost in another currency, tax.

#### FB-084 — Country availability is not fulfillment eligibility
- Category/platform/component: international checkout, web/mobile/admin/API, [delivery.php](api/config/delivery.php), [DeliveryDetails.php](api/app/Support/DeliveryDetails.php); **P1 / NEW, C/H**.
- Evidence: country list includes AU/others without proving service. Market table above; genuine international checkout/return not verified. Root cause hypothesis: country metadata separate from merchant/route/product eligibility.
- Impact: unfulfillable order, unpredictable duty, chargeback and lost trust.
- Fix: market/route eligibility registry, currency/tax/receipt/returns gates, per product package, restrictions, supported address fields, quote-only fail closed; versions and expiry.
- Dependencies/effort/cost: partner contracts, compliance FB-091, payment FB-074/090; 5–10 PD, legal/quote costs unknown.
- Acceptance: unsupported market/product cannot pay; supported synthetic lane passes checkout→PO→delivery→return; change lane after quote forces requote, own-agent handoff works, split order discloses, no zero freight on absent route. Verify staging integration + legal signoff, no activation. Pending.

**Answer (1 January 2027):** Needs a decision of the owner, nothing built. Today goods are paid first and shipping is priced after packing, so somebody in a country without a route can pay before we know the shipping price. The own agent is always possible. Simplest step: a list in the admin of countries where Alladin ships itself; elsewhere only "my own agent" or a price request.

#### FB-085 — Third-party warehouse custody and real inventory
- Category/platform/component: warehouse admin/API/partner portal, [AdminWarehouseController.php](api/app/Http/Controllers/AdminWarehouseController.php) lines 68–132,151–208; **P1 / NEW, C/H**.
- Evidence: inspected controller accepts identifiers, address, active and stock interface; partner contract/warehouse capability, intake/QC workflow and custody not established here. 
- Impact: stock mismatch, stolen/damaged goods, hidden storage/dispatch costs. Fix: virtual warehouse register and custody ledger section 10; expected/inbound/hold/allocated/released, carton scan, QC, damage evidence, permissions, quote rates. Keep current inventory functionality.
- Dependencies/effort/cost: FB-083, supplier & partner signed agreement, 6–12 PD; storage/handling per actual quote only.
- Acceptance: simulated partner sees only own location, partial cartons and damaged line quarantine, duplicate scan no extra stock, reconciliation opening+movements=closing, matched PO, aging alert and partner exit export. No live warehouse contract. Pending.

**Answer (1 January 2027):** Later, when the owner has a contract with a warehouse. Receiving by count (FB-083) is the first part of it.

#### FB-086 — Quote engine must preserve landed-cost confidence
- Category/platform/component: product/checkout/shipping admin/agent API; [ShippingAgents.php](api/app/Services/ShippingAgents.php) lines 22–98 and existing FB-001 trial; **P1 / NEW, V/C/H**.
- Evidence: current paid-goods workflow asks agents, offers chosen, shipping paid; CJ trial observed no route represented in supplier UI as $0 and 5 freight estimates > goods; no independently verified current multi-carrier tariff. 
- Impact: shipping loss/chargeback, customers unaware total. Fix: package fields, quote options/itemized cost and expiry, Incoterm and estimated duty, failure/unknown explicit, opaque agent credentials, quote history, rate limits, retry. Shipping optional and own-agent preserved; require freight-cost confidence before automatic paid order.
- Dependencies/effort/cost: FB-084/085 and partner quotes, 5–12 PD; no integration fee known.
- Acceptance: synthetic bulky/10/100/500, two agents, no route, dim weight, expired/change address, ownership, mixed supplier and double callback; no quote implies RFQ, never free; total and margin reconcile; no carrier production request. Pending.

**Answer (1 January 2027):** Later. Today a person gives the shipping price, with prices of agents next to it. Sizes and weights of cartons must come first (FB-082).

#### FB-087 — Supplier qualification and SKU/contract lifecycle
- Category/platform/component: sourcing and supplier admin/portal; [AdminSupplierController.php](api/app/Http/Controllers/AdminSupplierController.php) 55–108, FB-001; **P1 / NEW, C/H**.
- Evidence: basic supplier fields inspected, CJ draft lookup not actual purchase/sync; qualification, ownership, QA and two comparable contracts unproven.
- Impact: counterfeit/mismatched products, late delivery, price drift and fraud. Fix: approved supplier+SKU variant mapping, tier quote/expiry, lead time, evidence, inspection, bank-change controls, scorecard/backup, scoped portal, draft-only import.
- Dependencies/effort/cost: catalogue FB-082, terms/QC; 5–10 PD, sample/inspection quote unknown. Acceptance: unverified supplier cannot receive real PO, stale quote requires approval, duplicate variant blocked, incorrect cert/stock/price flags, portal isolation, no automatic product publish. Synthetic integration. Pending.

**Answer (1 January 2027):** Later. Waits for real suppliers.

#### FB-088 — Order-to-PO routing and external operation idempotency
- Category/platform/component: automation/order/admin API, [OrderPaymentFulfillmentService.php](api/app/Services/OrderPaymentFulfillmentService.php), [AdminPurchaseOrderController.php](api/app/Http/Controllers/AdminPurchaseOrderController.php); **P1 / NEW, C/H**.
- Evidence: paid-order fulfillment transaction and separate manually created PO observed; order-linked automatic supplier payment not verified. 
- Impact: duplicate procurement, abandoned order, unmatched bill. Fix: draft PO split by verified supplier/warehouse, link order/variant/quantity and quote snapshot, outbox, versioned idempotency, approval after cleared funds and caps, reconcile before external retry; retry/dead-letter, partial and exception.
- Dependencies/effort/cost: FB-074/075/083/087/089/090; 8–15 PD, provider API commercial terms unknown. Acceptance: duplicate/out-of-order payments create exactly one draft per group, partial and supplier rejection, network timeout after accepted external PO reconciles, insufficient margin/funds hold, no real supplier orders. Stage fake adapters. Pending.

**Answer (1 January 2027):** Later. Orders to suppliers are made by hand until there are enough of them.

#### FB-089 — Landed margin and cash controls
- Category/platform/component: accounting, pricing, admin/report API; [AdminPurchaseOrderController.php](api/app/Http/Controllers/AdminPurchaseOrderController.php) 83–166, PROJECT_NOTES lines 188; **P1 / NEW, C/H**.
- Evidence: TZS PO unit cost and tax zero; simulation section 15 shows 3 negative unit-economics scenarios plus air sensitivity; not actual losses. End-to-end realized margin/settlement ledger not verified.
- Impact: revenue may rise while cash drains; hidden FX/gateway/shipping. Fix: immutable multi-currency transaction snapshots, cost breakdown, margin floor, funds/reserve and exception hold; balanced subledger and accountant export; price floor per variant/route, actual vs quote reconciliation.
- Dependencies/effort/cost: FB-074, 083,086,090; 8–15 PD plus accountant/fees not quoted. Acceptance: recalc reproducibly all 7 cases to cent, negative contribution blocks auto approve, FX rate remains immutable after quote, partial/refund/chargeback and fees reconcile, balanced ledger and closed period. Synthetic tests plus accountant review. Pending.

**Answer (1 January 2027):** Later. The warning is useful: in the example, 10 chairs at $22.80 leave about $5.50 before packing, damage and time. The owner should look at the prices before the first big order.

#### FB-090 — International merchant settlement and payout qualification
- Category/platform/component: payments web/mobile/API/admin; PROJECT_NOTES lines 13,188, provider official evidence section 14; **P1 / BLOCKED (commercial approval), C/R/H**. Existing confirmed payment integrity FB-074 stays P0.
- Evidence: TZS bank only approved, gateway disabled, no verified acceptance/settlement terms for international customer. Stripe Tanzania direct merchant unavailable per public list; PayPal described send-only. 
- Impact: payment refusal, unavailable merchant payouts, funds frozen, FX/legal risk. Fix: verified business bank and merchant onboarding, written methods/fees/reserves/payout terms/refunds/chargebacks, sandbox callbacks and reconciliation, decision for lawful settlement currencies. Preserve owner bank-only rule until approved.
- Dependencies/effort/cost: owner approval, provider agreement, local legal check FB-091, FB-074/075; 5–12 PD + onboarding time/fees unknown. Acceptance: sandbox success/fail/timeout/redelivery/wrong currency/amount/partial/refund/chargeback and reserve reconcile; approved live pilot only separately, bank deposit match and support documented. No activation here. Pending.

**Answer (1 January 2027):** Waits for the answer of DPO, see FB-100.

#### FB-091 — Country-specific legal, tax and product-safety release gate
- Category/platform/component: international compliance/admin/checkout/help; sections 8,14,25 and BOT notice; **P1 / BLOCKED (external verification), R/H**.
- Evidence: domestic TZS requirement and EU/UK changes verified public guidance; exact HS, duty, merchant legal and data terms not validated. 
- Impact: penalties, seized goods, unsafe products, unexpected tax/returns. Fix: market-by-market legal checklist, transparent merchant/origin, import responsibility, restrictions, privacy, safety/returns, invoice tax and FX policy approved by relevant professional; no marketplace escrow.
- Dependencies/effort/cost: qualified broker/accountant/adviser and owner; 2–5 PD configuration plus advice costs unknown. Acceptance: dated evidence and signoff for each activated lane/SKU; blocked country never charged; correct local currency, declarations, taxes and consent in synthetic tests. Pending.

**Answer (1 January 2027):** Waits for the owner: an accountant or customs agent for each country, starting with one.

#### FB-092 — Global locale architecture and operational language quality
- Category/platform/component: web/mobile/admin/email/SEO; extends FB-072/081, PROJECT_NOTES 30; **P1 / QUEUED, C/H**.
- Evidence: five UI locales/13 search languages recorded earlier; worldwide language requirement cannot be satisfied by untested machine translation or conflating locale and currency.
- Impact: unreadable checkout or legal/payment misunderstanding, weak search. Fix: scalable BCP 47 locale registry, native language names, explicit override, fallback English with clear unavailable translation, RTL, ICU formatting/plurals, locale strategy independent of country/currency; content and transactional emails, help, errors, SEO and product specs translated with human approval for financial/legal strings. Enable all reliably supported languages in stages; no claim every world language shipped.
- Dependencies/effort/cost: FB-081, translation reviewers; 8–20 PD for framework then per-locale cost unknown. Acceptance: EN/SW + representative Arabic RTL, Chinese, French and other target-market languages complete checkout in staging, no raw keys/clipping, locale persistence, missing translations fail gracefully, currencies and shipping remain correct, measured coverage per locale. Pending.

**Answer (1 January 2027):** The list of languages can grow without new pages (FB-081). Each new language costs work and a reader.

#### FB-093 — Exception-first operations dashboard and partner permissions
- Category/platform/component: admin/warehouse/supplier/agent/finance; sections 13/16/20; **P2 / QUEUED, H**.
- Evidence: existing agents and admin foundations C; consolidated exception queue and partner permission evidence U. Impact: sole founder cannot handle silently failed jobs, fraud or delayed dispatch.
- Fix: one queue/worklist with severity/age/owner/next action, audit, provider health, alerts and role/beneficiary-change approvals; partner restricted to own records; daily money/stock/ship reconciliation.
- Dependencies/effort/cost: FB-083–091, 5–10 PD, alert/monitor service unknown. Acceptance: 20 synthetic mixed orders with failure events show assigned severity without duplicate notifications; partner cannot see other records, correction audited, SLA escalation and daily reconcile. Pending.

**Answer (1 January 2027):** Partly there: the dashboard lists what waits, oldest first, now also money to send back. Later: who takes it, and until when.

#### FB-094 — Brand/domain migration decision
- Category/platform/component: brand, URLs, mobile/API/email, SEO; section 24; **P3 / BLOCKED (choice/clearance), H**.
- Evidence: existing domain category-specific; candidate availability/trademark unverified; migration cost/risk not required for first sale. Impact: broken links, search loss, app connection failure if premature.
- Fix: no purchase now; shortlist verified RDAP/retail renewals, trademark counsel, handles and brand test; migration plan backward-compatible with old clients.
- Dependencies/effort/cost: owner approval and trademark review, 3–8 PD migration if later approved + actual domain/legal cost unknown. Acceptance: clearance evidenced, old URLs redirect correctly, mobile/API backward compatibility and callbacks tested in staging, search/email records validated; no DNS change. Pending.

**Answer (1 January 2027):** Not now. The owner keeps the name and the address.

#### FB-095 — Evidence-gated low-cost first commercial pilot
- Category/platform/component: growth/operations; FB-027/028/082, sections 9/22/26/27; **P1 / BLOCKED (payment & owner approval), H**.
- Evidence: no verified real buyer/paid order, acquisition remains draft. Impact: uncertain demand/contribution, risk of premature outreach.
- Fix: capped Tanzania pilot with 1–3 verified SKUs, two comparable landed quotes, no stock purchase, cleared bank match, exact promised timing, owner-approved consent-based outreach. 7-day discovery, 14-day offer test, 30-day delivery/retention review. Stop if no profitable quote, unverified funds, missing route or dispute unresolved; pause at 3 orders until reconciliation. No artificial users.
- Dependencies/effort/cost: FB-074/075, 084–091, owner approval; 2–5 PD prep, real costs only after approval, no ads. Acceptance: genuine registration and paid, fulfilled/reconciled order with consent-based feedback, actual contribution positive after costs, delivery and return evidence; no success claimed until independently verified. Pending.

**Answer (1 January 2027):** Waits for the owner, after update 58 is live and tried with one real bank transfer.

#### FB-096 — Controlled AI and integration reliability
- Category/platform/component: operations, automation security, queue; [queue.php](api/config/queue.php), sections 20–23; **P2 / QUEUED, C/H**.
- Evidence: database queue default in source; actual worker health/scale U. AI procurement autonomy not validated. Impact: cascading retries, invented specs/fees, PII and spend.
- Fix: deterministic workflow first, scoped read-only model draft support, redacted input, cost ceiling, human approval, automated tests with simulated provider responses; job lag/error, outbox and circuit-breaker.
- Dependencies/effort/cost: FB-088/093, FB-029–033 and staging; 5–10 PD, no model budget approved. Acceptance: prompt/injected supplier data cannot trigger payout/PO/refund, no leaked secrets, duplicate timeline event handled, worker recovery and fallback, cost cap with no provider calls. Pending.

**Answer (1 January 2027):** Later. No AI decides about money or orders today.

### 29. Verification evidence and readiness scorecard
0 = verified missing or blocker; 1 = partial evidence/major gate; 2 = implemented/observed but incomplete end-to-end signoff; 3 = independently verified in intended live context, complete launch gate; U = unavailable evidence. Scores are conservative judgments, not percentages, and do not certify production. V/C/R/H/U as above.
| Area | Score | Basis |
|---|---:|---|
| Website | 2 | earlier same-day public catalogue/home V; payment path not signed off |
| Mobile | 1 | prior screenshots, reported recovery, source fixes C; physical authenticated latest store U |
| Admin | 2 | source CRUD and prior CI C; workflow integrity exceptions |
| Customer experience | 1 | incomplete trust, freight, checkout evidence |
| Catalogue | 2 | prior public catalogue V, variant/MOQ, ongoing quality/packaging |
| Global sales | 0 | country list C, no verified international fulfilled order |
| International payment | 0 | bank-only approved and no merchant settlement proof |
| Supplier management | 1 | CRUD/CJ drafts C/R, no vetted contracts/cost sync |
| Warehousing | 1 | basic stock C, partner custody/quote U |
| Shipping | 1 | agent workflow C, actual lane terms/landed cost U |
| Business automation | 1 | transactional payment workflow C, order-to-PO/settlement integration U |
| Financial management | 1 | bank rules and PO C, exact reconciliation and margin gap |
| Security | 1 | historic review, unresolved financial and backup evidence; no fresh intrusive testing |
| Performance | U | staging load capacity unknown, 1000 users not established |
| SEO | 1 | existing technical evidence, Search Console/index/traffic unverified |
| Legal/commercial | 0 | launch approvals/market contracts incomplete |

Source review of nine pinned files and tree; prior test runs and earlier same-day public checks reused rather than repeated; no new native device or authenticated production server session. No Figma revisions, formal legal review, trademark/individual domain availability search result, binding freight bids, actual payment or first customer. Public provider URLs checked; current contract terms not verified. These are explicit limitations, not findings of absence. No sensitive data or credentials recorded. The 30-part supplement preserves all prior unresolved findings.

### 30. Implementation roadmap / release gates
1. Immediate: existing P0 financial and stock risks, API errors and backups. Developer verifies payment proof amount/ref and concurrency, return quantities, production parity; actual physical phone check (Shop/Messages across Wi-Fi/mobile, stale cache and error classification). Keep campaign draft.
2. Before first real pilot: FB-083/084/089/090/091 plus narrow warehouse/supplier/shipping FB-085–088 acceptance; choose Tanzania only and reconcile bank. Get written supplier and agent quotes, landed margin/cash cap, lawful commercial terms and returns plan. Do not accept international orders yet. 
3. Limited pilot once separately approved: 1–3 SKUs, max 3 orders initially, one approved lane, own shipping available; customer feedback and fulfillment/settlement reconciliation after each; stop if negative contribution, missing goods, failed settlement or unresolved dispute. 
4. Regional expansion: Kenya/Uganda/Rwanda one by one when same gates pass; localization FB-092, exception dashboard and partner onboarding. Monitor 7/14/30 days, margin, quote conversion, delivery, damage, support and cash.
5. Later: more distant regions only after verified route/legal/settlement; staged performance and security signoff at intended usage; deeper API automation and domain migration as approved. Postpone own warehouses, owned fleet, full marketplace, uncontrolled AI procurement, broad catalogue or paid marketing until evidence supports them. Founder can manage small supervised pilot with partners; not an unattended worldwide platform.

**Decision:** improve the existing system, not rebuild. Prove one profitable, legally compliant, reconciled order end to end before expanding. No production or commercial actions authorized by this audit.

---

## Follow-up — international merchant gateway selection and payment integrity (1 January 2027 EAT)

**Owner decision (supersedes earlier shortlist):** Stop pursuing Pesapal; preserve its historical evidence for audit traceability. Prioritize **DPO Pay by Network** for international card and multi-currency checkout. Flutterwave is a contingency only, not authorized for implementation/activation. Skrill is not a current onboarding path (official support states it cannot process new business account applications). Do not use a personal wallet as a merchant checkout substitute, misstate the company location, or register a foreign entity to evade eligibility requirements. Existing owner-approved bank-transfer-only checkout stays unchanged until financial integrity, merchant onboarding, settlement, staging and separate release approval gates pass. This decision changes research/selection, not deployment authorization.

### Latest branch and prior issue verification

Pinned branch head [f9fe129](https://github.com/zayqu/Alladin/commit/f9fe129f4cd140f607b7afc65ae1ca59c43a8181), the previous audit commit. GitHub compare from that exact head returned identical, 0 ahead/behind, 0 changed files. No new code commit since the prior review; code remains at 0ea49af2856ee4ec503a2236a3e5a568370cfde4. Do not represent any previously pending issue as newly fixed. Rechecked payment-specific source and tests below; no CI rerun, stage/production payment, live customer account access or cPanel configuration changes. Prior 270 PHP/61 JS test result remains historical evidence, not a new run.

| Finding | Latest classification / verification |
|---|---|
| FB-070 historical intermittent 403 | Provider-reported resolved, regression watch; not fresh authenticated device/server retest; no new source changes. |
| FB-040–044 | Existing developer-reported update 45 fixes preserved (unified status text, pending mail, missing pricing, dispatch gating, persistent dispatch marker). ShippingQuotes still filters paid/processing and stock availability. Historical tests are not release proof. Line-level return issue FB-076 remains. |
| FB-074 | P0 still pending; OrderAdminController lines 183–246 accepts payment status without mandatory bank reference/amount; ShippingQuotes::markPaid has amount check. |
| FB-075 | P1 source concurrency risk still pending; pay checks eligibility outside lock, cancel locks independently, starter writes pending later. Extend by FB-097; no real race reproduced. |
| FB-076–082 | No new code/production evidence since previous review; retain all existing status/acceptance gates. |
| FB-083–089 | Still open/proposed as described: PO receipt state, market eligibility, warehouse custody, landed quotes, supplier qualification, routing, profit and cash. |
| FB-090 | Provider choice clarified (DPO), commercial eligibility, settlement bank, fees, API/sandbox and payout still blocked; keep bank-only. |
| FB-091–096 | Retain legal, locale, operational exceptions, domain, real buyer pilot and integration reliability gates; no new acceptance evidence. |
| Pesapal removal | Source-confirmed: CheckoutGateways::INTEGRATED lists AzamPay, PayPal and manual_transfer only, and AdminGatewayTest.php lines 27–34 asserts no Pesapal callback and only these providers. No reinstatement. Live deployment not inferred. |
| DPO/Skrill/Flutterwave | Not yet integrated (CheckoutGateways.php lines 20–24, 47–52; GatewayCredentials.php lines 16–27). Admin creating a record does not provide checkout integration. |

### International merchant eligibility — rechecked public sources

| Provider | Current evidence | Recommendation |
|---|---|---|
| DPO Pay by Network | [Tanzania product page](https://dpogroup.com/online-payments/tanzania/) advertises Visa, Mastercard, Amex, Diners Club, TZS/USD/EUR/GBP acceptance, local support, payment links and integrations. [Bank of Tanzania 2025 NPS report Annex O](https://www.bot.go.tz/Publications/Regular/Annual%20Report/en/2026060211494565.pdf#page=82) lists One Payment Tanzania Limited T/A DPO Pay. [Bank settlement FAQ](https://support.dpogroup.com/portal/en/kb/articles/how-to-send-us-your-bank-account-details) lists USD/TZS among settlement currencies; bank must be verified, alternate account names require additional documented authorization. [Integration](https://dpogroup.com/integration/) lists APIs, mobile SDKs and carts. [FAQ](https://dpogroup.com/faq/) distinguishes settlement from payment and describes verification delays. | Owner-selected first choice. Specific company underwriting, currency/merchant category entitlement, international 3DS cards, max order amount, contract fees, reserves, payout destination and durations not verified. Ask DPO for written terms; do not claim any approval or guaranteed USD settlement. |
| Skrill | [Business support](https://www.skrill.com/en/support/question/21/) explicitly states new business applications cannot currently be processed; personal accounts intended for individually held payments/transfers. [Merchant onboarding](https://signup.skrill.com/onboarding/?btag=828&program=SKRILL) lists registered entity and operational site with privacy, terms, delivery and contact information. | Defer; only revisit after official eligibility/reopening; no personal merchant workaround. |
| Flutterwave | [Tanzania pricing](https://www.flutterwave.com/tz/pricing) 4.8% local/international cards; 2.5% local mobile money; taxes excluded; international cards local settlement by default. [Tanzania onboarding](https://www.flutterwave.com/zm/support/onboarding/onboarding-requirements-for-using-flutterwave-in-tanzania) specifies company, tax, constitutional, director ID and bank documents. [Payment options](https://developer.flutterwave.com/docs/collections-inflow/payment-methods) maps TZS to cards/mobile money. [BOT report Annex O](https://www.bot.go.tz/Publications/Regular/Annual%20Report/en/2026060211494565.pdf#page=82) lists Flutter Technology Limited. | Backup research only. Do not integrate unless owner changes decision. |
| Verifone 2Checkout | [Physical goods](https://www.2checkout.com/solutions/physical-goods/) advertises international payments and weekly payouts, [global payments](https://www.2checkout.com/global-payments/) lists payment options including Skrill. This is buyer coverage, not a verified approval for Alladin's Tanzania entity. | Conditional investigation only; obtain written merchant acceptance, product category, payout and fees. |
| Payoneer Checkout | [Checkout site](https://www.payoneer.com/checkout/) describes US/HK entity limitation and HK application with monthly sales above USD20,000; some integration documentation varies. | Not a suitable direct startup gateway for a Tanzania company based on current evidence. Receiving accounts are not checkout. |
| Stripe/PayPal | Existing section 14: direct Tanzania Stripe availability not shown; PayPal described as send-only in merchant onboarding. | Not launch choices absent verified direct local merchant eligibility. |

No outreach/application was submitted, no external account was created, no sensitive document or credential transmitted. DPO official website was opened in browser and presented service security verification; registration UI could not be inspected past that page. Public documentation is not evidence of actual account acceptance. User selects DPO; help with onboarding privately rather than logging personal information or IDs in this shared register.

### DPO merchant onboarding and bank settlement — operational checklist

- Start at [DPO Tanzania](https://dpogroup.com/online-payments/tanzania/) and select Get Started / Talk to Sales; [official contact page](https://dpogroup.com/contact-us/). Public Dar es Salaam office telephone +255 677 990 002 (provider Tanzania page); use the official website to verify any contact before sharing paperwork. Company registered in Tanzania per owner, not independently checked. Company-name settlement account not yet confirmed; establish one before activation. Recommend a dedicated company TZS account and ask bank/DPO about lawful USD export settlement before opening an optional foreign-currency account.
- Prepare company BRELA certificate of incorporation and registration details, company TRA TIN/tax certificate, current business license where applicable, memorandum/articles, directors/beneficial-owner details, valid ID/passport (ask DPO which documents accepted; do not use expired, borrowed or mismatched documents), registered and operating address, official contact email/phone, board authorization for merchant signatory, bank letter/account verification. This is a preparation checklist, not a claim every item is mandated by DPO; exact DPO KYB list to confirm.
- DPO's official bank FAQ asks for account name/number, bank/branch/address, SWIFT, currency and IBAN where applicable; if account name differs from company name it describes signed board resolution and memorandum/articles linking signatory. This does not establish that an individual's account is allowable for this company or lawful accounting. Prefer company-name account; any exception needs explicit provider/bank/accountant approval and owner decision. Do not collect merchant funds into an unverified personal account.
- Website merchant review: functioning HTTPS catalogue and priced ordering, actual product descriptions and legitimate image rights, clear seller/company name/contact, privacy, terms, returns/refund, delivery/import duties and estimated timelines; describe wholesale/MOQ and own-agent vs arranged freight accurately. Make policies easy to find on web/mobile without login. Do not claim warehouses/stock/guaranteed delivery that are not verified. Follow FB-021/025/082/084/086/091. Current live merchant review not independently completed: public web retrieval returned unavailable in this pass, not proof outage.
- Ask DPO for signed fee schedule per payment method, onboarding/setup/monthly/transaction, FX spread, payout and wire costs, refund/chargeback fees, reserve, settlement calendar, currencies and limits for Tanzania entity/physical furniture, high-value wholesale order limits, supported buyer countries/cards, 3DS and fraud handling, chargeback evidence and dispute period, partial refund, account suspension conditions, webhook signature/verification, sandbox credentials and test cards, checkout/deep link support, API docs and merchant support SLA. No budget, account opening/terms acceptance or production activation authorized by the audit.
- Describe business accurately: Alladin is a Tanzania-registered online retailer serving event equipment/furniture buyers, using supplier-procurement and optional customer-arranged shipping or quoted shipping partners. Expansion outside Tanzania is planned and subject to confirmed routes. Current genuine volume unknown; do not invent transaction volume or guaranteed delivery. 
- Payment flow: customer chooses method/currency eligible for order → backend creates immutable attempt with exact amount/currency → provider-hosted page, no raw PAN/CVV in Alladin → verified server-side provider transaction result + idempotent financial event → clear order paid, receipt and stock once → reconcile fees/reserves/net payout to approved company bank → supplier/agent bills paid from cleared funds. Customer browser return only prompts status refresh; it is NOT proof of payment. Freight remains separate and optional under current design. For domestic sales maintain TZS as required by BOT notice; cross-border USD only after legal/bank confirmation.
- First-launch path: signed merchant eligibility and settlement terms, company bank setup, sandbox implementation, money-state tests, verified payout reconciliation in a separately authorized controlled pilot, then limited market activation. Marketing still draft. No test payments against production.

### New evidence-driven payment findings (last verified 1 January 2027 EAT; source-only, no live provider testing)

#### FB-097 — Payment attempt history and ambiguous gateway failures
- Category: payment integrity / web-mobile API / P1 NEW (P0 release gate before online gateway). Extends FB-075, FB-090, FB-088.
- Evidence: [OrderPaymentStarter.php](api/app/Services/OrderPaymentStarter.php) lines 19–45 loads one payment row; catches any provider start error and continues to another provider; on success overwrites provider, status and external_reference. [OrderPaymentController.php](api/app/Http/Controllers/OrderPaymentController.php) lines 82–110 looks up current PayPal reference. [payments migration](api/database/migrations/2026_05_06_100010_create_payments_table.php) records nullable external reference; no per-attempt identity/unique constraint in this migration. Existing PaymentFallbackTest verifies fallback, not atomic remote timeout with a previous accepted transaction after local response loss. No live duplicate transaction demonstrated.
- Impact: timeout does not prove provider rejected request; automatic fallback or overwritten reference can lose track of a valid session/late payment, double payment, orphan credits, lost refunds or unclear reconciliation.
- Recommendation: separate immutable attempt/event records linked to single order and purpose goods/freight; unique provider+merchant/environment+transaction ID and internal idempotency key; verified amount/currency snapshot; explicit created/pending/ambiguous/failed/expired/settled/refunded/chargeback states. If result ambiguous, query provider/reconcile before retry or fallback; do not silently switch methods. Finalize under transaction lock and deduplication; capture repeat or late valid payment into exception queue, not dispatch/reopen terminal order. Retain existing user-facing clear status.
- Acceptance: synthetic remote acceptance+timeout, fallback only on definitive failure or explicit reconciled user choice; concurrent double-click, cancel plus callback, delayed old-provider payment, duplicate provider ID across orders, replay and different device; preserve both attempts with one legal fulfillment, no duplicate stock/receipt and exact ledger. Provider mock in isolated stage only; requirement before DPO. Estimated 5–10 person-days; cost unknown; implementation pending.

**Answer (1 January 2027):** First part done (update 58): when another payment page opens, the reference of the earlier one is kept, and an order that changed meanwhile is left alone. The full list of attempts belongs to the work for the first online payment company (FB-100) and comes before it is switched on. All online payment is off.

#### FB-098 — Verified payment amount/currency and provider status required
- Category: financial integrity / provider callback / P1 NEW (P0 before activating affected online provider).
- Evidence: [AzamPayGateway.php](api/app/Services/AzamPayGateway.php) lines 15–16,66–78 authenticates callback fields that omit amount/currency. [OrderPaymentController.php](api/app/Http/Controllers/OrderPaymentController.php) lines 163–197 checks an optional numeric amount only to reject smaller values then marks paid after status success; no authoritative provider amount/currency lookup in this path. PayPal path checks USD amount/order number from capture, a useful pattern. Current AzamPay disabled by owner direction; no evidence of fraudulent payment or live exposure.
- Impact: callback authenticity alone does not establish funds received at correct value, currency, merchant or current attempt; under/over/late payments and discrepancies can incorrectly trigger stock and receipts. 
- Recommendation: for DPO and every future online provider, use authoritative server-to-server verification tied to exact attempt, merchant/mode/status/reference, expected currency and integer minor units (provider currency precision), received amount and transaction identifier. Missing/unverifiable/partial/extra amounts held for reconciliation; never fulfill from redirect or unsigned client values. Record external event once, do not accept unknown transaction; keep terminal orders terminal, reconcile genuine late funds. Do not enable legacy online methods without equivalent verification. 
- Acceptance: mock invalid signature, authentic callback with absent amount, currency mismatch, partial/overpayment, wrong merchant, unknown attempt, wrong mode, repeated events, verified pending then success, failure after success, late payment after cancelled/refunded; only exact verified payment eligible for fulfillment once; refund/exception reconciles. Stage test no provider traffic. Dependencies FB-074/075/097; effort 4–8 PD, cost unknown; pending.

**Answer (1 January 2027):** Done for the code we have (update 58). AzamPay says paid without an amount, with too little, or in another currency: nothing is marked, and staff reads why. PayPal already checked amount, currency and order. For DPO the same rule comes with the work itself. Both are switched off.

#### FB-099 — Gateway test/live mode and readiness are not a hard release boundary
- Category: admin configuration / API integration safety / P1 NEW; P0 release gate before online activation.
- Evidence: [AdminGatewayController.php](api/app/Http/Controllers/AdminGatewayController.php) lines 115–149 defaults new integrated gateway to live and active; lines 159–215 updates mode/active and credentials independently. [GatewayCredentials.php](api/app/Support/GatewayCredentials.php) lines 59–85 returns without changing config on empty/decrypt failure, using env values; mode only applied if saved keys present. [CheckoutGateways.php](api/app/Support/CheckoutGateways.php) lines 54–73 tests active/integrated/key presence, not approved environment, authenticated merchant identity or readiness test. Existing AdminGatewayTest proves unsupported and keyless gateways cannot be offered, but not sandbox isolation. Source-supported risk; production settings not inspected.
- Impact: mode/key drift, unexpected live requests in staging, offering sandbox checkout to real buyers, silent fallback to stale credentials, incorrect settlement merchant or duplicate configuration. 
- Recommendation: default inactive/test, explicit environment allowlist: staging cannot send live, production cannot offer sandbox. Separate credential records per provider/merchant/mode, redact secrets, reject ambiguous/failed decryption without env fallback, test connection without funds, record merchant identifier and verification freshness; mode change invalidates readiness; independent activation approval and audit. Consistent gateway kill switch for new attempts while still processing verified existing callbacks/refunds. No live credentials in source/logs/client. Do not add DPO as active by default.
- Acceptance: fake credentials test/live separately, inactive hidden, missing/corrupt keys fail closed, test mode incapable of issuing production call even if selected, mode flip forces re-verification, public response no secret, non-authorized user no update, deactivate prevents new attempt and preserves settlement handling. Effort 3–6 PD, depends FB-090/097; no spending; pending.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). Confirmed. A new online payment starts in test mode and switched off. The real shop offers only live keys, a copy for testing only test keys. Another mode asks for all keys again. Saved keys that cannot be read stop the payment, and the older keys of the server no longer take their place. Test: `ApiErrorsTest`.

#### FB-100 — DPO onboarding and hosted gateway implementation
- Category: commercial release / web, mobile, API, finance / P1 BLOCKED external approval; owner selects DPO; FB-090 extends.
- Evidence: DPO advertised local merchant services and Bank of Tanzania listing above; authorization/contract, live payout, fees/limits and business bank setup not independently verified. New gateway absent in source integration registry; [RefundRecorder.php](api/app/Services/RefundRecorder.php) lines 12–49 records a separately performed refund using reference, not actual provider refund confirmation or partial money settlement.
- Impact: new merchant cannot simply add display name or turn button on; customer payments are not assured; settlement delay, FX/fees and chargebacks may destroy cash/margin. Refund recording alone cannot confirm funds returned.
- Recommendation: qualify company, verified settlement account and written terms; acquire official current merchant-side DPO API docs and sandbox (not guessed endpoint/credentials); implementation provider interface with create/verify/status/refund/report, test/live mode, hosted 3DS checkout and safe mobile deep link; event deduplication/attempt ledger, payment and clearing vs payout states, daily finance reconciliation incl fee VAT/FX/reserve/refund/chargeback, goods and optional shipping independently tracked. Prefer hosted checkout to minimize card-data scope; confirm PCI responsibilities with acquirer, do not store card details. No automatic payment fallbacks until FB-097; no actual funds before independent owner-authorized pilot.
- Acceptance: DPO written company eligibility and contract, verified account, approved fees/currency/merchant limits, certified sandbox successful/failed/abandoned/3DS challenge, lost app network/deep link, duplicate/reordered callback, wrong money, partial and late payments, actual refund/chargeback reconciliation simulated, shipping optional and no bank disable, UI supports international card without wallet sign-up where DPO confirms it, locale/error behavior, provider outage with safe retry; all existing tests pass. Separate authorized one-order controlled live settlement proof and finance signoff; not done now. Estimated 7–15 PD plus onboarding, exact charges unknown. 

**Answer (1 January 2027):** Blocked, nothing built. The owner sent the form to DPO and waits for their answer (see the follow-up of 18:55). Open: a bank account in the name of the company, their fees and payout in writing, and test keys. The keys go into the admin by the owner himself. Then we build it in test mode, after FB-097. Bank transfer stays as it is.

**Priority order for implementation agent:** P0 FB-074 first; FB-075/097–099 payment-state hardening, FB-084/086/089/091 and merchant readiness; then DPO sandbox (FB-100), returns and actual payout/reconciliation, verified device and staging journey. Preserve existing approved milestones unless owner explicitly reprioritizes. Do not implement Skrill/Pesapal or any alternate gateway from this update. No production activation, merchant payment or domain migration. 
**Verification limitations:** Current branch identical to previous, source and public documentation inspected; user-selected provider and company registration self-reported, merchant UI blocked by security verification, no account submitted/no bank documents uploaded, no new tests/runtime/settlement evidence. Earlier source, audit and all 96 stable IDs retained. New IDs 097–100.

---

### Independent follow-up — deeper wholesale/checkout review (1 January 2027 EAT)

#### Verification and release decision

- GitHub branch head before this documentation change: [21fd0133663e1fee82422309797bc4084465fc8c](https://github.com/zayqu/Alladin/commit/21fd0133663e1fee82422309797bc4084465fc8c), tree d25837dfb95835cf8dbad49b3966b51505f0e401. Compared against the previous audit's head: 0 commits ahead/behind and 0 files changed. **No new implementation fix has arrived on maziku since the previous audit.** No existing issue is newly closed. Preserve all previous statuses, evidence and acceptance conditions, not the earliest historical status when a later entry supersedes it.
- Previous independently verified evidence remains historical: sampled web quantity correction FB-054; CI baseline FB-063 (270 PHP and 61 JS checks); public sample SEO and product page improvements; developer-reported update 45 fixes FB-040–044 remain subject to the existing release gates. FB-070 hosting denial is provider-reported resolved and on regression watch, not a fresh device/cPanel retest. FB-071/073/077/078 remain separate app/API release checks.
- **DPO (FB-090/100): owner reports submitting the merchant registration form and waiting for feedback.** This supersedes the previous note that no application had been submitted by the reviewer. Status: application submitted (owner report), commercial approval/payout qualification blocked pending provider confirmation; no DPO approval, settlement account confirmation, signed terms, sandbox credentials, integration or real settlement verified. Last known business bank setup outstanding; ask owner/provider privately for current requirements. No personally identifying documents, bank details or merchant secrets in this register. Do not resume Pesapal/Skrill work or activate any live gateway on this basis. Prepare synthetic provider adapter/ledger tests independently of approval, retain bank transfer subject to reconciliation gate, and keep acquisition invitation in draft as instructed.
- Method: static, read-only source comparison at pinned commit, including quote request, quotation models, checkout, stock, shipping, admin tax, migrations and feature tests. No live customer request, account creation, payment, load test, server setting, deployment or mobile build. No current independent cPanel or real-device retest. Findings below are source-confirmed path observations, not observed production incidents. Synthetic acceptance tests are specified, not represented as executed.

#### Critical and functionality — additional findings

##### FB-101 — Alternative wholesale offers can each become a paid order
- Category / screen: B2B quote request detail, web/mobile checkout; **P1 / OPEN (source-confirmed behavior, commercial policy to clarify)**; extends FB-047/048/088.
- Evidence: [QuoteRequests.php](api/app/Services/QuoteRequests.php#L162-L185) checks whether the particular quote is offered and request not closed, but accepts even when another quote for the same request has already been accepted. It changes the parent status to ordered without withdrawing sibling offers. [QuoteRequest.php](api/app/Models/QuoteRequest.php#L49-L65) shows ordered when any accepted quote exists; [QuotePage.jsx](web/src/pages/account/QuotePage.jsx#L55-L59) and [QuoteScreen.jsx](mobile/src/screens/QuoteScreen.jsx#L60-L61) gate on the individual offer and request not closed. [QuoteRequestTest.php](api/tests/Feature/QuoteRequestTest.php#L127-L145) verifies repeated purchase of the same quote is refused and a cancelled order releases it; lines 172–185 compare two offers but do not test buying both.
- Impact: if two prices are substitutes for the same requested chairs, a second purchase can create another procurement obligation; parallel checkout may do the same. Intentional multi-offer buying could be legitimate, so do not suppress that without product policy.
- Recommendation: default to one accepted alternative per request group, with a distinct, explicitly labelled multi-lot workflow if wanted. Under the existing parent lock validate siblings, use persisted selection/order identity and close competing alternatives atomically; after cancellation or settled refund apply a defined reopening policy. Display selected order and unavailable alternatives in both clients.
- Acceptance: two offers A/B for the same request; one successful checkout, second from another device or parallel transaction returns clear conflict and no order/payment; retries of A return original outcome under FB-097; intentional separately authorized lots remain possible; expiry/cancellation/reopen, staff revision and cross-user denial tested. Pending staging regression; no actual duplicate order established.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). Confirmed, also by test: on MariaDB two devices ordered both prices in 12 of 30 tries. Prices of one request are alternatives now: when one is ordered, the others say "You ordered another price of this request", in the shop, the app and the admin. A cancelled order frees the choice. A price that staff sends after the order is meant as one more and can be ordered too (button "Send a price for one more order"). After the fix: 60 tries with two devices, always one order. The cause in the same moment was a plain read of the other order inside the transaction; it is read with a lock now. Tests in `QuoteRequestTest`.

##### FB-102 — A made-to-order line may be treated as physically ready without receiving stock
- Category / screen: wholesale quote checkout, operations/order fulfillment/shipping; **P1 / OPEN (source-confirmed missing positive readiness check in this path)**; extends FB-083/085/088.
- Evidence: [QuoteRequests.php](api/app/Services/QuoteRequests.php#L162-L173) deliberately emits product_id null even when quotation has catalogue product_id. [CheckoutController.php](api/app/Http/Controllers/CheckoutController.php#L677-L695) copies the null and the quote reference into order items, with no production/receipt fields. [OrderStock.php](api/app/Services/OrderStock.php#L103-L119) sets stock_short false if no stock-bearing lines enter its loop (its needed() filters on product_id, lines 152–153). [QuoteRequestTest.php](api/tests/Feature/QuoteRequestTest.php#L120-L133) expressly expects the null line and paid/false stock_short. [OrderMoves.php](api/app/Services/OrderMoves.php#L19-L27) allows paid, non-short own-agent orders or orders with shipping paid; it does not specifically require made-to-order receipt/QC evidence.
- Impact: a paid custom or quoted item that has yet to be manufactured could be marked ready/shipped through normal staff actions; physical dispatch not observed. Null product_id is reasonable for custom procurement, but must not mean available.
- Recommendation: preserve immutable quoted item spec, product reference (where linked), production lead time, quote version, quantity and fulfilment type; create an explicit procurement/receipt/QC gate for non-stock items and mixed orders. Integrate FB-083/085/088; own-agent collection also requires positive readiness. Do not automatically take ordinary stock for bespoke orders.
- Acceptance: paid custom order with no received goods cannot enter ready/dispatch; partial or failed QC remains blocked; full verified receipt permits correct dispatch once freight/own-agent requirements met. Ordinary catalogue last-stock tests unchanged; no silent status changes after duplicate payment or cancellation. Staging only.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). Confirmed. An order with a line from a price request cannot be packed, shipped or delivered before staff says "All pieces are here and good" (who and when stand in the history). It also counts for the list "Ready to ship". The ordinary stock is never used for it. Later, with a warehouse: count and check per line (FB-085).

##### FB-103 — Tax rules can be configured without changing the order total
- Category / screen: admin Tax settings, payment/checkout/invoice; **P1 / OPEN (source-confirmed disconnect on reviewed checkout path)**; extends FB-013/091.
- Evidence: [TaxSettingsPage.jsx](admin/src/pages/settings/TaxSettingsPage.jsx#L98-L126) saves and toggles rules; [AdminTaxRuleController.php](api/app/Http/Controllers/AdminTaxRuleController.php#L45-L70) stores rate, country, class, basis, priority and activity. [CheckoutController.php](api/app/Http/Controllers/CheckoutController.php#L607-L641) computes total from price times quantity minus coupon only, and lines 645–703 store subtotal, discount, total and payment without a computed tax breakdown. Existing order table migration lines 36–38 stores subtotal/shipping/total. Source tree contains no separately named tax calculation service; this does not establish tax legally due or whether existing product prices already include taxes.
- Impact: staff can believe an enabled rule is being applied when checkout does not use it. Domestic/international price, invoice and accounting mismatch risk.
- Recommendation: first document accountant-approved tax-inclusive/exclusive market rules (do not arbitrarily add a tax or rate); disable/label ineffective tax settings until supported. Use one server-side calculation for review/charge/invoice/refund with immutable rule version, amount, basis and rounding, distinguish unknown/import duty from zero and block unsupported markets when required. Keep optional freight separate and apply approved treatment to each charge.
- Acceptance: synthetic standard/reduced/zero rates and destinations; active/inactive and overlapping rule priorities; tax-inclusive vs exclusive prices, coupon, optional shipping, refunds and rule change after order; review total equals payment and invoice to currency minor unit. Existing orders unaffected. Qualified market-specific sign-off required before international activation.

**Answer (1 January 2027):** The page now says it plainly: orders do not use these rules, the price on screen is the price to pay. Whether tax belongs in the prices, and how, is for the owner and his accountant; then it is built once for checkout, invoice and refund.

##### FB-104 — Allowed quote amounts can exceed order database capacity
- Category / screen: admin send quote, customer quote and checkout; **P1 / OPEN (source-confirmed numeric range mismatch)**.
- Evidence: [AdminQuoteRequestController.php](api/app/Http/Controllers/AdminQuoteRequestController.php#L46-L56) permits quantity up to 10,000,000 and unit price up to 1,000,000,000 in selected currency; [QuoteRequests.php](api/app/Services/QuoteRequests.php#L63-L88) checks currency conversion and rounds the unit price but no maximum aggregate amount. [Quote.php](api/app/Models/Quote.php#L44-L47) multiplies unit price by quantity. [2026_05_06_100009_create_orders_and_order_items_tables.php](api/database/migrations/2026_05_06_100009_create_orders_and_order_items_tables.php#L36-L52) declares DECIMAL(15,2) order subtotal, total and line amount, maximum 9,999,999,999,999.99 TZS. Pure arithmetic at allowed TZS inputs yields 10,000,000,000,000,000 TZS, beyond that column range; even an accepted quote may exceed the checkout representation. [CheckoutController.php](api/app/Http/Controllers/CheckoutController.php#L730-L733) falls back to a generic 500 for exceptions. No database write attempted; exact behavior depends on deployed database mode/schema.
- Impact: impossible quotation visible to wholesale customer, failed checkout or inconsistent monetary storage. Foreign currency conversion can amplify the mismatch at smaller quantities.
- Recommendation: set business and gateway transaction ceilings well below storage maximum, use exact decimal/minor-unit arithmetic and check aggregate/line amounts after conversion before sending, revising or checkout. Return helpful 422 and keep valid prior version; finance approves limits; avoid widening columns unless needed end-to-end.
- Acceptance: at and beyond configured boundary, USD/TZS and fractional currency fixtures; quote, checkout, payment attempt and invoice agree; oversize/rate-overflow rejected with helpful error, no partial order or notification; test underlying production-like database in authorized staging. Pending.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). Confirmed. One order can be TZS 999,999,999,999 at most (`Order::MOST_TZS`), checked when a price is sent, at checkout, for supplier orders and for money that arrived, with a clear message. The database keeps ten times as much.

##### FB-105 — Quote request history silently stops at 100 entries
- Category / screen: customer account / sourcing requests; **P2 / OPEN (source-confirmed response cap)**.
- Evidence: [QuoteRequestController.php](api/app/Http/Controllers/QuoteRequestController.php#L25-L29) fetches the newest 100 rows with no pagination or continuation metadata. Admin [AdminQuoteRequestController.php](api/app/Http/Controllers/AdminQuoteRequestController.php#L24-L31) uses paginate(20). There is an owner-scoped individual show path; old requests are not deleted by the cap. This is not a current data-loss report.
- Impact: repeat business customers with larger histories cannot reliably find older negotiations/orders through the account list and may create repeat requests.
- Recommendation: bounded cursor/page pagination with status/search, stable descending ordering and explicit load-more; preserve mobile/web scroll and owner scoping, avoid eager loading unnecessary versions on lists.
- Acceptance: synthetic customer with 101+ requests can access and search oldest and newest with no duplicates or missing results during pagination; another user's data is never returned; stable response payload/latency and error retry verified. Pending.

**Answer (1 January 2027):** Done, tested, not live yet (update 58). The list comes in pages of 100 with "Show older", in the shop and the app. Older apps see the newest 100 as before.

#### Prioritized implementation backlog and validation sequence (supersedes no earlier accepted closure)

| Rank | Issues | Next evidence |
| --- | --- | --- |
| 1 — P0 | FB-074 (and remaining historical money-integrity gates) | Verified ledger matching, no replay or screenshot-only settlement. |
| 2 — P1 | FB-075, FB-097–099, FB-104 | Atomic payment attempts, amount/currency verification, environment separation and exact limits. |
| 3 — P1 | FB-076, FB-083/085/088, FB-101/102 | Quote selector and procurement readiness, return quantities, supplier and warehouse records. |
| 4 — P1 | FB-084/086/089/091/103, FB-090/100 | Destination and landed-price rules, approved tax policy, DPO documented provider response and sandbox readiness. |
| 5 — P1 | FB-071/073/077–081, FB-072/092, FB-033–037 | Actual devices/server version, global language quality, authorized staging/recovery and capacity, no production testing. |
| 6 — P2/P3 | FB-105, other pending catalogue/SEO/business improvements and FB-027/028/095 | Account history, organic discovery, first genuine customer only after payment readiness and outreach approval. |

All earlier unresolved findings FB-001–100 remain recorded with their latest statuses, and no earlier independent closure is reversed. No fresh CI run requested; no newly executed integration/load tests. The five new entries are ready for developer review and synthetic regression tests. Record exact implementation commit, test names/results, deployment hash (if separately authorized) and any remaining blocker beside each finding.

## Independent verification of developer update — 1 January 2027 EAT

Reviewed [4e08ce990b16cd8689e2c4675bee6309136e6f1e](https://github.com/zayqu/Alladin/commit/4e08ce990b16cd8689e2c4675bee6309136e6f1e) against prior audit 55bab37: two commits, no divergence. GitHub [workflow 53164274952](https://github.com/zayqu/Alladin/actions/runs/53164274952) completed successfully (API log: 290 PHP tests, 3,627 assertions; shared/admin/mobile utility tests, web/admin lint/build, release packaging jobs successful). Developer's MariaDB concurrency figures and Android preview not independently reproduced; no live deployment or payment verified. Preserve the developer's answers and existing issue history.

- FB-074: meaningful progress in OrderMoney rules and locking, receipt amounts/ref/date, partial payment and overage; **not accepted** because the new duplicate-reference exception (FB-106) is a remaining financial-integrity blocker.
- FB-075, FB-076, FB-077, FB-083, FB-101, FB-102, FB-104/105: implementation evidence present in source; READY_FOR_REVIEW, not production closure. Quote/stock/readiness, order locking, returns, supplier receipt counts, independent mobile rows, amount limit and history pagination need original acceptance checks and device/staging verification. FB-078 and FB-098/099: developer reports implemented; CI successful; independent end-to-end error and provider-mode acceptance remains. FB-097 partial; full attempt ledger remains required before enabling any online provider.
- FB-103: admin now explicitly says orders do not use tax rules (TaxSettingsPage.jsx line 170); misleading control mitigated, calculation and accountant-approved tax treatment still pending. FB-079/080/081/082, FB-084–096 and FB-100: relevant owner/partner/operational approvals and implementation remain open or blocked per the developer answers; DPO application submitted per owner, no approval or credentials verified.

### FB-106 — Bank transfer split exception defeats global reconciliation
- Category / priority / status: finance / admin receipts and settlement / **P0 OPEN (source-confirmed exception, no real financial impact observed)**; extends FB-074, FB-089 and FB-097.
- Evidence: [OrderMoney.php](api/app/Services/OrderMoney.php#L112-L131) requires a unique normalized reference but explicitly tells staff to append “part 2” to the bank reference if one transfer covers multiple orders. Its key() at lines 184–187 removes non-letter/number characters and uppercases, so a suffix produces a different key. Receipt records are per order; there is no shared verified original transfer amount/remaining balance in this path. The same bank transfer could therefore be represented as two different receipt identities without a conserved total; the exact duplicate tests do not prove conservation across a split. No live test or genuine customer information inspected.
- Impact: staff may accidentally record more money than the bank actually received, releasing goods against insufficient cleared funds. The reference uniqueness guarantee is not sufficient; legitimate splitting of one payment across orders must still be supported without fabricating a new bank reference.
- Recommendation: define a bank transaction record with immutable original reference, settlement account, date, currency, verified amount and finance confirmation; allocate it to orders and shipping separately with unique allocation IDs and a locked unallocated balance. Reject cumulative allocations exceeding verified total; enforce currency/direction, auditable correction rather than editing reference, and reconcile historical split/void records privately. Remove misleading suffix instruction. Until genuine allocation exists, safely require one actual bank reference per receipt and route split requests to finance without auto-release.
- Acceptance: synthetic TZS 100,000 transfer allocated 60,000 and 40,000; another allocation is refused; parallel allocation never exceeds 100,000; whitespace/punctuation normalization, suffix/replay detection, goods and freight, void/reallocate, underpayment and overpayment, permissions, audit history and exact cleared bank total reconcile. No live transfer necessary for regression. Independent finance signoff before payment release.

**Answer (2 January 2027):** Confirmed, and fixed before it ever went live (update 58). A transfer is now a record of its own (`bank_transfers`: direction, whole amount, reference, day, staff), and each order or shipping price takes a part of it (`order_receipts`). All parts together are never more than the transfer. Staff ticks "This transfer is for more than one order" and writes the whole amount that the bank shows; the order page then says how much of it belongs to no order yet. A known reference with something added, like "part 2" or "-B", is refused, and so is a reference of money that came in when money goes out. A line taken back frees its part and stays to be read. Tests: `OrderMoneyTest::test_one_transfer_for_several_orders_is_never_more_than_itself`, and on a real MariaDB 25 rounds of one transfer of 200 with one part of 100 saved and three more at the same moment: exactly one more was accepted each time, never more than 200. All money is in TZS and there is one bank account, so currency and account are not stored yet; they come with a second account. Open: the owner tries it on a real transfer, and somebody who does the books says yes.

### FB-084 / FB-086 — Proposed shipping-market decision (owner approval pending)

Keep a worldwide catalogue and language/currency choices, but distinguish display/browsing from fulfilled routes. Candidate first market: Tanzania (pilot cities/lanes only after freight, handling, product dimensions and charges confirmed); candidate next markets Kenya, Uganda, Rwanda, Zambia, South Africa, UAE, UK, USA, subject to partner quotes and compliance. No country is automatically approved merely by inclusion on this list. For any unsupported or unpriced lane, allow browsing/RFQ without collecting money; own-agent checkout only with a verifiable handover location and customer acceptance of responsibilities and estimated costs. For supported Alladin shipping, obtain an itemized confirmed freight/landed-cost estimate or agreed quote before charging goods, with clear expiry/terms and refund/cancellation route if an exception remains; never represent unknown price as zero. Admin route matrix by origin warehouse, destination country/city/postcode, parcel type/dimensions, service, quote/expiry, partner and enabled state; server enforces it at checkout, not only UI. No actual carrier agreement or price verified in this follow-up. Owner still decides approved launch lanes after receiving written quotations; no marketing, production or payments activated.

## How to work

At the start of every session and before selecting the next task:
1. Fetch the latest `origin/maziku`. Read [PROJECT_NOTES.md](PROJECT_NOTES.md), [TODO.md](TODO.md), and this file. Inspect existing work and reconcile the current checkpoint; do not restart or duplicate it.
2. `PROJECT_NOTES.md` → **Next, in this order** is the authoritative milestone sequence. `TODO.md` contains detailed backlog/acceptance gates; this file holds evidence, recommendations and reviewer responses. If they conflict, stop to resolve the conflict with the owner, rather than silently changing priority.
3. Finish the active milestone before taking the next one. Within each approved priority, follow FIFO, subject to technical dependencies. New ideas and non-critical findings join the backlog. Only escalate a confirmed critical security issue, financial-integrity risk, genuine blocker, or owner-approved reprioritization. Escalation does not grant permission to deploy, spend or modify access controls.
4. Review each feedback item against the latest code/design. Confirm or refute it with evidence; do not implement unverified suggestions blindly. If a finding is already fixed, link the evidence instead of rewriting the solution.
5. Update its status and implementation response here; update the existing TODO/checkpoint when the task is accepted. Keep the original evidence and record any decision changes. Do not mark done until acceptance tests and regression checks pass and the relevant environment is identified.
6. At each completed milestone, record the commit, test commands/results, screenshots or safe evidence where useful, remaining blockers and next queued task. Distinguish implemented, tested, released and independently verified. Never claim a staging result is live.

### Status and priority

Status: `NEW`, `QUEUED`, `IN_PROGRESS`, `BLOCKED`, `READY_FOR_REVIEW`, `VERIFIED`, `DEFERRED`, `REJECTED`. Use stable IDs. Preserve history.  
Priority: `P0` confirmed urgent safety/security, financial integrity or service blocker; `P1` required approved milestone; `P2` normal improvement; `P3` optional idea. Priority labels do not override milestone dependencies.  
Every entry should include date, source/evidence, observed versus inferred impact, proposed fix, acceptance criteria, dependencies/status, and implementer's response (commit/test evidence or reason blocked/rejected). Do not put passwords, tokens, live customer data or exploit instructions in this log.

### Safety and release boundaries

- Respect existing design, D-041, international commerce, approved payment and optional shipping requirements; verify against actual source/Figma before changing.
- Use isolated staging/synthetic data for functional, load and defensive security testing. Do not run destructive tests, exploit attempts or high-volume load against live services. Escalate security concerns with remediation, not attack instructions.
- No unapproved production changes, expenses, new vendor commitments, customer-data transfers, app store submissions or signing changes. Preserve backups and rollback. Never touch `main` or `chatgpt-wip`, never force-push. Read server rules before an authorized release.

## Feedback register

### FB-001 — CJdropshipping account activated; catalogue-only integration
- **Date:** 26 December 2026, 22:56 EAT.
- **Priority:** P1 (when its supplier-sourcing milestone is reached). **Status:** QUEUED — evaluation, no implementation/deployment approval implied.
- **Dependency:** Complete outstanding admin design and device-side image search per PROJECT_NOTES.md before supplier quotes/integration. Do not interrupt the design.
- **Verified evidence:** CJ dashboard shows one API named **Alladin**, type API Key, status Activated, updated 26 December 2026 at 22:55:19 (site-displayed time). The owner generated it; the unmasked credential was neither read nor copied. Account activation is not a successful API connection. At reference commit `71ab953c46783707fcf9d7fb638307e55ac58c8d`, [SourcingProviders.php](api/app/Support/SourcingProviders.php) explicitly describes CJ as a reference-only entry; [SourcingProviderCredentials.php](api/app/Support/SourcingProviderCredentials.php) stores encrypted generic credentials and returns only field metadata. No actual provider API, freight quote or live catalogue import verified.
- **Recommendation:** Reuse Admin → Sourcing → Providers rather than building a duplicate supplier system. CJ is a promising low-MOQ source, not proven cheapest for bulk furniture. Retain 1688 and Alibaba for comparable quotations. Actual product sourcing and integration depend on commercial/technical evaluation in TODO.md.
- **Staging sequence:** Add provider-specific masked key entry, secure backend token lifecycle and Test Connection; official product search/detail/variants/stock and freight lookup; persist stable product/variant IDs, SKU, source cost/currency, MOQ/tier price, warehouse origin, stock/price freshness, weight/dimensions and rights-cleared images; admin approval and draft-only import into existing five categories; duplicate prevention, configurable margin/FX/rounding, and reconciliation. For unavailable freight or out-of-catalogue requests, present a manual quotation path, not a zero-price promise. Device-side search should precede controlled supplier image search.
- **Commercial pilot:** 10–20 draft imports, including small décor and bulky furniture at realistic quantities. Obtain comparable quotations (CJ and at least one 1688/Alibaba supplier) with the same specifications, quantities, destination and commercial terms. Verify direct freight to Dar es Salaam and separately to a confirmed Chinese consolidator, including domestic freight, fees, duties/tax responsibility, delivery times and total landed cost. Confirm catalogue/media-use rights and support terms.
- **Acceptance:** Demonstrate authenticated test connection and read-only catalogue lookup; verify credentials never leak to browser responses, Git, or logs; test expiry/refresh, rate limits, missing MOQ/stock, no shipping route, stale prices/FX, duplicate imports and authorization boundaries. Verify optional shipping and approved payment flows unchanged. Report real tests and comparable landed costs. No automatic publication/orders, real payments, live customer data, or deployment. Future order integration requires separate approval and a fail-closed sandbox configuration (`isSandbox=1` explicitly), idempotent identifiers and reconciliation before retry.
- **Provider constraints:** CJ documentation describes a baseline 50,000 points/day, image search 1,000 points, free tier generally 1 QPS, and possible suspension after 30 consecutive days with no transactions. Verify current terms at implementation; do not create artificial purchases. A suspended account requires the provider's legitimate reactivation workflow.
- **Official references:** [API key](https://developers.cjdropshipping.com/en/api/start/apikey.html), [product API](https://developers.cjdropshipping.com/en/api/api2/api/product.html), [logistics API](https://developers.cjdropshipping.com/en/api/api2/api/logistic.html), [rate limits](https://developers.cjdropshipping.com/en/api/api2/standard/limit.html), [points/access rules](https://developers.cjdropshipping.com/en/api/api2/standard/points.html), [sandbox](https://developers.cjdropshipping.com/en/api/start/sandbox.html).
- **Implementation response:** Pending. Owner enters the credential directly into a verified secure staging field when available; do not send it in chat or commit it. Record result here when the approved milestone reaches this item.

#### 26 December 2026, 23:37 EAT — event furniture sourcing pilot update
- **Owner scope:** Event furniture first. Do not expand to unrelated products. Focus on commercial-grade Chiavari/stackable banquet and folding chairs, round/rectangular banquet tables, event furniture sets, then event-related décor and lighting only. No purchase commitments or live catalogue edits.
- **CJ setup verified:** Existing Alladin API remains Activated. Created a separate **Event Furniture** collection in [CJ Favorite Products](https://www.cjdropshipping.com/mine/products/myproducts), preserved previous favorites and existing stores; saved and verified one reference product. This is a research shortlist, not approval to import or sell.
- **Search evidence:** China warehouse filtered searches for wedding chair, Chiavari chair and banquet table mostly surfaced décor, covers and unrelated household chairs/tables; no suitable commercial-grade bulk banquet chair or table was verified on those result pages. Do not treat search hit count as matching stock.
- **Actual freight reproduction:** [Rectangular, No-assembly, Thickened Folding Dining Table](https://www.cjdropshipping.com/product/rectangular-no-assembly-thickened-folding-dining-table-p-2609240243491631900.html), SPU CJYD3192172, SKU CJYD319217209IR, selected 140×80×75 cm, 20.05 kg; package shown 890×860×160 mm; metal/engineered wood. Supplier listing Yiwu Renfan Trading Co., Ltd. Factory stock displayed 9,684 for selected variant, CJ stock 0 (not a fulfillment guarantee). Qty 1 cost $42.33. CN→TZ displayed **No shipping method**, no estimated processing/delivery, but $0.00 shipping and total $42.33; **this is not free shipping or a valid landed-cost quote**. CN→CN displayed YTO China Domestic $22.72, total $65.05, estimated 1–3 days processing and 2–3 days delivery; country-only quote, not confirmed to a named consolidator. CN→US showed $95.05 freight, total $137.38, oversized caveat. This demonstrates why the importer must distinguish no route from zero freight, and quote by variant/count/destination. Commercial durability, bulk prices and actual landed cost remain unknown; do not publish the reference table.
- **Custom sourcing:** [CJ Request for Sourcing](https://www.cjdropshipping.com/mine/quickSourcing) is available; it requires product title, target price (USD), sourcing URL, purpose and description, and offers an optional paid sourcing checkbox ($27.99), left unchecked. For wholesale event furniture, obtain a source reference, indicative quantities and target price; request exact material, stackability, load rating/testing, dimensions, carton size/weight, MOQ, price tiers, branding, lead time, QC, replacement policy, domestic delivery to a confirmed consolidator, and international freight if available. Seek owner approval before sending a quote request; no request or paid service submitted.
- **Implementation response:** Queued; Claude must not change existing design priority. Use these observed product/freight data as a sanitized test fixture and independently verify in staging before promotion. No credential exposed, API call, order, payment or live Alladin changes.

**Answer (27 December 2026): first part done, update 38.** The documentation of all five providers is read (table in `TODO.md`). The provider page now asks only for the keys a provider needs and has a real connection test, with tests for an accepted key, a paused account, no answer and hidden keys. With the owner's key, sign-in and word search work. The API search confirms the finding above: decorations in plenty, hardly any event chairs. Shipping to Tanzania by the API costs more than the goods in all five products tried (table in `MILESTONES.md`), and photo search is refused for this account. Update 39, asked for by the owner: product search, shipping price per option, number and country ("no route" is said in words, never as free), and adding a product once, as a draft, with our own copies of the photos. Tests: `SourcingProductTest`. Not built: orders at CJ and following price or stock changes.

## Template for new feedback

### FB-NNN — short finding
- Date / reviewer:
- Priority / status:
- Milestone / dependencies:
- Observed evidence (commit, route, screen, screenshot, file or test, with sensitive material redacted):
- Impact / uncertainty:
- Recommendation:
- Acceptance criteria:
- Implementation response (commit, tests, environment, blocker or rejection reason):
- Independent verification:
