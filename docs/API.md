# JSON API
POST /api/auth/register takes fullName (1–100), email (max 254), password (12 characters minimum, 72 UTF-8 bytes maximum) and theme. Returns 201 or 409 for duplicate email.
POST /api/auth/login takes email and password. Returns 200 or 401. Both successes return token, expiresAt (UTC) and user containing fullName, email and theme.

Send Authorization with Bearer followed by the token for both user routes.
GET /api/users/me returns the current user. PATCH /api/users/preferences takes a theme of midnight, sage or editorial and returns the updated user. Both return 200. Invalid bodies return 400. Missing or expired authentication returns 401. Do not depend on an error body.
