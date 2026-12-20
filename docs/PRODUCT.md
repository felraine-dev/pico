# Pico product plan
## 2. Product overview

**Product name:** Pico

**Provisional tagline:** Invest with understanding.

**Target audience:** Beginner and intermediate stock market investors.

**Initial market:** United States stocks, with support for international markets planned for future versions.

**Operating budget:** $0 per month.

### Problem statement

Beginner investors often struggle to understand the stock market because of complicated financial terminology, market analysis, financial metrics, and investment management.

Existing investment platforms frequently present financial information without explaining its meaning, forcing beginners to independently research concepts across multiple resources.

### Proposed solution

Pico is a beginner-friendly investment companion that combines investment education, stock market exploration, automated stock monitoring, contextual financial explanations, and portfolio management in one application.

Pico should help users understand financial information rather than simply display it.

### Core product pillars

- Learn: Understand investing and financial concepts.
- Discover: Explore companies and stocks.
- Understand: Interpret financial information and market movements.
- Track: Monitor stocks, investments, and portfolio performance.

Pico is not a brokerage platform. It must not execute real trades, guarantee investment returns, or present speculative financial predictions as facts.


## 5. Application sitemap

The complete application will eventually contain the following 18 pages.

### Public pages

1. Landing page — /
2. Login — /login
3. Register — /register

### Overview

4. Dashboard — /dashboard

### Discover

5. Markets — /markets
6. Stock Details — /markets/:symbol
7. Watchlist — /watchlist

### Manage

8. Portfolios — /portfolios
9. Portfolio Details — /portfolios/:id
10. Transactions — /transactions
11. Trade Planner — /planner

### Intelligence

12. Pico Assistant — /assistant
13. Notifications — /notifications
14. Analytics — /analytics

### Education

15. Learn — /learn
16. Lesson Details — /learn/:lessonId
17. Glossary — /glossary

### Account

18. Settings — /settings

Use modals, dialogs, and side panels for secondary actions instead of unnecessarily creating additional pages.


## 8. Market data architecture

Pico will initially support US stocks.

Proposed providers:

- Finnhub for stock quotes, company profiles, and available financial information.
- Alpaca for historical market data and charts.

These providers are provisional. Their free-tier capabilities, limitations, and public data licensing must be verified before integration.

Create a provider-independent market data architecture during Phase 2.

Requirements:

- Keep API credentials on the backend.
- Never expose provider credentials to the frontend.
- Cache responses where permitted.
- Respect API rate limits.
- Avoid redundant API requests.
- Display data freshness and timestamps.
- Clearly identify delayed or end-of-day data.
- Handle unavailable data gracefully.
- Never fabricate actual stock market information.
- Clearly label mock or demonstration data.
- Do not assume free API access permits public redistribution.

Do not integrate external market APIs during Phase 1.

## 9. Pico Assistant

The initial assistant will be a rule-based monitoring engine, not a paid generative AI chatbot.

Future functionality includes:

- Significant stock price movement detection.
- User-configured price alerts.
- Watchlist monitoring.
- Portfolio concentration detection.
- Sector exposure insights.
- Portfolio milestones.
- Contextual financial explanations.
- In-app notifications.

Insights must explain observations in understandable language without presenting unsupported conclusions or guaranteed investment recommendations.

The system must account for free backend hosting limitations. Background monitoring may require an external scheduler because the backend can sleep during inactivity.

Do not implement the monitoring engine during Phase 1.

## 10. Financial calculation requirements

For future portfolio functionality:

- Use Java BigDecimal for monetary calculations.
- Use PostgreSQL NUMERIC for financial values.
- Do not use floating-point numbers for authoritative financial calculations.
- Validate transaction quantities and prices.
- Handle transaction fees.
- Handle partial stock sales.
- Prevent invalid or insufficient holdings.
- Distinguish realized and unrealized gains.
- Distinguish investment returns from cash deposits and withdrawals.
- Clearly document calculation methodologies.
- Write unit tests for financial calculations.


