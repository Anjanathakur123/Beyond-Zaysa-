import { Container } from "./SectionHeading";

export function Newsletter() {
  return (
    <section aria-labelledby="newsletter-title" className="bg-bz-cream py-14 lg:py-20">
      <Container className="flex flex-col items-center text-center">
        <h2 id="newsletter-title" className="font-heading text-[22px] font-semibold leading-snug text-bz-brown">
          धर्म, कथा और तथ्य—हर हफ्ते आपके इनबॉक्स में
        </h2>
        <p className="mt-4 text-base text-bz-brown">
          व्रत-त्योहार, मंदिर, माइथोलॉजी और ट्रेंडिंग खबरें—सब शोध-आधारित।
        </p>
        {/* TODO: wire this up to the newsletter provider; the form does not submit anywhere yet. */}
        <div
          role="group"
          aria-label="न्यूज़लेटर"
          className="mt-8 flex w-full max-w-[513px] overflow-hidden rounded-full bg-white shadow-bz-pill"
        >
          <label htmlFor="newsletter-email" className="sr-only">
            ईमेल पता
          </label>
          <input
            id="newsletter-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            className="h-12 min-w-0 flex-1 bg-white px-6 text-base text-bz-ink placeholder:text-bz-meta"
          />
          <button
            type="button"
            className="h-12 shrink-0 rounded-full bg-bz-saffron px-7 text-base font-medium text-bz-brown hover:bg-bz-gold active:scale-[0.97] motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong"
          >
            Subscribe
          </button>
        </div>
      </Container>
    </section>
  );
}
