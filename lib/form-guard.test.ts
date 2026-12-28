import assert from "node:assert/strict";
import { test } from "node:test";
import { HONEYPOT_FIELD, cleanHeaderText, clientIp, createRateLimiter, isHoneypotFilled } from "./form-guard.ts";
import { isValidEmail } from "./newsletter.ts";

test("cleanHeaderText removes CR/LF so a value cannot add headers", () => {
  assert.equal(cleanHeaderText("Ravi\r\nBcc: victim@example.com"), "Ravi Bcc: victim@example.com");
  assert.equal(cleanHeaderText("a\nb\rc d\u0000e"), "a b c d e");
  assert.equal(cleanHeaderText("  लेख   में सुधार "), "लेख में सुधार");
});

test("rate limiter allows `limit` hits per window per key", () => {
  let t = 0;
  const rl = createRateLimiter(3, 1000, () => t);
  assert.equal(rl.take("1.1.1.1"), true);
  assert.equal(rl.take("1.1.1.1"), true);
  assert.equal(rl.take("1.1.1.1"), true);
  assert.equal(rl.take("1.1.1.1"), false);
  assert.equal(rl.take("2.2.2.2"), true, "other IPs are not affected");
  t = 1001;
  assert.equal(rl.take("1.1.1.1"), true, "the window slides");
});

test("rate limiter refuses the 6th to 10th hit from one IP and leaves another IP alone", () => {
  const rl = createRateLimiter(5, 10 * 60 * 1000, () => 0);
  for (let i = 1; i <= 5; i++) assert.equal(rl.take("1.1.1.1"), true, `hit ${i}`);
  for (let i = 6; i <= 10; i++) assert.equal(rl.take("1.1.1.1"), false, `hit ${i}`);
  assert.equal(rl.take("2.2.2.2"), true);
});

test("isHoneypotFilled is true only when the hidden field has text", () => {
  const form = (value?: string) => {
    const fd = new FormData();
    if (value !== undefined) fd.set(HONEYPOT_FIELD, value);
    return fd;
  };
  assert.equal(isHoneypotFilled(form()), false);
  assert.equal(isHoneypotFilled(form("")), false);
  assert.equal(isHoneypotFilled(form("   ")), false);
  assert.equal(isHoneypotFilled(form("http://spam.example")), true);
});

test("clientIp prefers the proxy's headers", () => {
  const h = (o: Record<string, string>) => ({ get: (k: string) => o[k] ?? null });
  assert.equal(clientIp(h({ "x-real-ip": "8.8.8.8", "x-forwarded-for": "1.1.1.1" })), "8.8.8.8");
  assert.equal(clientIp(h({ "x-real-ip": "8.8.8.8" })), "8.8.8.8");
  assert.equal(clientIp(h({ "x-forwarded-for": "1.1.1.1, 10.0.0.1" })), "1.1.1.1");
  assert.equal(clientIp(h({})), "unknown");
});

test("clientIp ignores cf-connecting-ip, which a visitor can fake", () => {
  const h = (o: Record<string, string>) => ({ get: (k: string) => o[k] ?? null });
  assert.equal(clientIp(h({ "cf-connecting-ip": "9.9.9.9", "x-real-ip": "8.8.8.8" })), "8.8.8.8");
  assert.equal(clientIp(h({ "cf-connecting-ip": "9.9.9.9" })), "unknown");
});

test("isValidEmail accepts normal addresses", () => {
  for (const e of ["naam@example.com", "first.last+tag@mail.co.in", "a_b-c@sub.domain.org", "x@xn--p1ai.xn--p1ai"]) {
    assert.equal(isValidEmail(e), true, e);
  }
});

test("isValidEmail rejects malformed and header-injection addresses", () => {
  for (const e of [
    "plain",
    "a@b",
    "a@b.c",
    "a b@example.com",
    "a@exa mple.com",
    ".a@example.com",
    "a.@example.com",
    "a..b@example.com",
    "a@-example.com",
    "a@example-.com",
    "a@example..com",
    "a@@example.com",
    "<a>@example.com",
    '"a"@example.com',
    "a@example.com\r\nBcc: x@y.com",
    "a@[127.0.0.1]",
    `${"a".repeat(65)}@example.com`,
    `a@${"b".repeat(250)}.com`,
  ]) {
    assert.equal(isValidEmail(e), false, JSON.stringify(e));
  }
});
