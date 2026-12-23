import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg p-8">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-2 mb-5">The link may be old, or the record belongs to another shop.</p>
      <Link href="/" className="btn btn-main">Go to today</Link>
    </main>
  );
}
