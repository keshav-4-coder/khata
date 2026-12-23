"use client";

import { useId, useRef, useState } from "react";
import { reminderText, smsUrl, whatsappUrl, type Language } from "@/lib/reminder";

type Props = { shop: string; name: string; phone: string | null; balance: number; className?: string };

/** Prepares a reminder. The shopkeeper sends it from their own WhatsApp or SMS app. */
export function ReminderButton({ shop, name, phone, balance, className = "btn btn-line" }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [lang, setLang] = useState<Language>("ne");
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);

  function choose(next: Language) {
    setLang(next);
    setText(reminderText(next, shop, name, balance));
    setCopied(false);
  }

  return (
    <>
      <button type="button" className={className} onClick={() => { choose(lang); dialog.current?.showModal(); }}>
        Remind<span className="sr-only"> {name}</span>
      </button>
      <dialog ref={dialog} aria-labelledby={`${id}-title`} className="w-[min(30rem,calc(100vw-2rem))] rounded border-t-8 border-cloth bg-white p-6 text-left text-base whitespace-normal text-ink">
        <h2 id={`${id}-title`} className="text-xl font-bold">Remind {name}</h2>
        <div className="mt-3 flex gap-4">
          {([["ne", "नेपाली"], ["en", "English"]] as const).map(([value, label]) => (
            <label key={value} className="flex min-h-9 items-center gap-2">
              <input type="radio" name={`${id}-lang`} checked={lang === value} onChange={() => choose(value)} />
              {label}
            </label>
          ))}
        </div>
        <label htmlFor={`${id}-text`} className="mt-2 mb-1 block font-medium">Message</label>
        <textarea id={`${id}-text`} rows={4} className="input py-2" value={text} onChange={(e) => { setText(e.target.value); setCopied(false); }} />
        {!phone && <p className="mt-2 text-muted">Add a mobile number to send this by WhatsApp or SMS.</p>}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-line" onClick={() => dialog.current?.close()}>Close</button>
          <button type="button" className="btn btn-line" onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true))}>
            {copied ? "Copied" : "Copy"}
          </button>
          {phone && <a className="btn btn-line" href={smsUrl(phone, text)}>SMS</a>}
          {phone && <a className="btn btn-main" href={whatsappUrl(phone, text)} target="_blank" rel="noreferrer">WhatsApp</a>}
        </div>
      </dialog>
    </>
  );
}
