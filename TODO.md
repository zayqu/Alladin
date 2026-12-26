# Alladin V2 — Development TODO

## P1 — China product sourcing API evaluation (26 December 2026)

**Status:** Pending technical and commercial evaluation; CJ account API key activated 26 December, but no working provider integration or primary supplier selection verified. See [FB-001](feedback.md#fb-001--cjdropshipping-account-activated-catalogue-only-integration) for evidence and acceptance details. Keep the milestone order in [PROJECT_NOTES.md](PROJECT_NOTES.md).  
**Objective:** Source affordable, reliable China products for Alladin's international B2B, B2C and C2B marketplace. Let the admin manage approved providers, catalogues, price margins, stock, MOQ and optional shipping without recurring developer intervention.

### Candidate providers

| Provider | Best fit | API / access to verify |
| --- | --- | --- |
| [1688](https://www.1688.com/) | Domestic Chinese wholesale and factory-level purchasing | [Alibaba Open Platform](https://aop.alibaba.com/) and [cross-border sourcing agreement](https://terms.alicdn.com/legal-agreement/terms/b_end_product_protocol/20231024161027594/20231024161027594.html); apply for appropriate business/partner access and confirm data-use rights, endpoints and costs. |
| [CJdropshipping](https://developers.cjdropshipping.com/en/summary/) | Small quantities, catalogue and fulfilment | Documented product, stock, order and freight APIs; confirm availability, shipping routes and [points/access rules](https://developers.cjdropshipping.com/en/api/api2/standard/points.html). Access may be restricted after inactivity; do not assume permanently free. |
| [Alibaba.com](https://www.alibaba.com/) | Large B2B orders, quotations and custom manufacturing | Confirm buyer-side catalogue/procurement access; seller/ERP APIs do not imply unrestricted buyer product search. |
| [AliExpress](https://openservice.aliexpress.com/) | Low-MOQ and retail sourcing | Official developer platform; verify eligible endpoints, supplier/affiliate/dropship terms and pricing. |
| [GullTrans](https://gulltrans.com/) | Assisted 1688 purchasing, consolidation, warehousing and shipping | Provider advertises API capabilities; confirm official documentation, actual access, coverage, contract and all fees before integration. |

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
