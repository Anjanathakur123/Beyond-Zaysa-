import { NewsletterForm } from "./NewsletterForm";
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
        <NewsletterForm />
      </Container>
    </section>
  );
}
