"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { send } from "@/lib/client";

export function AuthForm({ url, submit, children }: { url: string; submit: string; children: ReactNode }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await send(url, Object.fromEntries(new FormData(event.currentTarget)));
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError((cause as Error).message);
      setSaving(false);
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      {children}
      {error && <p role="alert" className="font-medium text-cloth">{error}</p>}
      <button className="btn btn-main w-full" disabled={saving}>{saving ? "One moment..." : submit}</button>
    </form>
  );
}
