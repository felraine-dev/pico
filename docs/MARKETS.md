# Market data modes

The default PICO_FEED=demo runs locally and requires no provider account. The chart and percentage changes are synthetic. Company descriptions are a hand-curated introduction. Featured prices cover this collection only. Directory search runs independently. SPY, DIA and QQQ are ETF proxies, not index levels.

## Personal connection

1. Keep the server bound to localhost. Create a Pico account in demo mode. Find its UUID in your own Pico database with a parameterized lookup or this psql command using your email in place of the example.

    SELECT id FROM users WHERE email = 'you@example.com';

2. Check your current provider agreement, eligibility, allowed personal display and short-lived in-memory caching before connecting. Use free credentials only. Keep the application in demo mode if those permissions are uncertain. Never enable this feed for public distribution.
3. In the private backend environment set PICO_FEED=alpaca, PICO_MARKET_USER to the account UUID, ALPACA_KEY and ALPACA_SECRET to your personal credentials. Optionally set FINNHUB_KEY for trailing earnings, P/E and margin where available. Avoid real-money trading credentials. Restart Spring Boot after changing variables. Other users will receive 403 on market routes. No provider secrets belong in the frontend or repository.
4. Confirm the source changes to Alpaca SIP and verify quotes, dates and one intraday chart against the provider. Check trailing fundamentals separately. A missing or denied response must never silently substitute fictional data. Return to demo mode by changing PICO_FEED and restarting.

## Sources and limits

[Alpaca Basic](https://docs.alpaca.markets/docs/about-market-data-api) documents 200 historical calls per minute, IEX real-time coverage and limited historical access since 2016. Pico requests [historical bars](https://docs.alpaca.markets/reference/stockbars) from SIP with a 16-minute cutoff and split adjustment. Daily values are the latest available daily bars, not streaming quotes. Five-minute bars use the latest available New York date and can include extended hours. [Redistribution is restricted](https://alpaca.markets/support/redistribute-alpaca-api).

[Finnhub pricing](https://www.finnhub.io/pricing) lists a personal free plan and 60 calls per minute. Pico reads only optional basic financials from the [API](https://finnhub.io/docs/api). Alpaca was verified locally against the delayed SIP feed. Finnhub trailing P/E, EPS and net profit margin were verified with AAPL, MSFT and NVDA. To repeat the combined external test, load both sets of credentials and set PICO_CHECK_FINNHUB=true for one run of mvn -Dtest=FinnhubConnectionTest test in backend. To repeat the optional external check with the Alpaca variables loaded, set PICO_CHECK_ALPACA=true for one run of mvn -Dtest=AlpacaConnectionTest test in backend.

## Controls

- One backend instance uses sliding windows. Per IP, registration allows 3 attempts per 15 minutes, login 5 per minute and other requests 120 per minute. Per account, history allows 10 per minute, overview 15 and other endpoints 30 per final path segment. Limits count all attempts including successes. The address comes from the direct peer. Configure trusted proxies and shared limits before scaling.
- Upstream ceilings per process are 100 calls per minute and four concurrent loads for prices, 30 and two for fundamentals. Caffeine combines concurrent loads per key and expires entries after three minutes. Calls use bounded timeouts. Unavailable data yields a retry state or a missing metric.
- Only allowlisted symbols and ranges can initiate provider work. The backend rejects truncated provider pages. Long histories are sampled to at most 601 closing prices, which may omit intermediate peaks. Annual ranges use all available daily highs and lows over 52 weeks. Daily changes compare the latest two closes. Average volume uses up to 30 trading sessions.

## Owner access alongside a public demo

The default remains `PICO_FEED=demo`. Demo prices follow a deterministic weekday series through the current New York date. Fictional weekdays may include exchange holidays.

Where provider terms permit private hosted use, set `PICO_FEED=alpaca` and `PICO_PUBLIC_DEMO=true` together on the backend. Set `PICO_MARKET_USER` to the owner's account UUID from that deployment and supply the server-side provider credentials described above. Keep directory sync disabled on shared deployments. The free profile requires the public demo switch when Alpaca is enabled.

Only the configured UUID receives provider data. Other accounts retain simulated prices. Watchlists and notifications are separate for each feed. Recorded portfolio entries stay in place and are valued using the account's active feed. A provider outage never switches the owner to demo prices. Verify both account types after deployment.

## Local directory synchronization
Set PICO_DIRECTORY_SYNC=true in the private backend environment and restart. No provider account is needed for the [Nasdaq Trader file](https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqtraded.txt). The scheduler checks at startup and hourly, refreshing when the last success is 24 hours old or a new date has reached 7 pm New York time. Failed imports retry at the next check. The file creation time appears in Markets. See [field definitions](https://www.nasdaqtrader.com/trader.aspx?id=symboldirdefs).

Checks include header and trailer shape, row counts, expected symbols, source timestamp, duplicates and unexpected losses above five percent. Listings are filtered by test flag, symbol format, ETF flag and security name. Stock classification is approximate. Other securities such as closed-end funds can remain, and unusual symbols may be excluded. This is not an OTC feed. Aliases are curated separately and the job does not infer corporate actions.

The 131 featured symbols seed a new database. After a successful sync, turning off the job retains imported records. Keep this database private. Use a fresh demo database with sync disabled for shared deployment unless distribution rights have been established. Set PICO_DIRECTORY_SYNC=false for isolated tests.
