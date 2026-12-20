CREATE TABLE instruments (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    symbol text NOT NULL UNIQUE,
    name text NOT NULL,
    exchange text NOT NULL,
    kind text NOT NULL CHECK (kind IN ('ETF','Stock')),
    search_name text NOT NULL,
    active boolean NOT NULL DEFAULT true
);
CREATE INDEX instruments_active_symbol ON instruments(symbol) WHERE active;
CREATE INDEX instruments_name ON instruments(search_name text_pattern_ops) WHERE active;
CREATE TABLE instrument_aliases (
    instrument_id bigint NOT NULL REFERENCES instruments(id),
    alias text NOT NULL,
    normalized text NOT NULL,
    PRIMARY KEY(instrument_id,alias)
);
CREATE INDEX aliases_lookup ON instrument_aliases(normalized text_pattern_ops);
CREATE TABLE directory_state (
    singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
    source_time timestamptz,
    checked_at timestamptz
);
INSERT INTO directory_state DEFAULT VALUES;
