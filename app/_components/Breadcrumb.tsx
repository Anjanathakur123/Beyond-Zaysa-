import Link from "next/link";
import { LINKS } from "./links";
import { FacebookIcon, InstagramIcon, YouTubeIcon } from "./icons";

export type Crumb = { label: string; href?: string };

/** Live breadcrumb: gold links, pink (#c36) separators and current page. */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 text-base leading-normal">
      <ol className="flex flex-wrap items-center gap-x-1.5">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
              {item.href && !last ? (
                <Link href={item.href} className="text-bz-saffron hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="text-[#cc3366]">
                  {item.label}
                </span>
              )}
              {!last && (
                <span aria-hidden className="text-bz-saffron">
                  -
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const share =
  "flex size-11 items-center justify-center rounded-full text-black hover:text-bz-saffron active:scale-[0.97] motion-safe:transition-[scale,color] motion-safe:duration-150 motion-safe:ease-out-strong";

/** Social links row (live "share" icons are plain profile links). */
export function ShareIcons() {
  return (
    <ul className="flex shrink-0 items-center">
      <li>
        <a href={LINKS.instagram} aria-label="Beyond Zasya on Instagram" className={share}>
          <InstagramIcon className="size-6" />
        </a>
      </li>
      <li>
        <a href={LINKS.facebook} aria-label="Beyond Zasya on Facebook" className={share}>
          <FacebookIcon className="size-6" />
        </a>
      </li>
      <li>
        <a href={LINKS.youtube} aria-label="Beyond Zasya on YouTube" className={share}>
          <YouTubeIcon className="size-6" />
        </a>
      </li>
    </ul>
  );
}

export function BreadcrumbBar({ items }: { items: Crumb[] }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4">
      <Breadcrumb items={items} />
      <ShareIcons />
    </div>
  );
}
