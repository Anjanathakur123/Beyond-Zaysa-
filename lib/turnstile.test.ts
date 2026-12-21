import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { FORM_GUARD_COPY } from "./state-copy.ts";
import { turnstileMessage, verifyTurnstile } from "./turnstile.ts";

/** Silences the logging the check does on purpose. */
function quiet(t: TestContext) {
  t.mock.method(console, "warn", () => {});
  t.mock.method(console, "error", () => {});
}

/** A fetch stub that records its calls and answers with `respond`. */
function stubFetch(respond: () => Promise<Response>) {
  const calls: { url: string; body: URLSearchParams }[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), body: init?.body as URLSearchParams });
    return respond();
  };
  return { fetchImpl, calls };
}

const json = (data: unknown, status = 200) => Promise.resolve(Response.json(data, { status }));

test("no secret: the check is skipped and Cloudflare is not called", async (t) => {
  quiet(t);
  const { fetchImpl, calls } = stubFetch(() => json({ success: true }));
  assert.deepEqual(await verifyTurnstile("tok", { fetchImpl }), { ok: true, skipped: true });
  assert.equal(calls.length, 0);
});

test("a secret with an empty token is refused as missing, without a call", async (t) => {
  quiet(t);
  const { fetchImpl, calls } = stubFetch(() => json({ success: true }));
  assert.deepEqual(await verifyTurnstile("", { secret: "s", fetchImpl }), { ok: false, reason: "missing" });
  assert.equal(calls.length, 0);
});

test("a token over 2048 characters is refused as missing, without a call", async (t) => {
  quiet(t);
  const { fetchImpl, calls } = stubFetch(() => json({ success: true }));
  assert.deepEqual(await verifyTurnstile("x".repeat(2049), { secret: "s", fetchImpl }), { ok: false, reason: "missing" });
  assert.equal(calls.length, 0);
});

test("success with the expected action is accepted and sends secret, response and remoteip", async (t) => {
  quiet(t);
  const { fetchImpl, calls } = stubFetch(() => json({ success: true, action: "contact" }));
  const result = await verifyTurnstile("tok", { secret: "s3cret", remoteIp: "9.9.9.9", expectedAction: "contact", fetchImpl });
  assert.deepEqual(result, { ok: true, skipped: false });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(calls[0].body.get("secret"), "s3cret");
  assert.equal(calls[0].body.get("response"), "tok");
  assert.equal(calls[0].body.get("remoteip"), "9.9.9.9");
});

test("success without an action field (Cloudflare's test keys) is accepted", async (t) => {
  quiet(t);
  const { fetchImpl } = stubFetch(() => json({ success: true, hostname: "example.com" }));
  const result = await verifyTurnstile("tok", { secret: "s", expectedAction: "contact", fetchImpl });
  assert.deepEqual(result, { ok: true, skipped: false });
});

test("remoteip is left out when the client IP is unknown", async (t) => {
  quiet(t);
  const { fetchImpl, calls } = stubFetch(() => json({ success: true }));
  await verifyTurnstile("tok", { secret: "s", remoteIp: "unknown", fetchImpl });
  assert.equal(calls[0].body.has("remoteip"), false);
});

test("success: false is rejected", async (t) => {
  quiet(t);
  const { fetchImpl } = stubFetch(() => json({ success: false, "error-codes": ["invalid-input-response"] }));
  assert.deepEqual(await verifyTurnstile("tok", { secret: "s", fetchImpl }), { ok: false, reason: "rejected" });
});

test("a token minted for another action is rejected", async (t) => {
  quiet(t);
  const { fetchImpl } = stubFetch(() => json({ success: true, action: "newsletter" }));
  const result = await verifyTurnstile("tok", { secret: "s", expectedAction: "contact", fetchImpl });
  assert.deepEqual(result, { ok: false, reason: "rejected" });
});

test("an HTTP error from Cloudflare is unavailable", async (t) => {
  quiet(t);
  const { fetchImpl } = stubFetch(() => json({}, 500));
  assert.deepEqual(await verifyTurnstile("tok", { secret: "s", fetchImpl }), { ok: false, reason: "unavailable" });
});

test("a timeout or network failure is unavailable and does not throw", async (t) => {
  quiet(t);
  for (const name of ["TimeoutError", "TypeError"]) {
    const { fetchImpl } = stubFetch(() => Promise.reject(Object.assign(new Error("boom"), { name })));
    assert.deepEqual(await verifyTurnstile("tok", { secret: "s", fetchImpl }), { ok: false, reason: "unavailable" }, name);
  }
});

test("turnstileMessage maps each reason to its Hindi copy", () => {
  assert.equal(turnstileMessage("missing"), FORM_GUARD_COPY.captchaFailed);
  assert.equal(turnstileMessage("rejected"), FORM_GUARD_COPY.captchaFailed);
  assert.equal(turnstileMessage("unavailable"), FORM_GUARD_COPY.captchaUnavailable);
});
