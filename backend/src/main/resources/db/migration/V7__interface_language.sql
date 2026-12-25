ALTER TABLE user_preferences ADD COLUMN language varchar(2) NOT NULL DEFAULT 'en' CHECK (language IN ('en','fr'));
UPDATE user_preferences SET language='fr' WHERE locale='fr-FR';
