"use client";

import { Minus, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { newRequestId, send } from "@/lib/client";
import { formatQty, formatRs, lineTotal, parseQty, parseRupees, toDecimal } from "@/lib/money";

type Product = { id: string; name: string; unit: string; price: number; stockMilli: number };
type Customer = { id: string; name: string; balance: number; creditLimit: number | null };
type Line = { product: Product; qty: string };
type PayMode = "full" | "none" | "part";

export function SaleForm({ products, customers, initialCustomer }: { products: Product[]; customers: Customer[]; initialCustomer: string }) {
  const router = useRouter();
  const [requestId] = useState(newRequestId);
  const [lines, setLines] = useState<Line[]>([]);
  const [search, setSearch] = useState("");
  const [customerId, setCustomerId] = useState(initialCustomer);
  const [mode, setMode] = useState<PayMode>(initialCustomer ? "none" : "full");
  const [part, setPart] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Shown for guidance only. The server works out the real total from its own prices.
  const total = lines.reduce((sum, l) => sum + lineTotal(l.product.price, parseQty(l.qty) ?? 0), 0);
  const paid = mode === "full" ? total : mode === "none" ? 0 : (parseRupees(part) ?? 0);
  const due = Math.max(0, total - paid);
  const customer = customers.find((c) => c.id === customerId);
  const visible = products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));

  const setQty = (id: string, qty: string) =>
    setLines((all) => all.map((l) => (l.product.id === id ? { ...l, qty } : l)));

  function step(product: Product, by: number) {
    setLines((all) => {
      const line = all.find((l) => l.product.id === product.id);
      if (!line) return [...all, { product, qty: "1" }];
      const next = Math.max(0, (parseQty(line.qty) ?? 0) + by * 1000);
      return next === 0
        ? all.filter((l) => l !== line)
        : all.map((l) => (l === line ? { ...l, qty: toDecimal(next, 3) } : l));
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await send("/api/sales", {
        customerId,
        requestId,
        paid: mode === "part" ? part : toDecimal(paid),
        items: lines.map((l) => ({ productId: l.product.id, qtyMilli: l.qty })),
      });
      router.push(customerId ? `/customers/${customerId}` : "/sales");
      router.refresh();
    } catch (cause) {
      setError((cause as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
      <section aria-label="Products" className="sheet">
        <div className="p-4">
          <label htmlFor="search" className="mb-1 block font-medium">Find a product</label>
          <input id="search" type="search" className="input" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} />
        </div>
        <ul className="max-h-[26rem] overflow-y-auto border-t border-rule">
          {visible.map((product) => (
            <li key={product.id} className="border-b border-rule last:border-0">
              <button type="button" disabled={product.stockMilli === 0} onClick={() => step(product, 1)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-desk disabled:text-muted">
                <span>
                  <span className="block font-medium">{product.name}</span>
                  <span className="text-sm text-muted">{product.stockMilli === 0 ? "Out of stock" : `${formatQty(product.stockMilli)} ${product.unit} left`}</span>
                </span>
                <span className="tabular-nums">{formatRs(product.price)}</span>
              </button>
            </li>
          ))}
          {visible.length === 0 && <li className="p-4 text-muted">No product matches that name.</li>}
        </ul>
      </section>

      <section aria-label="This sale" className="sheet p-4 sm:p-6">
        {lines.length === 0 ? (
          <p className="py-6 text-muted">Choose products from the list to start the sale.</p>
        ) : (
          <ul>
            {lines.map(({ product, qty }) => (
              <li key={product.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-rule py-3">
                <span className="min-w-28 flex-1 font-medium">{product.name}</span>
                <span className="flex items-center gap-1">
                  <button type="button" className="btn btn-line px-3" aria-label={`Less ${product.name}`} onClick={() => step(product, -1)}><Minus className="size-4" /></button>
                  <input className="input w-16 px-1 text-center" inputMode="decimal" aria-label={`Quantity of ${product.name} in ${product.unit}`} value={qty} onChange={(e) => setQty(product.id, e.target.value)} />
                  <button type="button" className="btn btn-line px-3" aria-label={`More ${product.name}`} onClick={() => step(product, 1)}><Plus className="size-4" /></button>
                </span>
                <span className="w-20 text-right tabular-nums">{formatRs(lineTotal(product.price, parseQty(qty) ?? 0))}</span>
                <button type="button" className="py-2 text-muted hover:text-ink" aria-label={`Remove ${product.name}`} onClick={() => setLines((all) => all.filter((l) => l.product.id !== product.id))}><X className="size-4" /></button>
              </li>
            ))}
          </ul>
        )}

        <p className="flex items-baseline justify-between py-4 text-2xl font-bold">
          <span>Total</span>
          <span className="tabular-nums">{formatRs(total)}</span>
        </p>

        <label htmlFor="customer" className="mb-1 block font-medium">Customer</label>
        <select id="customer" className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Walk-in customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}{c.balance > 0 ? ` (owes ${formatRs(c.balance)})` : ""}</option>
          ))}
        </select>

        <fieldset className="mt-4">
          <legend className="mb-1 font-medium">Paid now</legend>
          <div className="flex flex-wrap gap-x-5">
            {([["full", "Full amount"], ["part", "Part"], ["none", "Nothing, all on credit"]] as const).map(([value, label]) => (
              <label key={value} className="flex min-h-11 items-center gap-2">
                <input type="radio" name="mode" checked={mode === value} onChange={() => setMode(value)} />
                {label}
              </label>
            ))}
          </div>
          {mode === "part" && <input className="input" inputMode="decimal" aria-label="Amount paid now in rupees" placeholder="Amount in rupees" value={part} onChange={(e) => setPart(e.target.value)} />}
        </fieldset>

        {due > 0 && (
          <p className="mt-3 text-cloth">
            {customer
              ? `${formatRs(due)} goes on ${customer.name}'s khata. New balance: ${formatRs(customer.balance + due)}${customer.creditLimit === null ? "." : ` of ${formatRs(customer.creditLimit)} limit.`}`
              : "Choose a customer to sell on credit."}
          </p>
        )}
        {error && <p role="alert" className="mt-3 font-medium text-cloth">{error}</p>}
        <button className="btn btn-main mt-5 w-full" disabled={saving || lines.length === 0}>{saving ? "Saving..." : "Save sale"}</button>
      </section>
    </form>
  );
}
