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
      res.status === 409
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
