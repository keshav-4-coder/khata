"use client";

import { BookOpen, ChartColumn, House, Package, ReceiptText } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Today", icon: House },
  { href: "/customers", label: "Customers", icon: BookOpen },
  { href: "/sales", label: "Sales", icon: ReceiptText },
  { href: "/products", label: "Stock", icon: Package },
  { href: "/reports", label: "Reports", icon: ChartColumn },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 flex bg-cloth pb-[env(safe-area-inset-bottom)] md:static md:flex-col md:gap-1 md:p-3">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs md:flex-none md:flex-row md:gap-3 md:rounded md:px-3 md:text-base ${active ? "bg-white font-medium text-cloth" : "text-white hover:bg-cloth-dark"}`}
          >
            <Icon aria-hidden className="size-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
