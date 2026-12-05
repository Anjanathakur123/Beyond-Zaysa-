"use client";

import { useState } from "react";
import Image from "next/image";
import { videoAllowed } from "./consent";

type Props = {
  id: string;
  title: string;
  /** "feature" = the large player in the dark header; "card" = a grid thumbnail. */
  variant: "feature" | "card";
  priority?: boolean;
};

function PlayButton({ feature }: { feature: boolean }) {
  return (
    <span
      aria-hidden
      className={`absolute flex items-center justify-center rounded-full bg-bz-saffron shadow-lg motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong group-hover:scale-105 group-active:scale-95 ${
        feature ? "left-1/2 top-1/2 size-[76px] -translate-x-1/2 -translate-y-1/2" : "bottom-3 left-3 size-11"
      }`}
    >
      <svg viewBox="0 0 24 24" width={feature ? 30 : 18} height={feature ? 30 : 18} fill="#2B1A0E" className="ml-[8%]">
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
  const feature = variant === "feature";
  const [src, setSrc] = useState(`https://i.ytimg.com/vi/${id}/${feature ? "maxresdefault" : "hqdefault"}.jpg`);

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
      onClick={() => {
        // Without video consent (cookie settings), play on YouTube instead of embedding it here.
        if (videoAllowed()) setPlaying(true);
        else window.open(`https://www.youtube.com/watch?v=${id}`, "_blank", "noopener");
      }}
      aria-label={`वीडियो चलाएँ: ${title}`}
      className="group absolute inset-0 block size-full cursor-pointer overflow-hidden bg-black text-left"
    >
      <Image
        src={src}
        alt=""
        fill
        priority={priority}
        sizes={feature ? "(min-width: 1024px) 700px, 100vw" : "(min-width: 1024px) 380px, 100vw"}
        onError={() => setSrc(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)}
        className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong group-hover:scale-[1.02]"
      />
      <PlayButton feature={feature} />
    </button>
  );
}
