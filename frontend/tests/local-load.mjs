import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";

const base = "http://localhost:18081/api";
assert.equal(
  process.env.PICO_PORTFOLIO_E2E,
  "true",
  "Requires an isolated test server",
);
assert.equal(process.env.VITE_API_URL, base);
const signup = await fetch(base + "/auth/register", {
  method: "POST",
  redirect: "error",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    fullName: "Local load check",
    email: randomUUID() + "@example.com",
    password: randomUUID(),
    theme: "sage",
  }),
});
assert.equal(signup.status, 201);
const { token } = await signup.json();
const paths = [
  "/users/me",
  "/portfolios",
  "/markets/search?q=Apple&page=1",
  "/intelligence",
];
async function read(path) {
  const start = performance.now();
  const response = await fetch(base + path, {
    redirect: "error",
    headers: { Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(response.status, 200, path);
  assert.ok(await response.json());
  return performance.now() - start;
}
for (const path of paths) await read(path);
const times = [];
const start = performance.now();
for (let round = 0; round < 15; round++) {
  times.push(...(await Promise.all(paths.map(read))));
}
times.sort((a, b) => a - b);
console.log({
  successful: times.length,
  concurrent: paths.length,
  elapsedMs: Math.round(performance.now() - start),
  medianMs: Math.round(times[29]),
  p95Ms: Math.round(times[56]),
});
