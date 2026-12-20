export type Theme = "midnight" | "sage" | "editorial";
export type User = { fullName: string; email: string; theme: Theme };
export type Session = { token: string; expiresAt: string; user: User };
export async function request<T>(
  path: string,
  body: object,
  token?: string,
): Promise<T> {
  const res = await fetch(
    (import.meta.env.VITE_API_URL || "http://localhost:8080/api") + path,
    {
      credentials: token ? "omit" : "include",
      method: token ? "PATCH" : "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok)
    throw new Error(
      res.status === 429
        ? "Too many attempts. Please wait " +
            (res.headers.get("Retry-After") || 60) +
            " seconds and try again."
        : res.status === 409
          ? "Email already registered."
          : res.status === 401
            ? token
              ? "Session expired."
              : "Email or password is incorrect."
            : res.status === 400
              ? "Please check your details."
              : "Service unavailable. Please retry.",
    );
  return res.json();
}

export async function sessionRequest(logout = false): Promise<Session | null> {
  const res = await fetch(
    (import.meta.env.VITE_API_URL || "http://localhost:8080/api") +
      "/auth/session" +
      (logout ? "/logout" : ""),
    {
      method: "POST",
      credentials: "include",
      headers: { "X-Pico-Session": "1" },
      signal: AbortSignal.timeout(8000),
    },
  );
  if (res.status === 401) return null;
  if (!res.ok) throw Error("Session request failed");
  const body = await res.text();
  return body ? JSON.parse(body) : null;
}
