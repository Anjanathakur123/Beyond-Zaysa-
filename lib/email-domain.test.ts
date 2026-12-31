import assert from "node:assert/strict";
import { test } from "node:test";
import { domainAcceptsMail, type MailResolver } from "./email-domain.ts";

const fail = (code: string) => async () => {
  throw Object.assign(new Error(code), { code });
};

/** A resolver where nothing exists, except what `answers` gives. */
const resolver = (answers: Partial<Record<keyof MailResolver, () => Promise<unknown>>>) =>
  ({ resolveMx: fail("ENOTFOUND"), resolve4: fail("ENOTFOUND"), resolve6: fail("ENOTFOUND"), ...answers }) as MailResolver;

test("a domain with a mail server is accepted, and only the part after @ is looked up", async () => {
  const asked: string[] = [];
  const r = resolver({});
  r.resolveMx = async (domain: string) => {
    asked.push(domain);
    return [{ exchange: "mx.example.org", priority: 10 }];
  };
  assert.equal(await domainAcceptsMail("name@example.org", r), true);
  assert.deepEqual(asked, ["example.org"]);
});

test("a domain that does not exist is refused", async () => {
  assert.equal(await domainAcceptsMail("qa-test@example.invalid", resolver({})), false);
});

test("a domain with no records at all is refused", async () => {
  const none = fail("ENODATA");
  assert.equal(await domainAcceptsMail("qa-test@example.xn--a", resolver({ resolveMx: none, resolve4: none, resolve6: none })), false);
});

test("a null MX (the domain says it takes no mail) is refused, even with an address", async () => {
  const r = resolver({ resolveMx: async () => [{ exchange: "", priority: 0 }], resolve4: async () => ["192.0.2.1"] });
  assert.equal(await domainAcceptsMail("name@example.com", r), false);
});

test("without a mail server, the domain's own IPv4 or IPv6 address is enough", async () => {
  const resolveMx = fail("ENODATA");
  assert.equal(await domainAcceptsMail("name@example.org", resolver({ resolveMx, resolve4: async () => ["192.0.2.1"] })), true);
  assert.equal(await domainAcceptsMail("name@example.org", resolver({ resolveMx, resolve6: async () => ["2001:db8::1"] })), true);
});

test("a DNS timeout or server failure never refuses a reader", async () => {
  assert.equal(await domainAcceptsMail("name@example.org", resolver({ resolveMx: fail("ETIMEOUT") })), true);
  assert.equal(await domainAcceptsMail("name@example.org", resolver({ resolveMx: fail("ESERVFAIL") })), true);
  assert.equal(await domainAcceptsMail("name@example.org", resolver({ resolveMx: fail("ENODATA"), resolve4: fail("ETIMEOUT") })), true);
});
