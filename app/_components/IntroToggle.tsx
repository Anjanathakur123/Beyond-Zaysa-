"use client";

import { useId, useState } from "react";
import type { Lang } from "@/lib/english-path";
import { CATEGORY_PAGE_COPY } from "@/lib/page-copy";

/**
 * "परिचय" copy with the live "और पढ़ें / कम पढ़ें" expand. The extra copy stays in the DOM (inert when
 * collapsed) so it is still indexable; height animates via grid rows, a rare interaction.
 * `intro` and `more` must already be sanitised (lib/sanitize.ts) by the server component that passes them.
 */
export function IntroToggle({ intro, more, lang }: { intro: string; more: string; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const copy = CATEGORY_PAGE_COPY[lang];
  const id = useId();
  return (
    <div>
      <div className="bz-intro text-base leading-normal text-black" dangerouslySetInnerHTML={{ __html: intro }} />
      {more && (
        <>
          <div
            id={id}
            inert={!open}
            className={`grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-300 motion-safe:ease-out-strong ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
          >
            <div className="overflow-hidden">
              <div className="bz-intro pt-1 text-base leading-normal text-black" dangerouslySetInnerHTML={{ __html: more }} />
            </div>
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((v) => !v)}
            className="mt-2 inline-flex min-h-11 items-center rounded border border-bz-brown bg-white px-4 text-base text-bz-brown hover:bg-bz-brown hover:text-white active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong"
          >
            {open ? copy.readLess : copy.readMore}
          </button>
        </>
      )}
    </div>
  );
}
