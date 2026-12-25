CREATE TABLE auth_limits (
    bucket bytea PRIMARY KEY,
    hits timestamptz[] NOT NULL
);
CREATE INDEX auth_limits_latest ON auth_limits ((hits[1]));
