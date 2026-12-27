# Alladin V2 — Development TODO

## P1 — China product sourcing API evaluation (26 December 2026)

**Status:** Pending technical and commercial evaluation; CJ key tested on 27 December (sign-in and search work); primary supplier not chosen. See [FB-001](feedback.md#fb-001--cjdropshipping-account-activated-catalogue-only-integration) for evidence and acceptance details. Keep the milestone order in [PROJECT_NOTES.md](PROJECT_NOTES.md).  
**Objective:** Source affordable, reliable China products for Alladin's international B2B, B2C and C2B marketplace. Let the admin manage approved providers, catalogues, price margins, stock, MOQ and optional shipping without recurring developer intervention.

### Candidate providers

Read on 27 December 2026 in each provider's own documentation. The same facts are shown in the admin from `api/app/Support/SourcingProviders.php`.

| Provider | What its API gives | Access and cost | Fit for Alladin |
| --- | --- | --- | --- |
| [CJdropshipping](https://developers.cjdropshipping.com/en/api/introduction.html) | Search, stock, shipping price, orders | One API key, free, [points](https://developers.cjdropshipping.com/en/api/api2/standard/points.html); paused after 30 days without a purchase | Works with the owner's key. Decorations yes, event chairs hardly, and shipping to Tanzania costs more than the goods (prices in `MILESTONES.md`) |
| [1688](https://open.1688.com/solution/detail?key=1675408994871) | Word and photo search in English, tier prices, orders inside China | Company account, approved as a purchasing service provider. Price not public | Best for chairs. An agent must ship from China |
| [Alibaba.com](https://myconnections.alibaba.com/buyer/ds/center/isv-quick-start) | Dropshipping programme: goods in warehouses in the USA, Mexico, EU, India, Vietnam | Buyer account outside China, app of type ISV-Dropshipping, approval, buyer sign-in | Low. No open search of all suppliers |
| [AliExpress](https://openservice.aliexpress.com/doc/doc.htm) | Word and photo search, stock, shipping price, orders | Buyer account, dropshipping agreement, checked developer account, app, sign-in to renew | Small quantities only, retail prices |
| [GullTrans](https://gulltrans.com/pricing) | Software for buying agents. No public API documentation | 15,000 US dollars a year for the purchasing package, API price on request | Not now |

### Decision and implementation gate

- [ ] Review current code and admin capabilities before proposing changes; preserve existing requirements, payment and checkout behaviour.
- [ ] Compare equivalent product specifications from at least two eligible suppliers. Calculate total landed cost: unit price at quantity/MOQ, domestic freight, procurement/consolidation fees, optional international freight, insurance, taxes/duties and applicable exchange rates. Compare verified quality, stock, lead time and returns. Lowest advertised unit price is not automatically lowest delivered cost.
- [ ] Verify business eligibility, API authentication, rate limits, catalogue/image rights, currencies, inventory freshness, order tracking, fees and supported destination countries. Record evidence and unresolved questions. Do not scrape or bypass restrictions.
- [ ] Recommend primary and fallback provider based on evidence. Initial preference: 1688 for wholesale, CJ for small-quantity catalogue/fulfilment, Alibaba for RFQs and factory sourcing. AliExpress and authorized agents remain optional alternatives. This is a hypothesis, not an approved vendor selection.
- [ ] Design provider adapters with a consistent product/variant identifier, SKU, currency, MOQ/tier pricing, quantities, weight/dimensions, media, delivery options and source provenance. Keep credentials server-side outside version control.
- [ ] Support admin-configured margins, exchange rates, rounding, supplier activation, review/draft import, duplicate prevention and price/stock reconciliation. Preserve optional shipping: customers can arrange their own shipping or choose Alladin logistics. Do not hard-code Tanzania, a currency, or a single shipping company.
- [ ] Test in isolation using permitted sandbox or synthetic data; cover price/stock changes, missing MOQ, duplicate imports, rate limits, failures, stale currency rates, retries and reconciliation. No automatic live publication, purchasing, customer-data sharing or payment.
- [ ] Submit a concise decision record with verified access, sample landed-cost comparison, integration effort, remaining risks and recommendation. Obtain owner approval before expenses, provider commitments, implementation against live services, or deploying changes.

**Scope:** Documentation and evaluation backlog only. Do not restart completed work, change production, run a native app build, or modify signing. Follow the existing priority queue and dependency order. Any code work requires a separate approved scope on the owner-authorized branch `maziku`; do not alter `main` or `chatgpt-wip`, and never force-push.
