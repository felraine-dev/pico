# JSON API
POST /api/auth/register takes fullName (1–100), email (max 254), password (12 characters minimum, 72 UTF-8 bytes maximum) and theme. Returns 201 or 409 for duplicate email.
POST /api/auth/login takes email and password. Returns 200 or 401. Both successes return token, expiresAt (UTC) and user containing fullName, email and theme.

Send Authorization with Bearer followed by the token for private user routes.
GET /api/users/me returns the current user. PATCH /api/users/preferences takes a theme of midnight, sage or editorial and returns the updated user. Both return 200. Invalid bodies return 400. Missing or expired authentication returns 401. Do not depend on an error body.

## Market routes
All six GET routes require a Bearer token. In personal mode they also require the configured account UUID. Directory search queries PostgreSQL and returns up to 25 active listings per page. Featured prices are a separate subset. A curated aliases array links familiar brands and products to their listed company. Names are case and punctuation insensitive. Exact symbols have priority.

| Path | Result |
|---|---|
| /api/markets/overview | source and stocks with company, latest daily bar, previous close and trend |
| /api/markets/search?q=apple | first page of profiles, q optional up to 50 characters. Supply page=1 and optional kind=Stock or kind=ETF for an envelope containing items, total, page and asOf |
| /api/stocks/AAPL/profile | symbol, name, sector, about |
| /api/stocks/AAPL/quote | same envelope as overview, one stock |
| /api/stocks/AAPL/history?range=1M | source and up to 601 time/value pairs in Unix seconds and USD |
| /api/stocks/AAPL/metrics | volume average, low, high, through date and optional fundamentals |

Ranges are 1D, 1W, 1M, 3M, 6M, 1Y, 5Y and Lifetime. Invalid input returns 400, missing authentication 401, disallowed account 403, unknown ticker 404, client throttling 429 with Retry-After seconds and feed failure 503. Missing instruments may have null latest prices. Missing fundamentals are null.

Browser login and registration also set pico_session scoped to /api/auth/session. POST /api/auth/session with X-Pico-Session set to 1 returns the original session with the current user profile or an empty response if no cookie is present. Invalid tokens return 401. POST /api/auth/session/logout with the same header clears that cookie. Send credentials on these requests. Market and user endpoints still require explicit bearer tokens.

## Intelligence
Bearer authentication and personal feed restrictions apply. GET /api/intelligence returns source, watches and the newest 50 notices. PATCH /api/intelligence/watch takes an uppercase featured symbol and action WATCH, REMOVE, ALERT or CANCEL. Only ALERT takes direction ABOVE or BELOW (inclusive) and a positive USD target with up to two decimals. WATCH returns 409 at 20 symbols. PATCH /api/intelligence/read takes a notification UUID in id. Successful writes return 200 with an empty body.

## Phase 4
All portfolio endpoints require bearer authentication. GET /api/portfolios returns the caller’s books. POST a name (1–60 characters) there to create one. GET /api/portfolios/{id} returns the book, summary, quote source and entries ordered newest transaction date first. Another user's book returns 404.

POST /api/portfolios/{id}/entries with revision, day (ISO date), kind, amount and fee. BUY and SELL also require symbol and quantity. Their amount is the execution price per share. DIVIDEND requires a symbol and the total credited. DEPOSIT and WITHDRAW take a cash amount. Cash entries require a zero fee. POST /api/portfolios/{id}/undo with revision and entryId to reverse the most recently recorded entry. Success returns an empty 200. Reload after a stale revision (409). Invalid ledger changes return 422 without changing the book.

Portfolio detail includes history (day and nullable value), summary gainPct, realizedPct and openPct, and holding gainPct. Percentages use percentage points. PATCH /api/portfolios/{id}/entries/{entryId} takes the complete creation payload including revision. POST /api/portfolios/{id}/remove takes entryId and revision. Both revalidate the edited ledger and reject invalid balances with 422.

## Phase 6A

GET /api/portfolios/{id} includes analytics for the authenticated owner. comparisons maps ETF symbols to dated portfolio and benchmark percentage changes. sectors maps labels to percentage weights and income maps symbols to recorded lifetime USD dividends. Empty collections indicate unavailable or absent data.

## Phase 6B

Authenticated POST /api/planner accepts exactly one of shares or budget, plus entry, buyFee, sellFee, held and basis. Use zero for unused fees and existing position fields. Optional exit enables sale estimates. All prices are manual USD amounts. Response fields are shares, cost, remaining, totalShares, totalBasis, average, proceeds, profit and percent. Invalid inputs return 400 or 422.

## Settings

PATCH /api/users/profile accepts fullName. PATCH /api/users/options accepts language (en, fr, es or fil), locale, chartRange, rising, advanced, alerts and moves. Both return the updated profile. PATCH /api/users/password takes currentPassword and newPassword and signs out all sessions on success. GET /api/users/sessions lists the active sessions of the current user. PATCH the same route with an id to revoke one session or a null id to revoke all.

## Access and request limits

The browser routes `/dashboard` and `/markets` redirect guests to login. The server independently checks each private request. Account routes allow only the documented GET and PATCH operations. Other operations are denied by default.

Login allows five requests per minute per client IP and registration allows three per 15 minutes. Password changes allow five requests per account per minute. These limits use a local guard plus a PostgreSQL sliding window shared across instances and restarts. Other requests share a 120 per minute IP limit. Authenticated requests also have per-account limits, including ten stock history requests per minute across symbols. A 429 response includes `Retry-After` in seconds.

General traffic and market data counters are local to each instance. Verify client addresses and configure shared edge limits before scaling out.
