# pico. • Invest with understanding

A beginner-friendly US stock education companion. Pico includes authentication, themes, a market dashboard, company search interactive stock details, watchlists, private portfolios and inline explanations. Hover over or select a circled question mark to read about a metric. See [roadmap](docs/ROADMAP.md).

## Local setup in PowerShell

Install Node 22.12+ or 24, Temurin JDK 21 and Apache Maven 3.9. Set JAVA_HOME and add Maven's bin directory to PATH. Install Docker Desktop with Compose or use PostgreSQL 18 directly. On Windows, available installers include winget install EclipseAdoptium.Temurin.21.JDK and winget install Docker.DockerDesktop.

From the repository root create a private .env once. These commands generate independent random local credentials.

```powershell
if (Test-Path .env) { throw 'Keep your existing .env' }
$secret = node -p "require('crypto').randomBytes(32).toString('base64')"
$password = node -p "require('crypto').randomBytes(32).toString('hex')"
(Get-Content .env.example).Replace('JWT_SECRET=',"JWT_SECRET=$secret").Replace('DB_PASSWORD=',"DB_PASSWORD=$password") | Set-Content .env -Encoding ascii
docker compose up -d --wait db
```

With native PostgreSQL skip Compose. Start the service and use psql as an administrator to run CREATE ROLE pico LOGIN; then use \password pico to set the password matching .env and run CREATE DATABASE pico OWNER pico; . Use a free port matching DB_URL. Flyway creates the tables automatically.

Load the environment in each new backend terminal. Maven can also run from a cached distribution if absent from PATH.

```powershell
Get-Content .env | Where-Object { $_ -match '^[A-Z_]+=' } | ForEach-Object { $key,$value = $_ -split '=',2; Set-Item "Env:$key" $value }
Set-Location backend
$mvn = (Get-Command mvn.cmd -ErrorAction SilentlyContinue).Source
if (!$mvn) { $mvn = (Get-ChildItem ~/.m2/wrapper -Recurse -Filter mvn.cmd | Select-Object -First 1).FullName }
& $mvn spring-boot:run
```

API runs at http://localhost:8080/api with Swagger UI at /swagger-ui.html in dev. In a second terminal from root run

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Visit http://localhost:5173. Optional frontend/.env.local can override VITE_API_URL per frontend/.env.example. Never put secrets in VITE variables.

## Verification

In frontend run npm run lint, npm run typecheck, npm run build and npx playwright test (Edge by default, set BROWSER_CHANNEL for Chrome). Browser tests use an isolated Vite port and simulated auth responses.

In backend run mvn verify. To include AccountsTest, first supply the backend environment above with DB_URL pointing to a dedicated disposable PostgreSQL database and set $env:PICO_TEST_DB='true'. The test migrates the schema and inserts a random account. Without this flag the test is skipped.

Build the container with docker build -t pico-api backend. For container execution supply environment variables and a database hostname reachable from the container. Use the prod profile and HTTPS outside local development.


## Reviewing Markets

Sign in, choose Markets and search for Apple or AAPL. Select a chart period, hover over the line and open a metric label for an explanation. Return to Dashboard for recent visits. Reloading restores a valid session until its original 15-minute expiration. Sign in again once after upgrading from the memory-only version. Use localhost for both servers during development.

By default the app runs without API keys. The 108 companies and 23 ETFs are real names with fictional price and volume series. The sample ends on June 30, 2026 and uses weekdays, including some exchange holidays. Never use it for decisions.

For an optional private connection see [market data configuration](docs/MARKETS.md). Leave shared deployments in demo mode.

For local stock and ETF search set PICO_DIRECTORY_SYNC=true before starting the backend. See [directory setup](docs/MARKETS.md). Markets → Directory uses the most recent successful listing snapshot. Featured prices keeps the smaller demonstration set.

## Phase 3 preview

Open Watchlist and search for a featured symbol. Set a one-time USD target or open Pico Assistant to ask about the ticker, your alerts or the largest daily moves. The bell opens Notifications. The server checks the latest available daily bars once a minute while running. A condition can fire on the first check. A cached, delayed or illustrative bar can predate the alert. This does not track every intraday crossing. Demo data is fixed. See [API](docs/API.md) and [architecture](docs/ARCHITECTURE.md).

## Phase 4 preview

Open Portfolios, create a book, then record a cash deposit before adding purchases. Transactions lets you switch books and review, edit or delete entries. Portfolio details show cash, holdings, profit and allocation. See [calculation rules and testing](docs/PORTFOLIO.md).
