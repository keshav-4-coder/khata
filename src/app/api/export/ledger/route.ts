import { toCsv } from "@/lib/csv";
import { toDecimal } from "@/lib/money";
import { isoDay } from "@/lib/time";
import { getLedgerForExport } from "@/server/reports";
import { getSession } from "@/server/session";

export async function GET() {
  const session = await getSession();
  if (!session) return new Response("Sign in to download this file.", { status: 401 });

  const entries = await getLedgerForExport(session.shopId);
  const csv = toCsv([
    ["Date", "Customer", "Mobile", "Type", "Amount (Rs)", "Note", "Status"],
    ...entries.map((e) => [
      isoDay(e.createdAt),
      e.customer.name,
      e.customer.phone,
      e.type === "CREDIT" ? "Credit" : "Payment",
      toDecimal(e.amount),
      e.note,
      e.voidedAt ? "Cancelled" : "Active",
    ]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="khata-${isoDay(new Date())}.csv"`,
    },
  });
}
