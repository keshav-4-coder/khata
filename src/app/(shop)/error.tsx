"use client";

export default function ShopError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="sheet p-6">
      <h1 className="text-2xl font-bold">This page did not load</h1>
      <p className="mt-1 mb-4">Your records are safe. Check that the server and database are running, then try again.</p>
      <button type="button" className="btn btn-main" onClick={reset}>Try again</button>
    </div>
  );
}
