# pico. • Invest with understanding

A beginner-friendly US stock education companion. Phase 1 provides public pages, authentication, theme preferences and a protected placeholder. See [roadmap](docs/ROADMAP.md).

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
Get-Content .env | ForEach-Object { $key,$value = $_ -split '=',2; Set-Item "Env:$key" $value }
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
