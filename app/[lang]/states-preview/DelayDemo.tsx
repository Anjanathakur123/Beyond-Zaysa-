"use client";

import { useState } from "react";
import type { Lang } from "@/lib/english-path";
import { MORE_BUTTON } from "../../_components/button-styles";
import { CategoryListingSkeleton } from "../../_components/Skeletons";

/** Remounts the real list skeleton so its 300ms fade-in delay (.bz-skeleton-delay) can be watched again. */
export function DelayDemo({ lang }: { lang: Lang }) {
  const [run, setRun] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={() => setRun((n) => n + 1)} className={`${MORE_BUTTON} self-start cursor-pointer`}>
        300ms देरी फिर से दिखाएँ (Replay)
      </button>
      <div key={run} className="min-h-[200px] overflow-hidden">
        <CategoryListingSkeleton lang={lang} />
      </div>
    </div>
  );
}
