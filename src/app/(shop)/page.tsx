import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ReminderButton } from "@/components/reminder-button";
import { formatQty, formatRs } from "@/lib/money";
import { formatDate } from "@/lib/time";
import { getDashboard } from "@/server/reports";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Today" };

const AGE_COLORS = ["bg-ink/35", "bg-amber", "bg-cloth"];

export default async function TodayPage() {
  const { shopId, shopName } = await requireSession();
  const data = await getDashboard(shopId);

  return (
    <>
      <PageHeader title="Today" note={formatDate(new Date())}>
        <Link href="/sales/new" className="btn btn-main">New sale</Link>
      </PageHeader>

      {data.isNew && (
        <section className="sheet mb-6 p-6">
          <h2 className="text-xl font-bold">Set up your book</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li><Link className="btn-text" href="/products">Add the products you sell</Link></li>
            <li><Link className="btn-text" href="/customers">Add customers who buy on credit</Link></li>
          </ol>
        </section>
      )}

      <section className="sheet grid lg:grid-cols-[1fr_18rem]">
        <div className="p-6">
          <h2 className="font-medium text-muted">To receive from {data.debtorCount} {data.debtorCount === 1 ? "customer" : "customers"}</h2>
          <p className="text-5xl font-bold tabular-nums">{formatRs(data.toReceive)}</p>
          {data.toReceive > 0 && (
            <>
              <div aria-hidden className="mt-6 flex h-4 gap-0.5">
                {data.buckets.map((b, i) => b.amount > 0 && <div key={b.label} className={AGE_COLORS[i]} style={{ flexGrow: b.amount, flexBasis: 0 }} />)}
              </div>
              <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
                {data.buckets.map((b, i) => (
                  <div key={b.label}>
                    <dt className="flex items-center gap-2 text-sm text-muted"><i aria-hidden className={`size-3 ${AGE_COLORS[i]}`} />{b.label}</dt>
                    <dd className="font-medium tabular-nums">{formatRs(b.amount)}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>
        <dl className="grid grid-cols-2 border-t border-rule lg:grid-cols-1 lg:border-t-0 lg:border-l">
          <div className="p-6">
            <dt className="text-muted">Sold today</dt>
            <dd className="text-2xl font-bold tabular-nums">{formatRs(data.soldToday)}</dd>
            <dd className="text-sm text-muted">{data.salesToday} {data.salesToday === 1 ? "sale" : "sales"}</dd>
          </div>
          <div className="border-l border-rule p-6 lg:border-t lg:border-l-0">
            <dt className="text-muted">Money received today</dt>
            <dd className="text-2xl font-bold text-paid tabular-nums">{formatRs(data.cashToday)}</dd>
            <dd className="text-sm text-muted">Sales and old credit</dd>
          </div>
        </dl>
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
        <section className="sheet">
          <h2 className="px-4 pt-4 pb-2 text-xl font-bold">Remind first</h2>
          {data.followUps.length === 0 ? (
            <p className="px-4 pb-4 text-muted">Nobody owes you money right now.</p>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="ledger">
                <thead><tr><th>Customer</th><th>Oldest unpaid</th><th className="num">Owes</th><th><span className="sr-only">Action</span></th></tr></thead>
                <tbody>
                  {data.followUps.map((c) => (
                    <tr key={c.id}>
                      <td><Link href={`/customers/${c.id}`} className="font-medium underline-offset-4 hover:underline">{c.name}</Link></td>
                      <td className={c.days > 30 ? "font-medium text-cloth" : ""}>{c.days === 0 ? "Today" : `${c.days} ${c.days === 1 ? "day" : "days"}`}</td>
                      <td className="num">{formatRs(c.balance)}</td>
                      <td className="num"><ReminderButton shop={shopName} name={c.name} phone={c.phone} balance={c.balance} className="btn-text" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="sheet p-4">
          <h2 className="mb-2 text-xl font-bold">Running low</h2>
          {data.lowStock.length === 0 ? (
            <p className="text-muted">Everything is above its warning level.</p>
          ) : (
            <ul>
              {data.lowStock.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 border-t border-rule py-2">
                  <span>{p.name}</span>
                  <span className="font-medium whitespace-nowrap text-amber">{formatQty(p.stockMilli)} {p.unit}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/products" className="btn-text mt-2">Go to stock</Link>
        </section>
      </div>
    </>
  );
}
