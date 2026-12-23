import type { Metadata } from "next";
import Link from "next/link";
import { FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { formatQty, formatRs } from "@/lib/money";
import { formatDateTime } from "@/lib/time";
import { listSales } from "@/server/sales";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Sales" };

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const { shopId } = await requireSession();
  const page = Math.min(100_000, Math.max(1, Math.floor(Number((await searchParams).page)) || 1));
  const { sales, pages } = await listSales(shopId, page);

  return (
    <>
      <PageHeader title="Sales"><Link href="/sales/new" className="btn btn-main">New sale</Link></PageHeader>
      <div className="sheet overflow-x-auto">
        {sales.length === 0 ? (
          <p className="p-6 text-muted">{page > 1 ? "There are no sales on this page." : "Your sales will be listed here."}</p>
        ) : (
          <table className="ledger">
            <thead><tr><th>When</th><th>Customer and items</th><th className="num margin-rule">Total</th><th className="num">On credit</th><th><span className="sr-only">Action</span></th></tr></thead>
            <tbody>
              {sales.map((s) => {
                const strike = s.voidedAt ? "text-muted line-through" : "";
                return (
                  <tr key={s.id}>
                    <td className="whitespace-nowrap">{formatDateTime(s.createdAt)}</td>
                    <td className="min-w-52">
                      {s.customer ? <Link href={`/customers/${s.customer.id}`} className="font-medium underline-offset-4 hover:underline">{s.customer.name}</Link> : <span className="font-medium">Walk-in customer</span>}
                      <span className={`block text-sm ${strike || "text-muted"}`}>{s.items.map((i) => `${i.name} ${formatQty(i.qtyMilli)} ${i.unit}`).join(", ")}</span>
                    </td>
                    <td className={`num margin-rule ${strike}`}>{formatRs(s.total)}</td>
                    <td className={`num ${strike || "text-cloth"}`}>{s.total > s.paid && formatRs(s.total - s.paid)}</td>
                    <td className="num">
                      {s.voidedAt ? <span className="text-muted">Cancelled</span> : (
                        <FormDialog trigger="Cancel" triggerClass="btn-text" title="Cancel this sale?" submit="Cancel sale" danger url={`/api/sales/${s.id}/void`}>
                          <p>The items go back into stock{s.total > s.paid ? ` and ${formatRs(s.total - s.paid)} comes off the customer's khata` : ""}.</p>
                          {s.paid > 0 && <p>Return the {formatRs(s.paid)} that was paid.</p>}
                        </FormDialog>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center gap-4">
          {page > 1 && <Link href={`/sales?page=${page - 1}`} className="btn btn-line">Newer</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={`/sales?page=${page + 1}`} className="btn btn-line">Older</Link>}
        </nav>
      )}
    </>
  );
}
