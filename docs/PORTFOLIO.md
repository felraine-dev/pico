# Portfolio methodology

Pico tracks manual records in USD. It never submits orders. Enter deposits before purchases and record same-day events in their actual order. The ledger replays oldest date first, breaking ties by insertion order. Adding a backdated entry is rejected if any later balance would become negative.

## Calculations

- Net deposits equal deposits less withdrawals. They change cash and never count toward profit.
- Cash receives deposits, sale proceeds after fees and credited dividends. Purchases plus fees and withdrawals reduce cash. Record reinvestment as a dividend followed by a purchase.
- Quantity and unit price allow six decimals. Fees and cash amounts use cents. Java BigDecimal rounds trade gross, released basis and each holding’s value to cents using half-even rounding.
- Purchases add gross cost plus fees to remaining basis. Average unit cost equals remaining basis divided by remaining shares. The displayed unit cost is rounded to six decimals.
- A partial sale releases the proportion of remaining basis corresponding to the quantity sold. A final sale releases the full residual basis. Realized profit is net sale proceeds less released basis.
- Unrealized profit equals the value of open shares at the latest available close less their remaining basis. Portfolio value equals cash plus the sum of holding values. Total gain equals portfolio value less net deposits, also equal to realized profit plus unrealized profit plus dividends.
- Allocation divides each position’s value and cash by total value. Rounded percentages may not sum to exactly 100%. A zero total has no allocation.

## Data limitations

Pico accepts US directory symbols. The illustrative feed covers only featured symbols. A missing price leaves total value, total gain, total unrealized profit and allocation unavailable. Individual costs, cash, dividends and realized results remain available. The interface labels the active quote source and dates. Demo valuations use fictional prices. Prices may be delayed or from different dates, including dates before a recorded purchase. Automatic corporate actions, currency conversion and tax-lot accounting are outside this version. Enter quantities and prices adjusted for splits.

## Local checks

Run Maven verify with PICO_TEST_DB=true on a disposable database for the API integration test. The calculation tests always run. To exercise the browser workflow, start a second dev backend at http://localhost:18081 with a fresh isolated database, illustrative feed and FRONTEND_ORIGIN=http://localhost:5279. Set VITE_API_URL=http://localhost:18081/api and PICO_PORTFOLIO_E2E=true for the Playwright run. The test registers a temporary account and records transactions.

## Corrections and percentages

Editing preserves insertion order for same-day records. Confirmed edits and deletions replay the whole book. If any balance would become negative the entire change rolls back. Deleted records cannot be restored automatically.

Total gain as a percentage divides dollar gain by positive net deposits. This simple ratio is sensitive to withdrawals and the timing of deposits. It is neither annualized nor time-weighted. Realized gain uses cumulative sold basis. Open gains use the remaining basis for the portfolio or the individual holding. Zero and negative denominators omit the percentage.

## Recent value history

The chart uses the most recent 16 available observations at most. The overview feed covers about two weeks. For each market date Pico replays all entries through that date and sums cash and same-day closing values. Missing prices for open positions produce gaps. Cash-only transaction dates can also appear. The chart uses equally spaced observations and includes deposits and withdrawals. The summary can differ from the last plotted date because it includes newer entries using the latest available quotes.

## Phase 6A analytics

The comparison uses up to 16 recent valuations. Each ETF comparison starts at the first shared close with positive portfolio value. Multiply successive (ending value + withdrawals) / (starting value + deposits) factors and subtract one for cumulative return. This approximates transfer timing between shared closes, including across missing prices. Zero capital leaves growth unchanged. Recorded dividends and fees affect returns. ETF changes use prices only. The value history separately includes transfers.

Open holdings rank by unrealized gain relative to remaining basis, over potentially different ownership periods. Lifetime dividend totals include sold positions. Sector weights include cash and use catalog classifications, with ETFs grouped separately and no underlying exposure estimates. Missing holding prices suppress allocation.

The configured Alpaca owner gets additional recent closing prices for open positions and recent sales outside the featured catalog. Missing quotes are identified by symbol. Purchase costs never substitute for market prices.

Portfolio and Analytics refresh every three minutes while visible. On weekends and market holidays, the current balance uses the latest available close per holding and includes newly recorded transactions. History waits for actual closes before valuing those positions. Missing prices never change manual execution prices.

## Trade Planner

Simulations have no portfolio writes or order execution. Budget sizing rounds (budget − buy fee) / entry price down to six decimal places. Gross buy and sale values round to cents using half-even rounding. New basis equals prior total basis plus gross purchase and buy fee. Average cost divides new basis by total shares. The optional exit sells all shares. Profit subtracts sale fee and total basis from gross proceeds. Return is profit divided by total basis as a percentage. Taxes and slippage are excluded.
