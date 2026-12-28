import { sanitizeWpHtml } from "@/lib/sanitize";

/** Renders CMS HTML (the owner's own WordPress content) with the live-site typography, through the allowlist sanitiser. */
export function ArticleBody({ html, className = "" }: { html: string; className?: string }) {
  return <div className={`bz-prose ${className}`} dangerouslySetInnerHTML={{ __html: sanitizeWpHtml(html) }} />;
}
