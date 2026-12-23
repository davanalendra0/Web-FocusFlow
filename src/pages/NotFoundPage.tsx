import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <>
      <h1 className="font-display text-[22px] font-extrabold">Page not found</h1>
      <Link
        to="/"
        className="mt-2 inline-flex min-h-11 items-center text-focus underline"
      >
        Go to Dashboard
      </Link>
    </>
  );
}