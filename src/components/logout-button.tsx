"use client";

import { useRouter } from "next/navigation";
import { send } from "@/lib/client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="min-h-9 text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
      onClick={async () => {
        await send("/api/auth/logout").catch(() => undefined);
        router.replace("/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
