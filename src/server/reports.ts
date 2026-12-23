import "server-only";
import { addDays, isoDay, startOfDay } from "@/lib/time";
import { listCustomers } from "./customers";
import { db } from "./db";

export async function getDashboard(shopId: string, now = new Date()) {
  const today = startOfDay(now);
  const [customers, sales, payments, products] = await Promise.all([
    listCustomers(shopId),
    db.sale.aggregate({ where: { shopId, voidedAt: null, createdAt: { gte: today } }, _sum: { total: true, paid: true }, _count: true }),
    db.ledgerEntry.aggregate({
      where: { shopId, voidedAt: null, type: "PAYMENT", createdAt: { gte: today } },
      _sum: { amount: true },
    }),
    db.product.findMany({ where: { shopId, active: true }, orderBy: { stockMilli: "asc" } }),
  ]);

  const debtors = customers.filter((c) => c.balance > 0);
  const buckets = [
    { label: "Up to 7 days", min: 0, max: 7 },
    { label: "8 to 30 days", min: 8, max: 30 },
    { label: "Over 30 days", min: 31, max: Infinity },
  ].map(({ label, min, max }) => ({
    label,
    amount: debtors.filter((c) => c.days >= min && c.days <= max).reduce((sum, c) => sum + c.balance, 0),
  }));

  return {
    toReceive: debtors.reduce((sum, c) => sum + c.balance, 0),
    debtorCount: debtors.length,
    buckets,
    followUps: debtors.toSorted((a, b) => b.days - a.days || b.balance - a.balance).slice(0, 6),
    soldToday: sales._sum.total ?? 0,
    salesToday: sales._count,
    cashToday: (sales._sum.paid ?? 0) + (payments._sum.amount ?? 0),
    lowStock: products.filter((p) => p.stockMilli <= p.lowMilli),
    isNew: customers.length === 0 && products.length === 0,
  };
}

/** One row per day, including days with no activity. */
export async function getDailyReport(shopId: string, days: number, now = new Date()) {
  const from = addDays(startOfDay(now), 1 - days);
  const [sales, payments] = await Promise.all([
    db.sale.findMany({ where: { shopId, voidedAt: null, createdAt: { gte: from } }, select: { createdAt: true, total: true, paid: true } }),
    db.ledgerEntry.findMany({
      where: { shopId, voidedAt: null, type: "PAYMENT", createdAt: { gte: from } },
      select: { createdAt: true, amount: true },
    }),
  ]);
  type Row = { day: string; sold: number; credit: number; collected: number };
  const rows = new Map(
    Array.from({ length: days }, (_, i) => {
      const day = isoDay(addDays(from, i));
      return [day, { day, sold: 0, credit: 0, collected: 0 }] as [string, Row];
    }),
  );
  for (const sale of sales) {
    const row = rows.get(isoDay(sale.createdAt));
    if (!row) continue;
    row.sold += sale.total;
    row.credit += sale.total - sale.paid;
    row.collected += sale.paid;
  }
  for (const payment of payments) {
    const row = rows.get(isoDay(payment.createdAt));
    if (row) row.collected += payment.amount;
  }
  return [...rows.values()];
}

export const getLedgerForExport = (shopId: string) =>
  db.ledgerEntry.findMany({
    where: { shopId },
    include: { customer: { select: { name: true, phone: true } } },
    orderBy: { createdAt: "asc" },
  });
