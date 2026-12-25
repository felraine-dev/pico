ALTER TABLE user_preferences
    ADD COLUMN locale varchar(12) NOT NULL DEFAULT 'en-US',
    ADD COLUMN chart_range varchar(10) NOT NULL DEFAULT '1M',
    ADD COLUMN advanced boolean NOT NULL DEFAULT false,
    ADD COLUMN rising boolean NOT NULL DEFAULT true,
    ADD COLUMN alerts boolean NOT NULL DEFAULT true,
    ADD COLUMN moves boolean NOT NULL DEFAULT true;

CREATE TABLE login_sessions (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    started_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_owner ON login_sessions(user_id);
CREATE INDEX sessions_expiry ON login_sessions(expires_at);
