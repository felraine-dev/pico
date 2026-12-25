# Running Pico locally

[Back to Pico](../README.md) · [Architecture](ARCHITECTURE.md) · [API](API.md) · [Database](DATABASE.md)

These instructions use PowerShell on Windows. Start in the repository root. The demo works without market data credentials.

## 1. Install the prerequisites

- Node.js 22.12+ or 24 and npm
- JDK 21 and Apache Maven 3.9 with `JAVA_HOME` set and Maven on your PATH
- PostgreSQL 18, either installed locally or provided by Docker Desktop with Compose

## 2. Create the local configuration

Skip this step if you already have a working `.env`. Keep this file private.

```powershell
if (Test-Path .env) { throw 'Keep your existing .env' }
$secret = node -p "require('crypto').randomBytes(32).toString('base64')"
$password = node -p "require('crypto').randomBytes(32).toString('hex')"
(Get-Content .env.example).Replace('JWT_SECRET=',"JWT_SECRET=$secret").Replace('DB_PASSWORD=',"DB_PASSWORD=$password") | Set-Content .env -Encoding ascii
```

## 3. Choose one database

### Docker Compose

Start Docker Desktop and run the following command. Compose reads the credentials from `.env` and stores data in a named volume.

```powershell
docker compose up -d --wait db
```

If another database already uses port 5432, add `PICO_DB_PORT=55432` to `.env` and set `DB_URL=jdbc:postgresql://localhost:55432/pico` before starting Compose. Use `docker compose stop db` to stop the database without removing its data.

### Existing PostgreSQL installation

Start PostgreSQL. For a new setup, open psql as an administrator and run the following commands. At the password prompt, use the generated `DB_PASSWORD` from `.env`. Skip creation if the role and database already exist and set the connection values in `.env` to match.

```sql
CREATE ROLE pico LOGIN;
\password pico
CREATE DATABASE pico OWNER pico;
```

Flyway applies migrations when the backend starts.

## 4. Start the backend and frontend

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

## Backend verification

Run `mvn verify` in `backend`. For database integration tests, use a separate terminal with the backend environment loaded. Point `DB_URL` at a fresh disposable database, confirm the connection details and set `$env:PICO_TEST_DB='true'` before running verification. The tests apply migrations and create accounts and transactions. Live provider checks are optional.

Build the container with docker build -t pico-api backend. For container execution supply environment variables and a database hostname reachable from the container. Use the prod profile and HTTPS outside local development.

### Deployment checks

- Use Java 21 and the prod profile. Set FRONTEND_ORIGIN to the exact HTTPS origin without a trailing slash. Keep API documentation disabled and session cookies secure. Local HTTP requires the dev profile.
- Production frontend builds default to /api on the same origin. Route that prefix to the backend before applying the SPA fallback. Omit local VITE_API_URL overrides. Verify HTTPS, session restoration and logout in the deployed browser.
- Forwarded headers are ignored by default. When using a reverse proxy, restrict backend access to that proxy, have it replace incoming forwarding headers, and configure trusted proxy addresses for the host. Confirm that two independent clients have separate IP limits before opening registration. Apply shared traffic limits at the edge when running multiple instances.
- Use fresh disposable PostgreSQL databases for backend and browser integration runs. The production test profile needs an HTTPS FRONTEND_ORIGIN such as https://pico.example.

## Browser and performance checks

Run `npm ci`, `npm run lint` and `npm run build` from frontend. Playwright defaults to an installed Microsoft Edge. Install additional test browsers with `npx playwright install firefox webkit`. Set PICO_BROWSER to firefox or webkit for those engines. Run `npx playwright test` with port 5279 free. The layout checks use simulated accounts, reduced motion and axe accessibility checks at widths from 320 to 1280 pixels. These automated checks cover selected screens and do not establish full accessibility compliance.

For the three database-backed workflows follow the [portfolio testing setup](PORTFOLIO.md). Use a fresh illustrative test database for each browser because the three registrations consume the shared registration allowance. Run the backend in dev with FRONTEND_ORIGIN set to http://localhost:5279 and keep personal market keys out of the test environment.

For a separate local timing check use the same isolated setup with another fresh database. Run `node tests/local-load.mjs` from frontend. It creates one disposable account, warms four read endpoints and measures 15 rounds of four concurrent requests. Compare runs on the same machine with a similar workload. This small test does not measure production capacity.

## Reviewing Markets

Sign in, choose Markets and search for Apple or AAPL. Select a chart period, hover over the line and open a metric label for an explanation. Return to Dashboard for recent visits. Reloading restores a valid session until its original 15-minute expiration. Sign in again once after upgrading from the memory-only version. Use localhost for both servers during development.

By default the app runs without API keys. The 108 companies and 23 ETFs are real names with fictional price and volume series. The sample ends on June 30, 2026 and uses weekdays, including some exchange holidays. Never use it for decisions.

For an optional private connection see [market data configuration](MARKETS.md). Leave shared deployments in demo mode.

For local stock and ETF search set PICO_DIRECTORY_SYNC=true before starting the backend. See [directory setup](MARKETS.md). Markets → Directory uses the most recent successful listing snapshot. Featured prices keeps the smaller demonstration set.
