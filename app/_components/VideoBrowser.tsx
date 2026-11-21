"use client";

import { useId, useState } from "react";
import type { Video } from "@/lib/youtube";
import { SearchIcon } from "./icons";
import { Pagination } from "./Pagination";
import { VideoPlayer } from "./VideoPlayer";

/**
 * "सभी वीडियो": keyword search (client-side filter by title over the fetched list) and a 2-column
 * grid of thumbnails. A tile loads the player in place on click. Pagination is by `?page=N` (server-provided
 * `page`); while a keyword is typed all matches are shown.
 */
export function VideoBrowser({ videos, page, perPage }: { videos: Video[]; page: number; perPage: number }) {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const q = query.trim().toLowerCase();
  const totalPages = Math.max(1, Math.ceil(videos.length / perPage));
  const shown = q ? videos.filter((v) => v.title.toLowerCase().includes(q)) : videos.slice((page - 1) * perPage, page * perPage);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="font-heading text-2xl font-semibold leading-[1.4] text-bz-brown md:text-[30px]">सभी वीडियो</h2>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="w-full max-w-[399px]">
        <label htmlFor={inputId} className="sr-only">
          Keyword
        </label>
        <div className="flex h-12 items-center gap-2 rounded-[27px] border border-[#cfcfcf] bg-white px-3 text-[#4b4b4b] focus-within:border-bz-brown">
          <SearchIcon className="size-6 shrink-0" />
          <input
            id={inputId}
            type="search"
            name="keyword"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Keyword"
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-base text-black outline-none placeholder:text-[#8f8f8f]"
          />
        </div>
      </form>
      {shown.length === 0 ? (
        <p className="py-8 text-bz-muted">कोई वीडियो नहीं मिला।</p>
      ) : (
        <ul className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-[30px] sm:grid-cols-2">
          {shown.map((v) => (
            <li key={v.id}>
              <div className="relative aspect-[3/2] overflow-hidden rounded-xl bg-black shadow-bz-gold">
                <VideoPlayer id={v.id} title={v.title} variant="tile" />
              </div>
            </li>
          ))}
        </ul>
      )}
      {!q && <Pagination basePath="/videos" current={page} total={totalPages} />}
    </div>
  );
}
