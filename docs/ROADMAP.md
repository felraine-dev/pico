# Pico roadmap
Phase 1 complete. Phase 2 merged through PR #1. Dashboard, scheduled Nasdaq directory, paginated search, catalog, search, price history, metric explanations, throttling and optional personal adapters implemented. All 10 backend tests passed with isolated PostgreSQL and live provider checks enabled. All 11 browser tests passed in the full run, and the revised login waves test passed separately. Local Edge walkthrough verified all periods and a real HTTP 429. Alpaca delayed SIP overview and history passed a local provider check. Finnhub passed a combined controller test with live Alpaca data. Pending exchange clock, broader price coverage and public data rights. Phase 3 merged through PR #2. Private watchlists, one-time price alerts, scheduled monitoring, in-app notifications and a rule-based assistant with watchlist insights are implemented. All 15 browser tests and 11 backend tests passed locally, including isolated PostgreSQL and live provider checks. Frontend lint and production build passed.
## 12. Development roadmap

### Phase 1 — Foundation and Authentication

Day 1:

- Initialize the monorepo.
- Establish frontend and backend architecture.
- Configure PostgreSQL.
- Implement authentication.
- Implement the three-theme system.
- Create reusable layout components.
- Build Landing, Login, and Register pages.

### Phase 2 — Markets

Acceptance criteria for stock charts and market APIs

- Label the longest range **Lifetime**. Show the earliest available date and disclose partial history. Use bounded, aggregated data for long ranges.
- Require a valid JWT on explicitly allowed market routes. Keep provider keys server-side. Validate symbols, search length, intervals, pagination and result sizes before any provider call.
- Enforce per-account and IP request limits with stricter budgets for expensive operations. Rate-limit login and registration separately. Return 429 with Retry-After when a client exceeds its limit.
- Cap total upstream calls and concurrency per provider across users. Reserve headroom within confirmed free quotas. Coalesce identical requests, enforce timeouts and cache only where licensed. Show timestamped stale data where permitted or a clear unavailable state when capacity runs out.
- Test missing and expired credentials, invalid input, bursts and concurrent duplicate requests with a stub provider. Verify rejected requests consume no upstream quota and normal access resumes after cooldown. Track throttling without logging credentials.

Day 2:

- Dashboard.
- Markets.
- Stock Details.
- Market data integration.
- Stock search.
- Historical charts.
- Contextual financial explanations.
- API caching.

### Phase 3 — Intelligence

Day 3:

- Watchlist.
- Pico Assistant.
- Notifications.
- Price alerts.
- Stock monitoring engine.

### Phase 4 — Portfolio

Merged through PR #3. Manual USD transactions, weighted-average holdings, realized and unrealized results, dividends and allocation are implemented. Added confirmed edits and deletions, percentage gains, recent value history and allocation ring. All 16 browser tests passed. All 17 backend tests passed with isolated PostgreSQL and live Alpaca and Finnhub checks. Frontend lint and build passed. See [portfolio methodology](PORTFOLIO.md).

Day 4:

- Portfolios.
- Portfolio Details.
- Transactions.
- Holdings calculations.
- Profit and loss calculations.
- Asset allocation.

### Phase 5 — Contextual help

Merged through PR #4. Explain stock metrics and portfolio calculations beside their labels. The standalone course and glossary were retired after local review.

### Phase 6 — Analytics and Trade Planner

Merged through PR #5.

Day 6:

- 6A — Analytics. Transfer-adjusted ETF comparisons, value history, sector and asset allocation, open holding rankings, dividend income and largest position weight.
- 6B — Trade Planner. Hypothetical scenarios, average cost, position sizing and profit or loss calculators.
- Responsive layouts for analytics and planning. No trade execution or price predictions.

### Phase 7 — Settings and Personalization

First local review covers profile names, security and session controls, themes, guidance, notification controls, dashboard defaults and regional formats. English, French, Spanish and Filipino are available for core signed-in screens. Further translation coverage remains pending.

- Expand the existing appearance-only Settings page into accessible sections.
- Profile and account details.
- Security, including password changes and session management.
- Appearance, including themes and beginner or advanced display modes.
- Language and region, including language selection and date and number formats. Confirm supported translations before release.
- Notification preferences for price alerts and daily moves.
- Dashboard preferences and saved defaults across devices.

### Phase 8 — Testing and Deployment

Day 8:

- Security testing.
- Financial calculation testing.
- Integration testing.
- Cross-browser, accessibility and mobile checks.
- Bug fixes.
- Performance and load testing.
- Docker verification and public demo data licensing review.
- Deployment.
- Documentation.
- Portfolio case study.
- GitHub release tagged v1.0.0.

The eight-day timeline is a target. Prioritize correctness and core functionality over completing optional features.
