# Pico

**Track your investments and understand what moves them.**

Pico is a web app for people who want to understand US stocks and exchange-traded funds (ETFs). Find a company by the name you know, follow its price, and see how each investment contributes to your portfolio.

[Try the public demo](https://pico-dj1.pages.dev/) · [Run Pico locally](docs/DEVELOPMENT.md) · [How returns are calculated](docs/PORTFOLIO.md) · [Market data](docs/MARKETS.md)

**The public demo uses simulated market data.** Explore real companies and ETFs with fictional prices and volumes. Demo dates advance each weekday. Portfolio values, returns and alerts reflect those simulated prices.

## From a familiar name to a first investment

Search for **Facebook** and Pico will show **Meta (META)**. Switch between chart periods to see how the same stock can fall today and still be up for the month. If a term like *P/E ratio* is unfamiliar, select the question mark beside it for an explanation without leaving the chart.

Add Meta to your watchlist and set a price alert. When you come back, ask Pico Assistant which of your watched stocks moved the most. It uses simple rules to explain recorded price changes and alerts.

## See where your money goes

| What you want to know | Where to look |
| --- | --- |
| How many shares could I buy after fees? | **Trade Planner** lets you try a budget or share count without changing your portfolio. |
| What did I actually pay? | **Transactions** shows purchases, sales, fees, dividends, deposits and withdrawals at the amounts you enter. |
| How much have I gained or lost? | **Portfolios** separates gains from completed sales from changes in the value of shares you still hold. |
| How did my portfolio compare with the market? | **Analytics** compares your returns with a benchmark ETF you choose and accounts for deposits and withdrawals. |

## Make Pico yours

Choose Midnight, Sage or Editorial and set your preferred chart period. The main interface supports English, French, Spanish and Filipino. You can choose how dates and numbers appear independently of the interface language.

## About the data

Pico also supports delayed Alpaca prices and optional Finnhub fundamentals for a single configured owner. Public accounts never receive those private feeds. Alerts use the latest available daily price and may miss changes during the trading day.

Pico is for learning and personal recordkeeping. It does not place orders, predict prices or provide investment advice.

## License

Pico is open source under the [MIT License](LICENSE).
