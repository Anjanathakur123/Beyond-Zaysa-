"use client";

import { useState } from "react";
import Image from "next/image";

type Props = {
  id: string;
  title: string;
  /** "hero" = the large featured player with title and channel badge; "tile" = a grid thumbnail. */
  variant: "hero" | "tile";
  priority?: boolean;
};

function PlayButton({ size }: { size: "lg" | "md" }) {
  return (
    <span
      aria-hidden
      className={`absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-[#f03] shadow-lg motion-safe:transition-[background-color,scale] motion-safe:duration-150 motion-safe:ease-out-strong group-hover:bg-[#e00] group-active:scale-95 ${
        size === "lg" ? "h-12 w-[68px]" : "h-10 w-14 rounded-lg"
      }`}
    >
      <svg viewBox="0 0 24 24" width={size === "lg" ? 24 : 20} height={size === "lg" ? 24 : 20} fill="#fff">
        <path d="M8 5v14l11-7z" />
      </svg>
    </span>
  );
}

/**
 * Lightweight YouTube "click to load" facade: a thumbnail and play button until the visitor clicks, then the
 * youtube-nocookie.com iframe replaces it in place (no third-party requests before that).
 */
export function VideoPlayer({ id, title, variant, priority = false }: Props) {
  const [playing, setPlaying] = useState(false);
  const [src, setSrc] = useState(`https://i.ytimg.com/vi/${id}/${variant === "hero" ? "maxresdefault" : "hqdefault"}.jpg`);
  const hero = variant === "hero";

  if (playing) {
    return (
      <iframe
        title={title}
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 size-full border-0 bg-black"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play video: ${title}`}
      className="group absolute inset-0 block size-full cursor-pointer overflow-hidden bg-black text-left"
    >
      <Image
        src={src}
        alt=""
        fill
        priority={priority}
        sizes={hero ? "100vw" : "(min-width: 1024px) 400px, 100vw"}
        onError={() => setSrc(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)}
        className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong group-hover:scale-[1.02]"
      />
      {hero && (
        <>
          <span aria-hidden className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-black/70 to-transparent" />
          <span className="absolute left-4 top-3 flex max-w-[calc(100%-2rem)] items-start gap-3 text-white md:left-5">
            <span aria-hidden className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-bz-gold font-heading text-lg font-bold leading-none text-bz-brown">
              Z
            </span>
            <span className="min-w-0">
              <span className="line-clamp-2 block text-base font-semibold leading-snug md:text-lg">{title}</span>
              <span className="block text-xs font-medium leading-tight">ZASYA</span>
            </span>
          </span>
        </>
      )}
      <PlayButton size={hero ? "lg" : "md"} />
    </button>
  );
}
