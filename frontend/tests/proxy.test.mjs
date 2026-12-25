import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../functions/api/[[path]].js";

const env = {
  PUBLIC_ORIGIN: "https://pico.example",
  API_ORIGIN: "https://example.onrender.com",
  PICO_PROXY_KEY: "x".repeat(32),
};

test("the API proxy only forwards Pico credentials to the configured server", async (t) => {
  const upstream = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, env.API_ORIGIN + "/api/auth/session");
    assert.equal(options.headers.get("Cookie"), "pico_session=test");
    assert.equal(options.headers.get("X-Pico-Client"), "192.0.2.1");
    assert.equal(options.headers.get("X-Pico-Proxy"), env.PICO_PROXY_KEY);
    assert.equal(options.redirect, "manual");
    return new Response("{}", { headers: { "Set-Cookie": "pico_session=test; Secure; HttpOnly" } });
  });
  const send = (origin) => onRequest({
    env,
    request: new Request(env.PUBLIC_ORIGIN + "/api/auth/session", {
      method: "POST",
      headers: {
        Origin: origin,
        Cookie: "other=value; pico_session=test",
        "CF-Connecting-IP": "192.0.2.1",
        "X-Pico-Client": "untrusted",
        "X-Pico-Proxy": "untrusted",
      },
    }),
  });
  assert.equal((await send("https://other.example")).status, 403);
  const response = await send(env.PUBLIC_ORIGIN);
  assert.equal(upstream.mock.callCount(), 1);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.match(response.headers.get("Set-Cookie"), /HttpOnly/);
});
