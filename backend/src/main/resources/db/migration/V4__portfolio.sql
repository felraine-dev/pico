CREATE TABLE portfolios (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    name varchar(60) NOT NULL CHECK (btrim(name) <> ''),
    revision int NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX portfolio_names ON portfolios(user_id, lower(name));

CREATE TABLE portfolio_entries (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    portfolio_id uuid NOT NULL REFERENCES portfolios ON DELETE CASCADE,
    day date NOT NULL,
    kind text NOT NULL CHECK (kind IN ('DEPOSIT','WITHDRAW','BUY','SELL','DIVIDEND')),
    symbol varchar(12),
    quantity numeric(15,6),
    amount numeric(16,6) NOT NULL CHECK (amount > 0),
    fee numeric(12,2) NOT NULL CHECK (fee >= 0),
    CHECK ((kind IN ('DEPOSIT','WITHDRAW')) = (symbol IS NULL)),
    CHECK ((kind IN ('BUY','SELL')) = (quantity IS NOT NULL)),
    CHECK (quantity > 0),
    CHECK (fee = 0 OR kind IN ('BUY','SELL'))
);
CREATE INDEX portfolio_chronology ON portfolio_entries(portfolio_id, day, id);
