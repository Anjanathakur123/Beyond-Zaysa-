import Link from "next/link";

export function SectionHeading({
  id,
  title,
  href,
  linkLabel = "सभी देखें",
  size = "md",
}: {
  id?: string;
  title: string;
  href?: string;
  linkLabel?: string;
  /** "lg" = 30px heading (explore page). */
  size?: "md" | "lg";
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 id={id} className={`font-heading font-semibold text-bz-brown ${size === "lg" ? "text-[30px] leading-normal" : "text-2xl"}`}>{title}</h2>
      {href && (
        <Link
          href={href}
          className="inline-flex min-h-11 shrink-0 items-center rounded border border-bz-brown px-4 text-base font-medium text-bz-brown hover:bg-bz-brown hover:text-white active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

/** Live site content width: 1300px plus 16px side padding. */
export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1332px] px-4 ${className}`}>{children}</div>;
}

/** Full-bleed coloured band with the live site's ~60px vertical rhythm. */
export function Band({
  children,
  className = "",
  ...rest
}: { children: React.ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section {...rest} className={`py-10 lg:py-[60px] ${className}`}>
      <Container>{children}</Container>
    </section>
  );
}
