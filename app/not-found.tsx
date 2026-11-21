import Link from "next/link";
import { Container } from "./_components/SectionHeading";

export default function NotFound() {
  return (
    <main id="main" className="flex-1 bg-bz-cream py-20">
      <Container className="flex flex-col items-center gap-4 text-center">
        <p className="text-base font-semibold text-bz-saffron">404</p>
        <h1 className="font-heading text-3xl font-semibold text-bz-brown">यह पृष्ठ नहीं मिला</h1>
        <p className="text-bz-muted">जो लिंक आपने खोला, वह मौजूद नहीं है या हटा दिया गया है।</p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded border border-bz-brown px-4 text-base text-bz-brown hover:bg-bz-brown hover:text-white active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong"
        >
          होम पर जाएँ
        </Link>
      </Container>
    </main>
  );
}
