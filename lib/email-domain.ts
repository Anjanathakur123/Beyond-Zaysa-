/**
 * Server-side check that an address's domain can receive mail, so a well-formed address at a made-up domain
 * ("name@example.invalid") is not added to the newsletter list. It says nothing about the mailbox itself.
 */
import { Resolver } from "node:dns/promises";

/** The DNS lookups the check needs; a stub in tests. */
export type MailResolver = Pick<Resolver, "resolveMx" | "resolve4" | "resolve6">;

/** DNS answers that mean "no such domain or record"; anything else (timeout, server failure) says nothing. */
const NO_RECORD = new Set(["ENOTFOUND", "ENODATA", "EBADNAME"]);

const isNoRecord = (err: unknown) =>
  err !== null && typeof err === "object" && "code" in err && NO_RECORD.has(String(err.code));

/**
 * False only when DNS clearly says the domain takes no mail: it has no mail server and no address, or it publishes a
 * "null MX" (RFC 7505). True when DNS can't answer, so an outage never turns a real reader away.
 */
export async function domainAcceptsMail(
  email: string,
  resolver: MailResolver = new Resolver({ timeout: 2000, tries: 1 }),
): Promise<boolean> {
  const domain = email.slice(email.lastIndexOf("@") + 1);
  try {
    const records = await resolver.resolveMx(domain);
    if (records.length > 0) return records.some((r) => r.exchange !== "" && r.exchange !== ".");
  } catch (err) {
    if (!isNoRecord(err)) return true;
  }
  // No mail server listed: mail then goes to the domain's own address (RFC 5321), if it has one.
  const lookups = await Promise.allSettled([resolver.resolve4(domain), resolver.resolve6(domain)]);
  return lookups.some((l) => (l.status === "fulfilled" ? l.value.length > 0 : !isNoRecord(l.reason)));
}
