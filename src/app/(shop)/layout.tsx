import { LogoutButton } from "@/components/logout-button";
import { Nav } from "@/components/nav";
import { requireSession } from "@/server/session";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const { shopName } = await requireSession();
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-white focus:p-3">Skip to content</a>
      <aside className="bg-cloth text-white md:sticky md:top-0 md:h-dvh md:pr-1.5">
        <div className="flex h-full items-center justify-between md:flex-col md:items-stretch md:justify-start md:[border-right:2px_dashed_rgb(255_255_255/0.55)]">
          <p className="px-4 py-3 text-lg leading-tight font-bold md:px-6 md:py-6 md:text-xl">{shopName}</p>
          <Nav />
          <div className="px-4 md:mt-auto md:px-6 md:pb-6"><LogoutButton /></div>
        </div>
      </aside>
      <main id="main" className="mx-auto w-full max-w-6xl p-4 pb-24 md:p-8">{children}</main>
    </div>
  );
}
