# Architecture
Vite serves a strict React SPA. React Router separates the public layout from ProtectedShell. React Hook Form and Zod validate before TanStack mutations. The API client sends JSON and explicit bearer headers. ThemeProvider coordinates the current session and theme.

Spring Boot is a modular monolith. SecurityConfig authenticates requests before AuthController validates DTOs and accesses the user repository. Account maps two PostgreSQL tables. Flyway owns schema evolution and Hibernate validates it. SpringDoc is dev-only.

Future market providers belong behind backend interfaces. Verify licensing, redistribution, delays and quotas before integrating. Cache only permitted responses, show timestamps and retain provider keys on the server. Future hosting targets Vercel, Render and Neon within free tiers.

MarketController reads a fixed catalog. MarketService coordinates the MarketFeed interface, Caffeine single-load caching and chart sampling. ExampleFeed and AlpacaFeed implement price data. Fundamentals provides optional Finnhub metrics. TrafficFilter applies address limits before JWT processing and account limits afterward. React Query handles authenticated GETs with automatic retries disabled. Recent visits are held by ProtectedShell and disappear on logout.

Monitor checks watches every minute while Spring runs, using a single cached overview for eligible users. It locks watches per account after the provider call. A matched target creates a notification and disarms in the same transaction. Missing bars leave rules unchanged. WatchFeed limits symbols to the featured collection. Personal monitoring is owner-only. The bell polls every 20 seconds, including in background tabs when browser timers permit, and rechecks when the tab becomes visible. Assistant replies use local rules over authenticated data. Questions stay in page memory.

PortfolioController scopes reads and mutations to JWT subjects. Ledger replays recorded entries using BigDecimal. Only the configured owner can use personal quotes. Other accounts retain their own records with unpriced holdings when a private feed is configured. No quotes or derived valuations are persisted.

Market and portfolio views share the Info component. Explanations are bundled with the UI and require no API calls.

The signed-in shell keeps a memoized AppHeader outside the routed content. The notification subscription and account menu stay mounted across page changes.

The landing page loads first. React loads authentication, the protected shell and individual features on demand. HeaderFrame shares the logo and scroll behavior across public and authenticated pages without importing account data or translations into the landing bundle.
