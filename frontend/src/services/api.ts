import { apiBase } from "@/services/apiBase";
export type Theme = "midnight" | "sage" | "editorial";
export type Options = {
  language: string;
  locale: string;
  chartRange: string;
  advanced: boolean;
  rising: boolean;
  alerts: boolean;
  moves: boolean;
};
export type User = Options & { fullName: string; email: string; theme: Theme };
export type Session = { token: string; expiresAt: string; user: User };
export async function request<T>(
  path: string,
  body: object,
  token?: string,
  method?: "GET",
): Promise<T> {
  const res = await fetch(apiBase + path, {
    credentials: token ? "omit" : "include",
    method: method ?? (token ? "PATCH" : "POST"),
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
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
            : res.status === 403
              ? "Check your current password."
              : res.status === 400
                ? "Please check your details."
                : "Service unavailable. Please retry.",
    );
  return res.json();
}

export async function sessionRequest(logout = false): Promise<Session | null> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await readSession(logout);
    } catch (error) {
      if (
        logout ||
        attempt ||
        !(error instanceof TypeError || error instanceof SyntaxError)
      )
        throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function readSession(logout: boolean): Promise<Session | null> {
  const res = await fetch(
    apiBase + "/auth/session" + (logout ? "/logout" : ""),
    {
      method: "POST",
      credentials: "include",
      headers: { "X-Pico-Session": "1" },
      signal: AbortSignal.timeout(logout ? 8000 : 90000),
    },
  );
  if (res.status === 401) return null;
  if ([502, 503, 504].includes(res.status))
    throw new TypeError("Server starting");
  if (!res.ok) throw Error("Session request failed");
  const body = await res.text();
  return body ? JSON.parse(body) : null;
}
