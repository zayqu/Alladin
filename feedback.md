# Alladin V2 — Feedback and independent review

**Owner:** Maziku. **Repository:** zayqu/Alladin, branch `maziku` only.  
**Purpose:** One durable handover between the independent reviewer (Zayqu/ChatGPT) and the implementation agent (Claude). This file is a feedback register, not a second roadmap or permission to change production.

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
