import { getVratKatha } from "@/lib/wordpress";
import { safe } from "@/lib/safe";
import { ChevronRight } from "./icons";
import { toSitePath } from "@/lib/routes";

export async function VratKathaGrid() {
  const items = await safe(getVratKatha(6), []);
  if (items.length === 0) return <p className="text-bz-muted">अभी कोई व्रत कथा उपलब्ध नहीं।</p>;
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-[27px] gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((v) => (
        <li key={v.id}>
          <article className="group relative flex h-full flex-col gap-2 rounded border-l-[3px] border-bz-saffron bg-white p-4 shadow-bz-vrat has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bz-saffron active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong">
            <h3 className="font-heading text-base font-semibold leading-snug text-bz-brown">
              <a href={toSitePath(v.link)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                {v.title}
              </a>
            </h3>
            <p className="text-xs text-bz-meta">व्रत कथा</p>
            {v.excerpt && <p className="line-clamp-1 text-base leading-normal text-black">{v.excerpt}</p>}
            <span className="mt-auto inline-flex items-center gap-2 pt-5 text-base text-bz-saffron group-hover:underline">
              और पढ़ें <ChevronRight />
            </span>
          </article>
        </li>
      ))}
    </ul>
  );
}
