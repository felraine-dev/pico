ALTER TABLE user_preferences
    DROP CONSTRAINT user_preferences_language_check,
    ALTER COLUMN language TYPE varchar(3);
ALTER TABLE user_preferences ADD CONSTRAINT user_preferences_language_check
    CHECK (language IN ('en','fr','es','fil'));
