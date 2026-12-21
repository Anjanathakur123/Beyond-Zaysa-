import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createRateLimiter } from "./form-guard.ts";
import { guardSubmission } from "./submission-guard.ts";
import { FORM_GUARD_COPY } from "./state-copy.ts";

function quiet(t: TestContext) {
  t.mock.method(console, "warn", () => {});
  t.mock.method(console, "error", () => {});
}

const form = (token?: string) => {
  const fd = new FormData();
  if (token !== undefined) fd.set("cf-turnstile-response", token);
  return fd;
};

const answering = (data: unknown): typeof fetch => async () => Response.json(data);

test("a submission that passes the rate limit and the captcha gets no message", async (t) => {
  quiet(t);
  const fetchImpl = answering({ success: true, action: "contact" });
  const limiter = createRateLimiter(5, 1000, () => 0);
  assert.equal(await guardSubmission(limiter, "1.1.1.1", form("tok"), "contact", { secret: "s", fetchImpl }), null);
});

test("without a secret the captcha is skipped", async (t) => {
  quiet(t);
  const limiter = createRateLimiter(5, 1000, () => 0);
  assert.equal(await guardSubmission(limiter, "1.1.1.1", form(), "newsletter", {}), null);
});

test("over the rate limit gives the rate-limit message, before any captcha call", async (t) => {
  quiet(t);
  let calls = 0;
  const fetchImpl: typeof fetch = async () => {
    calls++;
    return Response.json({ success: true });
  };
  const limiter = createRateLimiter(1, 1000, () => 0);
  await guardSubmission(limiter, "1.1.1.1", form("tok"), "contact", { secret: "s", fetchImpl });
  const message = await guardSubmission(limiter, "1.1.1.1", form("tok"), "contact", { secret: "s", fetchImpl });
  assert.equal(message, FORM_GUARD_COPY.rateLimited);
  assert.equal(calls, 1);
});

test("a failed captcha gives its message", async (t) => {
  quiet(t);
  const limiter = createRateLimiter(5, 1000, () => 0);
  const rejected = answering({ success: false });
  assert.equal(await guardSubmission(limiter, "1.1.1.1", form("tok"), "contact", { secret: "s", fetchImpl: rejected }), FORM_GUARD_COPY.captchaFailed);
  assert.equal(await guardSubmission(limiter, "1.1.1.1", form(), "contact", { secret: "s", fetchImpl: rejected }), FORM_GUARD_COPY.captchaFailed);
  const down: typeof fetch = async () => Response.json({}, { status: 500 });
  assert.equal(await guardSubmission(limiter, "1.1.1.1", form("tok"), "contact", { secret: "s", fetchImpl: down }), FORM_GUARD_COPY.captchaUnavailable);
});
