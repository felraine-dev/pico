CREATE TABLE watches (
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    personal boolean NOT NULL,
    symbol text NOT NULL,
    direction text CHECK (direction IN ('ABOVE','BELOW')),
    target numeric(12,2) CHECK (target > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id,personal,symbol),
    CHECK ((direction IS NULL) = (target IS NULL))
);

CREATE TABLE notifications (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    personal boolean NOT NULL,
    symbol text NOT NULL,
    kind text NOT NULL CHECK (kind IN ('ABOVE','BELOW','GAIN','LOSS')),
    target numeric(12,2),
    bar_day date NOT NULL,
    seen boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX inbox ON notifications(user_id, personal, created_at DESC);
CREATE UNIQUE INDEX daily_move ON notifications(user_id, personal, symbol, bar_day)
    WHERE kind IN ('GAIN','LOSS');
