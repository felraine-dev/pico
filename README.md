# Pico

**Track your investments and understand what moves them.**

Pico brings US stocks, exchange-traded funds (ETFs), and your investment records together in one place. Follow companies you recognize, try out a trade, and see how your holdings perform over time. You can keep separate portfolios for different goals and track each one in US dollars.

[Try the public demo](https://pico-dj1.pages.dev/) · [Run Pico locally](docs/DEVELOPMENT.md) · [How returns are calculated](docs/PORTFOLIO.md) · [Market data](docs/MARKETS.md)

**The public demo uses simulated market data.** Explore real companies and ETFs with fictional prices and volumes. Demo dates advance each weekday. Portfolio values, returns and alerts reflect those simulated prices.

## Explore a company

Search for **Facebook** and Pico will show **Meta (META)**. Switch between chart periods to see how the same stock can fall today and still be up for the month. If a term like *P/E ratio* is unfamiliar, select the question mark beside it for an explanation without leaving the chart.

## Follow the stocks you care about

Add Meta to your watchlist and set a price alert for a level you want to follow. Choose whether to be notified when the price reaches or rises above your target, or when it falls to or below it. In the public demo, Pico checks alerts while the app is open. You can review triggered alerts in **Notifications**.

For a quick recap, ask **Pico Assistant** “What moved most?” or “Show my alerts.” It uses simple rules to answer questions about the stocks you follow.

## See where your money goes

| What you want to know | Where to look |
| --- | --- |
| How many shares could I buy after fees? | **Trade Planner** lets you try a budget or share count without changing your portfolio. |
| What did I actually pay? | **Transactions** shows purchases, sales, fees, dividends, deposits and withdrawals at the amounts you enter. |
| How much have I gained or lost? | **Portfolios** separates gains from completed sales from changes in the value of shares you still hold. |
| How did my portfolio compare with the market? | **Analytics** compares your returns with a benchmark ETF you choose and accounts for deposits and withdrawals. |

## Try a sample portfolio

Create a portfolio and enter these example transactions in order. Pico keeps a manual record and never sends orders to a broker.

| Transaction | Cash remaining | What changed |
| --- | ---: | --- |
| Deposit $1,000 | $1,000 | Your starting balance is all cash. |
| Buy 2 shares of AAPL at $100 each with a $1 fee | $799 | The fee brings your average cost to $100.50 per share. |
| Sell 1 share at $110 with a $1 fee | $908 | You receive $109 after fees and realize an $8.50 gain. |

Open your portfolio and look under **Holdings** to see how the remaining share affects your portfolio value. Its unrealized gain or loss changes with the latest available price. The $8.50 gain from the completed sale stays the same.

## Compare your performance

A deposit can raise your portfolio balance even when your investments haven't grown. **Value history** shows the balance over time, while **Analytics** accounts for deposits and withdrawals when calculating returns.

Choose SPY, QQQ, DIA, VTI, VOO, or VXUS to compare your portfolio with a benchmark ETF. Both lines start at 0% on their first shared closing date. The chart appears once there are two matching dates. Portfolio returns include dividends you record, while the benchmark tracks price changes only.

## Make Pico yours

Choose Midnight, Sage or Editorial and set your preferred chart period. The main interface supports English, French, Spanish and Filipino. You can choose how dates and numbers appear independently of the interface language.

## Built with

Pico uses React and TypeScript for the interface, Java 21 and Spring Boot for the API, and PostgreSQL for account and portfolio records. The public demo runs on Cloudflare Pages, Render, and Neon.

See the [local setup guide](docs/DEVELOPMENT.md), [API reference](docs/API.md), and [portfolio calculations](docs/PORTFOLIO.md) for implementation details.

## License

Pico is open source under the [MIT License](LICENSE).
