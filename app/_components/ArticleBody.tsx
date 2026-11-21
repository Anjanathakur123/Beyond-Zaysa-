/** Renders CMS HTML (the owner's own WordPress content) with the live-site typography. */
export function ArticleBody({ html, className = "" }: { html: string; className?: string }) {
  return <div className={`bz-prose ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
