import Image from "next/image";
import Link from "next/link";
import { formatDateEn, formatTimeEn } from "@/lib/format";
import { sanitizeWpHtml } from "@/lib/sanitize";
import { CalendarIcon, ClockIcon } from "./icons";

type Pill = { label: string; href: string };

/**
 * Full-width banner (live: min-height 415px, image cover/top-center). `overlay` is the live tint:
 * brown 65% on category archives, black 66% on posts with a featured image, none on the illustrated
 * news / vrat katha banner.
 */
export function PageHero({
  image,
  overlay = "none",
  title,
  titleClassName = "font-heading font-bold [font-synthesis-weight:auto]",
  description,
  descriptionClassName = "max-w-[1040px] text-sm md:text-lg",
  imageClassName = "object-top",
  heightClassName = "min-h-[275px] md:min-h-[415px]",
  pills,
  label,
  date,
}: {
  /** Omit for the flat tinted banner (About page: brown overlay straight on white). */
  image?: string;
  overlay?: "brown" | "black" | "none";
  title: string;
  titleClassName?: string;
  /** Trusted HTML from the CMS copy (may contain <br>). */
  description?: string;
  /** Overrides the description width / size (the live vrat katha intro is ~58% wide). */
  descriptionClassName?: string;
  /** Object-position of the background (default top; the vrat katha banners use centre). */
  imageClassName?: string;
  /** Overrides the banner min-height classes (live vrat katha banner: 375px). */
  heightClassName?: string;
  pills?: Pill[];
  label?: string;
  /** Raw WP date string; renders the "date | time" row. */
  date?: string;
}) {
  return (
    <section className={`relative isolate flex items-center justify-center overflow-hidden ${heightClassName} ${image ? "bg-bz-brown" : "bg-white"}`}>
      {image && <Image src={image} alt="" fill priority sizes="100vw" className={`-z-20 object-cover ${imageClassName}`} />}
      {overlay !== "none" && (
        <div
          aria-hidden
          className={`absolute inset-0 -z-10 ${overlay === "brown" ? "bg-[#4A301B]/65" : "bg-black/66"}`}
        />
      )}
      <div className="mx-auto flex w-full max-w-[1100px] flex-col items-center gap-3 px-4 py-8 text-center text-white md:gap-5">
        {label && <p className="text-base font-semibold leading-normal">{label}</p>}
        <h1
          className={`max-w-[900px] text-balance text-2xl leading-[1.2] text-white md:text-[48px] ${titleClassName}`}
        >
          {title}
        </h1>
        {description && (
          <p
            className={`leading-normal ${descriptionClassName}`}
            dangerouslySetInnerHTML={{ __html: sanitizeWpHtml(description.replace(/^<p>|<\/p>$/g, "")) }}
          />
        )}
        {pills && pills.length > 0 && (
          <ul className="flex flex-wrap items-center justify-center gap-3">
            {pills.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="inline-flex min-h-11 items-center rounded-[3px] bg-bz-gold px-4 text-sm font-medium text-white shadow-bz-pill hover:bg-bz-saffron active:scale-[0.97] motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong md:text-base"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {date && (
          <p className="flex items-center gap-4 text-sm leading-normal">
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon />
              <time dateTime={date}>{formatDateEn(date)}</time>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon />
              {formatTimeEn(date)}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
