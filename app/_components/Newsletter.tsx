import { Container } from "./SectionHeading";

/** Newsletter band (v2 design): cream band above the footer, copy on the left, email + subscribe on the right. */
export function Newsletter() {
  return (
    <section aria-labelledby="newsletter-title" className="border-t border-hz-rule bg-hz-band font-hz-text">
      <Container className="flex flex-wrap items-center justify-between gap-6 py-10">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1.5">
          <h2
            id="newsletter-title"
            className="m-0 font-hz-display text-[24px] font-normal leading-[1.3] text-bz-brown md:text-[28px]"
          >
            धर्म, कथा और तथ्य, हर हफ्ते आपके इनबॉक्स में
          </h2>
          <p className="m-0 text-base leading-[1.6] text-hz-body">व्रत-त्योहार, मंदिर, माइथोलॉजी और ट्रेंडिंग खबरें। सब शोध-आधारित।</p>
        </div>
        {/* TODO: wire this up to the newsletter provider; the form does not submit anywhere yet. */}
        <div role="group" aria-label="न्यूज़लेटर" className="flex min-w-0 max-w-[460px] flex-[1_1_320px] flex-wrap gap-2">
          <label htmlFor="newsletter-email" className="sr-only">
            ईमेल
          </label>
          <input
            id="newsletter-email"
            type="email"
            autoComplete="email"
            placeholder="अपना ईमेल लिखें"
            className="h-12 min-w-0 flex-[1_1_200px] rounded-[4px] border border-[#C9B691] bg-white px-4 text-base text-hz-ink placeholder:text-hz-caption focus-visible:border-bz-brown"
          />
          <button
            type="button"
            className="h-12 shrink-0 rounded-[4px] bg-bz-saffron px-6 text-base font-bold text-hz-ink hover:bg-[#E09600] active:scale-[0.97] motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong"
          >
            सब्सक्राइब करें
          </button>
        </div>
      </Container>
    </section>
  );
}
