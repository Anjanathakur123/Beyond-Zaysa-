import Link from "next/link";
import Image from "next/image";
import { DEITIES } from "@/lib/deities";
import { Band, SectionHeading } from "./SectionHeading";

const card =
  "group flex items-center gap-3 rounded-xl bg-white p-3 shadow-[1px_3px_18.1px_0_rgba(255,200,89,0.19)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bz-saffron active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong";

/** "देवी-देवताओं पर आधारित उपवास": 10 deity cards (round image, name, subtitle). Shared with the vrat katha landing (round 2). */
export function DeityGrid() {
  return (
    <Band aria-labelledby="deity-title" className="bg-bz-cream">
      <SectionHeading id="deity-title" title="देवी-देवताओं पर आधारित उपवास" size="lg" />
      <ul className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {DEITIES.map((d) => {
          const inner = (
            <>
              <span className="relative size-[51px] shrink-0 overflow-hidden rounded-full bg-bz-surface-2">
                <Image src={d.img} alt="" fill sizes="51px" className="object-cover" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-heading text-base font-semibold leading-snug text-bz-brown">{d.name}</span>
                <span className="text-sm leading-snug text-[#8f8f8f]">{d.sub}</span>
              </span>
            </>
          );
          return (
            <li key={d.name}>
              {d.href ? (
                <Link href={d.href} className={`relative ${card}`}>
                  {inner}
                </Link>
              ) : (
                <div className={card}>{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Band>
  );
}
