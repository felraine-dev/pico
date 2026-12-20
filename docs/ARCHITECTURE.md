# Architecture
Vite serves a strict React SPA. React Router separates the public layout from ProtectedShell. React Hook Form and Zod validate before TanStack mutations. The API client sends JSON and explicit bearer headers. ThemeProvider coordinates the current session and theme.

Spring Boot is a modular monolith. SecurityConfig authenticates requests before AuthController validates DTOs and accesses the user repository. Account maps two PostgreSQL tables. Flyway owns schema evolution and Hibernate validates it. SpringDoc is dev-only.

Future market providers belong behind backend interfaces. Verify licensing, redistribution, delays and quotas before integrating. Cache only permitted responses, show timestamps and retain provider keys on the server. Future hosting targets Vercel, Render and Neon within free tiers.
