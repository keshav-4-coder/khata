import { daysBetween } from "./time.ts";

export type AgingEntry = { type: "CREDIT" | "PAYMENT"; amount: number; createdAt: Date };

/**
 * Works out how old a customer's debt is.
 *
 * Shopkeepers settle the oldest credit first, so payments are applied to
 * credits in date order. The first credit not fully covered is the oldest
 * unpaid one, and its age decides who to remind first.
 */
export function ageDebt(entries: AgingEntry[], now = new Date()) {
  let paid = 0;
  const credits: AgingEntry[] = [];
  for (const entry of entries) {
    if (entry.type === "PAYMENT") paid += entry.amount;
    else credits.push(entry);
  }
  credits.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  let balance = 0 - paid; // not -paid, which gives -0 for customers who have paid nothing
  let oldestUnpaid: Date | null = null;
  for (const credit of credits) {
    balance += credit.amount;
    if (balance > 0 && !oldestUnpaid) oldestUnpaid = credit.createdAt;
  }
  return { balance, oldestUnpaid, days: oldestUnpaid ? daysBetween(oldestUnpaid, now) : 0 };
}
