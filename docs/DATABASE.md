# PostgreSQL
V1 creates users with UUID primary key, full_name, unique lowercase email, BCrypt password_hash and created_at. user_preferences.user_id is both primary key and cascading foreign key to users.id. The account mapping writes both rows in one transaction. Theme is constrained to midnight, sage or editorial. Updates identify the account exclusively from the JWT subject.

Add numbered migrations instead of editing applied scripts. Future money values use NUMERIC with Java BigDecimal.

V2 adds instruments (unique symbol, exchange, kind, normalized name and active flag), instrument_aliases (searchable names linked to instrument IDs) and directory_state (source timestamp and successful check time). A transaction locks the state row while replacing a snapshot. Missing symbols remain inactive. Ticker changes appear as a removal and addition. Symbol reuse and issuer continuity require a stable external identifier before using this table for portfolio history.

V3 adds watches and notifications scoped to the authenticated user and feed mode. Removing a watch also removes its optional target. Notification history remains. The unique daily movement index prevents repeated notices for the same symbol and bar date. Targets use NUMERIC(12,2). No provider prices are stored. The inbox displays 50 records. Set a retention policy before public deployment.

V4 adds portfolios and portfolio_entries. Names are unique per owner ignoring case. The portfolio row lock serializes writes and revision prevents duplicate submissions from the same snapshot. Monetary amounts and fractional shares use NUMERIC. Records replay by date and then insertion ID. All writes validate balances before commit. See [portfolio methodology](PORTFOLIO.md).

V5 was applied during local review. Keep the migration for Flyway compatibility and preserve previously saved completions. Pico no longer reads or writes completed_lessons.

V6 extends user_preferences with regional display, chart, dashboard, guidance and notification preferences. login_sessions stores a random session ID, owner and timestamps. No raw tokens are stored. Expired sessions are removed on subsequent sign-ins.

V7 adds user_preferences.language. Existing fr-FR accounts start in French. Regional format changes are independent thereafter.

V8 allows es and fil interface language codes and preserves existing language and regional preferences.

V9 adds auth_limits for login, registration and password changes. Each row holds a digest of the client IP or user ID and operation, plus at most five recent request timestamps. Treat these identifiers as sensitive. A scheduled job deletes buckets idle for over 15 minutes every 15 minutes. Use a fresh test database per integration run because restarting the server preserves these limits.
