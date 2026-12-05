import { hindiOnlyTitle } from "@/lib/post-html";
import { toSitePath } from "@/lib/routes";
import type { Post } from "@/lib/wordpress";
import { ShareBar } from "./ShareBar";

/** "यह कथा भेजें / यह लेख भेजें" row at the end of the text: WhatsApp, Facebook, copy link. */
export function ShareRow({ label, url, title }: { label: string; url: string; title: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-hz-rule pt-5 text-[15px]">
      <span className="mr-1 font-bold text-hz-body">{label}</span>
      <ShareBar url={url} title={title} textCopy />
    </div>
  );
}

function NeighbourLink({ post, label, alignEnd = false }: { post: Post; label: string; alignEnd?: boolean }) {
  return (
    <a
      href={toSitePath(post.link)}
      className={`group flex flex-col gap-0.5 rounded-2xl border border-hz-rule p-4 no-underline hover:border-hz-rule-strong active:scale-[0.99] motion-safe:transition-[scale,border-color] motion-safe:duration-150 ${alignEnd ? "text-right" : ""}`}
    >
      <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">{label}</span>
      <span className="text-lg font-semibold leading-normal text-hz-ink group-hover:text-hz-link">{hindiOnlyTitle(post.title)}</span>
    </a>
  );
}

/** Previous / next cards under the share row ("पिछली कथा / अगली कथा", "पिछला लेख / अगला लेख"). */
export function PrevNext({
  prev,
  next,
  labels,
}: {
  prev: Post | null;
  next: Post | null;
  labels: { prev: string; next: string; nav: string };
}) {
  if (!prev && !next) return null;
  return (
    <nav aria-label={labels.nav} className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-3">
      {prev ? <NeighbourLink post={prev} label={labels.prev} /> : <span />}
      {next && <NeighbourLink post={next} label={labels.next} alignEnd />}
    </nav>
  );
}

/** Neighbours of `id` in a category list (list order), or nulls when it is not in the list. */
export function neighbours(posts: Post[], id: number): { prev: Post | null; next: Post | null } {
  const at = posts.findIndex((p) => p.id === id);
  if (at < 0) return { prev: null, next: null };
  return { prev: at > 0 ? posts[at - 1] : null, next: at < posts.length - 1 ? posts[at + 1] : null };
}
