CREATE TABLE users (
    id uuid PRIMARY KEY,
    full_name varchar(100) NOT NULL,
    email varchar(254) UNIQUE NOT NULL CHECK (email = lower(email)),
    password_hash varchar(60) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE user_preferences (
    user_id uuid PRIMARY KEY REFERENCES users ON DELETE CASCADE,
    theme varchar(16) NOT NULL CHECK (theme IN ('midnight','sage','editorial'))
);
