# PostgreSQL
V1 creates users with UUID primary key, full_name, unique lowercase email, BCrypt password_hash and created_at. user_preferences.user_id is both primary key and cascading foreign key to users.id. The account mapping writes both rows in one transaction. Theme is constrained to midnight, sage or editorial. Updates identify the account exclusively from the JWT subject.

Add numbered migrations instead of editing applied scripts. Future money values use NUMERIC with Java BigDecimal.

V2 adds instruments (unique symbol, exchange, kind, normalized name and active flag), instrument_aliases (searchable names linked to instrument IDs) and directory_state (source timestamp and successful check time). A transaction locks the state row while replacing a snapshot. Missing symbols remain inactive. Ticker changes appear as a removal and addition. Symbol reuse and issuer continuity require a stable external identifier before using this table for portfolio history.
