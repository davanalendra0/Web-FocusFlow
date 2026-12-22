import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="py-6">
      <h1 className="font-display text-[22px] font-extrabold">Page not found</h1>
      <Link
        to="/"
        className="mt-3 inline-flex min-h-11 items-center text-focus underline underline-offset-4"
      >
        Go to Dashboard
      </Link>
    </section>
  );
}