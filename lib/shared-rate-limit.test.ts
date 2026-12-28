import assert from "node:assert/strict";
import { test } from "node:test";
import { createSharedRateLimiter, sharedStoreFromEnv } from "./shared-rate-limit.ts";

const STORE = { url: "https://redis.example", token: "secret-token" };
const RULE = { name: "test:contact", limit: 5, windowMs: 1000 };

/** Stands in for Upstash: keeps the hits per key and answers as the script does. */
function fakeRedis() {
  const hits = new Map<string, number[]>();
  const bodies: string[] = [];
  const fetchImpl: typeof fetch = async (_url, init) => {
    bodies.push(String(init?.body));
    const [, , , key, now, windowMs, limit] = JSON.parse(String(init?.body)) as [string, string, number, string, number, number, number];
    const recent = (hits.get(key) ?? []).filter((h) => h > now - windowMs);
    const allowed = recent.length < limit;
    hits.set(key, allowed ? [...recent, now] : recent);
    return Response.json({ result: allowed ? 1 : 0 });
  };
  return { fetchImpl, bodies };
}

test("two server instances share one count per IP", async () => {
  const { fetchImpl } = fakeRedis();
  let t = 5000;
  const make = () => createSharedRateLimiter({ ...RULE, store: STORE, fetchImpl, now: () => t });
  const [a, b] = [make(), make()];
  for (let i = 0; i < 5; i++) assert.equal(await (i % 2 ? a : b).take("1.1.1.1"), true, `hit ${i + 1}`);
  assert.equal(await a.take("1.1.1.1"), false, "6th hit on one instance");
  assert.equal(await b.take("1.1.1.1"), false, "6th hit on the other");
  assert.equal(await a.take("2.2.2.2"), true, "other IPs are not affected");
  t += 1001;
  assert.equal(await b.take("1.1.1.1"), true, "allowed again after the window");
});

test("the IP address is never sent to the store", async () => {
  const { fetchImpl, bodies } = fakeRedis();
  await createSharedRateLimiter({ ...RULE, store: STORE, fetchImpl }).take("203.0.113.9");
  assert.equal(bodies.length, 1);
  assert.ok(!bodies[0].includes("203.0.113.9"));
});

test("when the store fails, the instance's own count still limits", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const failures: (typeof fetch)[] = [
    async () => Response.json({ error: "WRONGPASS" }, { status: 401 }),
    async () => Response.json({ result: null }),
    async () => Promise.reject(new Error("network")),
  ];
  for (const fetchImpl of failures) {
    const limiter = createSharedRateLimiter({ ...RULE, store: STORE, fetchImpl, now: () => 0 });
    for (let i = 0; i < 5; i++) assert.equal(await limiter.take("203.0.113.9"), true);
    assert.equal(await limiter.take("203.0.113.9"), false);
  }
  const lines = logged.mock.calls.map((c) => c.arguments.join(" ")).join("\n");
  assert.ok(!lines.includes("203.0.113.9") && !lines.includes(STORE.token));
});

test("without a store the instance counts on its own", async () => {
  const limiter = createSharedRateLimiter({ ...RULE, store: null, now: () => 0 });
  for (let i = 0; i < 5; i++) assert.equal(await limiter.take("1.1.1.1"), true);
  assert.equal(await limiter.take("1.1.1.1"), false);
});

test("the store needs both of its variables", () => {
  assert.equal(sharedStoreFromEnv({ KV_REST_API_URL: "https://x" }), null);
  assert.equal(sharedStoreFromEnv({}), null);
  assert.deepEqual(sharedStoreFromEnv({ KV_REST_API_URL: "https://x", KV_REST_API_TOKEN: "t" }), { url: "https://x", token: "t" });
});
