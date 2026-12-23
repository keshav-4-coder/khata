import { redirect } from "next/navigation";
import { getSession } from "@/server/session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getSession()) redirect("/");
  return (
    <div className="grid min-h-dvh md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="bg-cloth p-2 text-white">
        <div className="stitch-b flex h-full flex-col justify-between gap-8 p-6 md:border-b-0 md:p-10 md:[border-right:2px_dashed_rgb(255_255_255/0.55)]">
          <p className="text-xl font-bold">Khata</p>
          <p className="max-w-md text-3xl leading-tight font-bold md:text-5xl">Know who owes you, how much, and since when.</p>
          <p className="hidden max-w-sm text-lg md:block">Keep credit, payments and stock in one book that adds itself up.</p>
        </div>
      </div>
      <main className="flex items-center bg-white p-6 md:p-12">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
