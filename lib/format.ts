/** Format a WordPress `post.date` (site-local, no tz) in Hindi. Never reads the current time. */
export function formatDateHi(date: string): string {
  const d = new Date(date.length === 10 ? `${date}T00:00:00Z` : `${date.replace(/Z$/, "")}Z`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("hi-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

/** English date like the live site ("January 28, 2026"). Never reads the current time. */
export function formatDateEn(date: string): string {
  const d = new Date(date.length === 10 ? `${date}T00:00:00Z` : `${date.replace(/Z$/, "")}Z`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

/** "10:09 am" like the live post hero. Never reads the current time. */
export function formatTimeEn(date: string): string {
  const d = new Date(`${date.replace(/Z$/, "")}Z`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" })
    .format(d)
    .replace(/\s?(AM|PM)$/, (m) => ` ${m.trim().toLowerCase()}`);
}
