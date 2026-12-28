"use client";

import { useEffect } from "react";
import { ARTICLE_COPY } from "@/lib/article-copy";
import type { Lang } from "@/lib/english-path";
import { videoAllowed } from "./consent";

/** Swaps a `.hz-video` thumbnail (see lib/post-html.ts) for the YouTube player when it is clicked. */
export function VideoFacades({ lang }: { lang: Lang }) {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element | null)?.closest<HTMLButtonElement>("button.hz-video[data-yt]");
      if (!btn) return;
      const id = btn.dataset.yt;
      if (!id || !/^[\w-]{11}$/.test(id)) return;
      // Without video consent (cookie settings), play on YouTube instead of embedding it here.
      if (!videoAllowed()) {
        window.open(`https://www.youtube.com/watch?v=${id}`, "_blank", "noopener");
        return;
      }
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      iframe.title = btn.dataset.title || ARTICLE_COPY[lang].youtubeVideo;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      iframe.className = "hz-video-frame";
      btn.replaceWith(iframe);
      iframe.focus();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [lang]);
  return null;
}
