const LOCAL = "[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*";
const LABEL = "[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?";
const TLD = "(?:[A-Za-z]{2,63}|xn--[A-Za-z0-9-]{1,59})";

/**
 * A plain ASCII address: dot-separated local part (no leading, trailing or double dots), a domain of valid labels
 * and a real-looking TLD. No spaces, quotes, angle brackets, control characters or IP-literal domains.
 */
const EMAIL_RE = new RegExp(`^${LOCAL}@(?:${LABEL}\\.)+${TLD}$`);

/** Shared by the forms (client precheck) and the server actions (the authority). Also enforces the RFC lengths. */
export function isValidEmail(email: string): boolean {
  if (email.length > 254 || !EMAIL_RE.test(email)) return false;
  return email.indexOf("@") <= 64;
}

/**
 * Well-formed but almost certainly mistyped domains of the big providers (e.g. "gmai.com").
 * Exact matches only, so real domains such as yahoo.co.in or gmail.co.uk-style lookalikes are never flagged.
 */
const DOMAIN_TYPOS: Record<string, string> = {
  // gmail.com
  "gmai.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.om": "gmail.com",
  "gmail.cmo": "gmail.com",
  "gmail.comm": "gmail.com",
  "gnail.com": "gmail.com",
  "gmsil.com": "gmail.com",
  "gmail.in": "gmail.com",
  // yahoo.com
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "yahoo.cm": "yahoo.com",
  // hotmail.com
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "hotmail.con": "hotmail.com",
  // outlook.com
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outlook.co": "outlook.com",
  "outlook.con": "outlook.com",
  // icloud.com
  "iclod.com": "icloud.com",
  "icoud.com": "icloud.com",
  "icloud.co": "icloud.com",
  "icloud.con": "icloud.com",
  // rediffmail.com
  "redifmail.com": "rediffmail.com",
  "rediffmai.com": "rediffmail.com",
  "rediffmail.co": "rediffmail.com",
};

/** The corrected address when the domain is a known typo ("annie@gmai.com" → "annie@gmail.com"), else null. */
export function emailTypoFix(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 1) return null;
  const fixed = DOMAIN_TYPOS[email.slice(at + 1).toLowerCase()];
  return fixed ? `${email.slice(0, at)}@${fixed}` : null;
}

/** Hindi message for a mistyped domain. */
export const emailTypoError = (suggestion: string) => `ईमेल पता जाँच लें। क्या आपका मतलब ${suggestion} है?`;
