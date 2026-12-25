# Decisions
- Use BCrypt cost 12 and a random Base64 signing key of at least 32 decoded bytes. HS256 tokens last 15 minutes. A path-scoped HttpOnly SameSite=Strict cookie restores the original session on refresh. Logout revokes the cookie session. Every signed token must match a live account session in PostgreSQL. Changing a password revokes all sessions. XSS remains a risk. Reassess refresh, revocation, throttling and CSP before public deployment.
- Bearer headers are explicit. The session restore and logout POST endpoints require X-Pico-Session and rely on strict origin CORS and same-site cookies. Production requires HTTPS and same-site frontend and API hosts. The dev profile allows HTTP for localhost. Allow only the configured frontend origin.
- Registration signs the user in and adopts the current theme. Login restores the database preference. Local storage retains the last applied theme after logout. A failed update restores the previous theme.
- Branding and market providers remain provisional. No paid dependencies or public data distribution approved.

- The shared collection uses fictional data and three ETF proxies. Provider access is opt-in and single-owner because free provider terms do not authorize a public market feed. See MARKETS.md.
- Use market dates for daily bars and New York time for intraday points. Lifetime shows the available span with both endpoints preserved. No live open/closed indicator until an authoritative exchange calendar or clock is integrated.

- Phase 3 uses a hybrid dated insights feed and rule-based Q&A. Start with one watchlist per account and feed, one inclusive one-shot USD target per symbol and automatic absolute daily moves of at least 3%. These are initial defaults. No paid assistant, predictions, background browser permissions or external delivery.

- Phase 4 uses manual USD records, explicit deposits, no borrowing or shorting, weighted-average basis, fractional shares and confirmed edits and deletions for any entry. This first version supports 20 portfolios per account and 5,000 entries per portfolio. See [calculation rules](PORTFOLIO.md).

- Phase 5 uses inline help instead of a separate course. Learning progress endpoints are retired.

- Phase 6B uses a stateless USD calculator. Users enter scenario prices and optional prior shares and total basis manually. No brokerage connection, live price default or prediction is involved.
