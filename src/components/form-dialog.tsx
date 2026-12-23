"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { newRequestId, send } from "@/lib/client";

type Props = {
  /** Text of the button that opens the dialog, and its look. */
  trigger: ReactNode;
  triggerClass?: string;
  title: string;
  submit: string;
  url: string;
  method?: "POST" | "PATCH";
  /** Values sent along with the typed fields. */
  extra?: Record<string, string>;
  danger?: boolean;
  children?: ReactNode;
};

/** A button that opens a form in a dialog and saves it through the API. */
export function FormDialog({ trigger, triggerClass = "btn btn-line", title, submit, url, method, extra, danger, children }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [requestId, setRequestId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function open() {
    // One id per opened form: pressing save again after a lost reply is safe.
    setRequestId(newRequestId());
    setError("");
    dialog.current?.showModal();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await send(url, { ...Object.fromEntries(new FormData(event.currentTarget)), ...extra, requestId }, method);
      dialog.current?.close();
      router.refresh();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button type="button" className={triggerClass} onClick={open}>{trigger}</button>
      <dialog ref={dialog} aria-labelledby={titleId} className="w-[min(28rem,calc(100vw-2rem))] rounded border-t-8 border-cloth bg-white p-6 text-left text-ink">
        {/* The key clears old values each time the dialog opens. */}
        <form key={requestId} onSubmit={onSubmit} className="space-y-4 text-base font-normal whitespace-normal">
          <h2 id={titleId} className="text-xl font-bold">{title}</h2>
          {children}
          {error && <p role="alert" className="font-medium text-cloth">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn btn-line" onClick={() => dialog.current?.close()}>Close</button>
            <button className={`btn ${danger ? "bg-cloth text-white hover:bg-cloth-dark" : "btn-main"}`} disabled={saving}>
              {saving ? "Saving..." : submit}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
