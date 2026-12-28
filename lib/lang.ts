import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { isLang, type Lang } from "./english-path";

/**
 * The language of the page being rendered: the [lang] root segment (app/[lang]/layout.tsx), read with next/root-params so
 * any Server Component can ask without props. Not for Client Components, Server Actions or Route Handlers, which get it
 * passed in. Any other value is not a page of this site.
 */
export async function getLang(): Promise<Lang> {
  const value = await lang();
  if (!isLang(value)) notFound();
  return value;
}
