import type { Metadata } from "next";
import Link from "next/link";
import { DailyChart } from "@/components/daily-chart";
import { PageHeader } from "@/components/page-header";
import { formatRs } from "@/lib/money";
import { formatDate } from "@/lib/time";
import { getDailyReport } from "@/server/reports";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Reports" };
const RANGES = [7, 14, 30];

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  const { shopId } = await requireSession();
  const asked = Number((await searchParams).days);
  const range = RANGES.includes(asked) ? asked : 14;
  const days = await getDailyReport(shopId, range);
  const sum = (key: "sold" | "credit" | "collected") => days.reduce((total, d) => total + d[key], 0);

  return (
    <>
      <PageHeader title="Reports">
        <a href="/api/export/ledger" download className="btn btn-line">Download ledger (CSV)</a>
      </PageHeader>
      <nav aria-label="Period" className="mb-4 flex flex-wrap gap-2">
        {RANGES.map((n) => (
          <Link key={n} href={`/reports?days=${n}`} aria-current={n === range ? "page" : undefined} className={`btn ${n === range ? "btn-main" : "btn-line"}`}>{n} days</Link>
        ))}
      </nav>
      <section className="sheet p-4 sm:p-6"><DailyChart days={days} /></section>
      <div className="sheet mt-6 overflow-x-auto">
        <table className="ledger">
          <thead><tr><th>Day</th><th className="num margin-rule">Sold</th><th className="num">On credit</th><th className="num">Money received</th></tr></thead>
          <tbody>
            <tr className="font-bold"><td>Total</td><td className="num margin-rule">{formatRs(sum("sold"))}</td><td className="num">{formatRs(sum("credit"))}</td><td className="num">{formatRs(sum("collected"))}</td></tr>
            {days.toReversed().map((d) => (
              <tr key={d.day}><td>{formatDate(new Date(`${d.day}T06:00:00Z`))}</td><td className="num margin-rule">{formatRs(d.sold)}</td><td className="num">{formatRs(d.credit)}</td><td className="num">{formatRs(d.collected)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
