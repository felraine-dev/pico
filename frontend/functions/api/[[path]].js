export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const client = request.headers.get("CF-Connecting-IP");
  if (
    !client ||
    !env.PICO_PROXY_KEY ||
    env.PICO_PROXY_KEY.length < 32 ||
    !/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(env.API_ORIGIN) ||
    url.origin !== env.PUBLIC_ORIGIN
  )
    return new Response(null, { status: 503 });
  if (!["GET", "POST", "PATCH"].includes(request.method))
    return new Response(null, { status: 405 });
  if (
    !url.pathname.startsWith("/api/") ||
    (request.method !== "GET" && request.headers.get("Origin") !== url.origin)
  )
    return new Response(null, { status: 403 });
  const headers = new Headers({
    "X-Pico-Proxy": env.PICO_PROXY_KEY,
    "X-Pico-Client": client,
    Origin: url.origin,
  });
  for (const name of ["Authorization", "Content-Type", "X-Pico-Session"]) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  if (url.pathname.startsWith("/api/auth/session")) {
    const session = request.headers
      .get("Cookie")
      ?.split(/;\s*/)
      .find((c) => c.startsWith("pico_session="));
    if (session) headers.set("Cookie", session);
  }
  const upstream = await fetch(env.API_ORIGIN + url.pathname + url.search, {
    method: request.method,
    headers,
    body: request.body,
    redirect: "manual",
    cache: "no-store",
  });
  if (upstream.status >= 300 && upstream.status < 400)
    return new Response(null, { status: 502 });
  const response = new Response(upstream.body, upstream);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
