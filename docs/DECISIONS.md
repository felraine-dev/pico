# Decisions
- Use BCrypt cost 12 and a random Base64 signing key of at least 32 decoded bytes. HS256 tokens last 15 minutes. Memory-only storage limits persistent exposure. Reload ends the browser session. Logout clears local state, but a copied token remains usable until expiry. XSS remains a risk. Reassess refresh, revocation, throttling and CSP before public deployment.
- Bearer headers are explicit. No cookie authentication. CSRF exclusion is limited to /api/**. Revisit before introducing cookies. Allow only the configured frontend origin.
- Registration signs the user in and adopts the current theme. Login restores the database preference. Local storage retains the last applied theme after logout. A failed update restores the previous theme.
- Branding and market providers remain provisional. No paid dependencies or public data distribution approved.
