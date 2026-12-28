"use client";

import { useId, useMemo, useState } from "react";
import type { Lang } from "@/lib/english-path";
import { foldForSearch, matchesAll } from "@/lib/search";
import { VIDEOS_PAGE_COPY } from "@/lib/page-copy";
import { hindiLang } from "@/lib/text-lang";
import type { Video } from "@/lib/youtube";
import { SearchIcon } from "./icons";
import { PagePills } from "./Pagination";
import { Container } from "./SectionHeading";
import { VideoPlayer } from "./VideoPlayer";
import { VideosHeader } from "./VideosHeader";

/**
 * /videos body: cream hero band, visually separate from the brown site header (breadcrumb, h1, keyword search, featured latest video) and the grid of the rest.
 * Search filters ALL videos by title client-side (all matches shown, pagination hidden); otherwise the grid is
 * `videos.slice(1)` paginated by the server-provided `page`.
 */
export function VideoBrowser({ videos, page, perPage, lang }: { videos: Video[]; page: number; perPage: number; lang: Lang }) {
  const copy = VIDEOS_PAGE_COPY[lang];
  const [query, setQuery] = useState("");
  const inputId = useId();
  const q = foldForSearch(query);
  const folded = useMemo(() => videos.map((v) => foldForSearch(v.title)), [videos]);
  const featured = videos[0];
  const rest = videos.slice(1);
  const totalPages = Math.max(1, Math.ceil(rest.length / perPage));
  const shown = q ? videos.filter((_, i) => matchesAll(folded[i], q)) : rest.slice((page - 1) * perPage, page * perPage);

  return (
    <>
      <section className="border-b border-hz-rule bg-hz-band text-hz-ink">
        <Container className="flex flex-col gap-6 pb-8 pt-6 md:pb-12 md:pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <VideosHeader lang={lang} />
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="flex h-12 max-w-[360px] min-w-0 flex-[1_1_260px] items-center gap-2 rounded-xl border border-hz-rule-strong bg-white px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-bz-saffron"
            >
              <SearchIcon className="size-[18px] shrink-0 text-hz-caption" />
              <label htmlFor={inputId} className="sr-only">
                {copy.searchLabel}
              </label>
              <input
                id={inputId}
                type="search"
                name="keyword"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={copy.searchLabel}
                autoComplete="off"
                className="h-full min-w-0 flex-1 bg-transparent text-base text-hz-ink outline-none placeholder:text-hz-caption"
              />
            </form>
          </div>
          <div className="flex flex-wrap items-center gap-8">
            <div className="relative aspect-video min-w-0 flex-[3_1_440px] overflow-hidden rounded-xl bg-black">
              <VideoPlayer id={featured.id} title={featured.title} lang={lang} variant="feature" priority />
            </div>
            <div className="flex min-w-0 flex-[2_1_300px] flex-col gap-3">
              <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">{copy.newVideo}</span>
              <h2 lang={hindiLang(featured.title, lang)} className="m-0 font-hz-display text-2xl font-normal leading-[1.3] text-bz-brown md:text-[30px]">{featured.title}</h2>
              <a
                href={featured.url}
                target="_blank"
                rel="noopener"
                className="self-start py-2.5 text-base font-bold text-hz-link hover:underline"
              >
                {copy.watch}
              </a>
            </div>
          </div>
        </Container>
      </section>
      <Container className="flex flex-col gap-8 pb-10 pt-8 md:pb-16 md:pt-12">
        {shown.length === 0 ? (
          <p className="py-8 text-hz-body">{copy.none}</p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-x-8 gap-y-9">
            {shown.map((v) => (
              <li key={v.id} className="flex flex-col gap-2.5">
                <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
                  <VideoPlayer id={v.id} title={v.title} lang={lang} variant="card" />
                </div>
                <p lang={hindiLang(v.title, lang)} className="m-0 line-clamp-2 text-[19px] font-semibold leading-[1.45] text-hz-ink">{v.title}</p>
              </li>
            ))}
          </ul>
        )}
        {!q && <PagePills lang={lang} basePath="/videos/" current={page} total={totalPages} />}
      </Container>
    </>
  );
}
