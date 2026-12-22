CREATE TABLE completed_lessons (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson varchar(40) NOT NULL,
    completed_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, lesson)
);
