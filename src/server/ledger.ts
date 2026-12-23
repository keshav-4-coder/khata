import "server-only";
import { formatRs } from "@/lib/money";
import { AppError, notFound } from "@/lib/errors";
import type { EntryInput } from "@/lib/validation";
import { db, isUniqueViolation, type Tx } from "./db";

/**
 * Locks the customer row until the transaction ends. Two sales on credit at the
 * same moment then run one after the other, so neither can slip past the limit.
 */
export async function lockCustomer(tx: Tx, shopId: string, customerId: string) {
  const rows = await tx.$queryRaw<{ id: string; name: string; creditLimit: number | null }[]>`
    SELECT "id", "name", "creditLimit" FROM "Customer"
    WHERE "id" = ${customerId} AND "shopId" = ${shopId}
    FOR UPDATE`;
  if (!rows[0]) throw notFound("That customer");
  return rows[0];
}

/** The balance is always added up from the entries; it is never stored. */
export async function getBalance(tx: Tx, customerId: string) {
  const sums = await tx.ledgerEntry.groupBy({
    by: ["type"],
    where: { customerId, voidedAt: null },
    _sum: { amount: true },
  });
  const sum = (type: "CREDIT" | "PAYMENT") => sums.find((s) => s.type === type)?._sum.amount ?? 0;
  return sum("CREDIT") - sum("PAYMENT");
}

export function assertWithinLimit(
  customer: { name: string; creditLimit: number | null },
  balance: number,
  added: number,
) {
  if (customer.creditLimit === null || balance + added <= customer.creditLimit) return;
  const room = Math.max(0, customer.creditLimit - balance);
  throw new AppError(
    `${customer.name} can take ${formatRs(room)} more on credit (limit ${formatRs(customer.creditLimit)}).`,
    409,
  );
}

export async function addEntry(shopId: string, customerId: string, input: EntryInput) {
  const findExisting = () =>
    db.ledgerEntry.findUnique({ where: { shopId_requestId: { shopId, requestId: input.requestId } } });

  try {
    return await db.$transaction(async (tx) => {
      const customer = await lockCustomer(tx, shopId, customerId);
      const existing = await tx.ledgerEntry.findUnique({
        where: { shopId_requestId: { shopId, requestId: input.requestId } },
      });
      if (existing) return existing;

      const balance = await getBalance(tx, customerId);
      if (input.type === "CREDIT") assertWithinLimit(customer, balance, input.amount);
      if (input.type === "PAYMENT" && input.amount > balance) {
        throw new AppError(
          balance > 0
            ? `${customer.name} owes ${formatRs(balance)}. Enter that amount or less.`
            : `${customer.name} has nothing left to pay.`,
          409,
        );
      }
      return tx.ledgerEntry.create({ data: { shopId, customerId, ...input } });
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      const existing = await findExisting();
      if (existing) return existing;
    }
    throw error;
  }
}

export async function voidEntry(shopId: string, entryId: string) {
  const entry = await db.ledgerEntry.findFirst({ where: { id: entryId, shopId } });
  if (!entry) throw notFound("That entry");
  if (entry.saleId) throw new AppError("This entry belongs to a sale. Cancel the sale instead.", 409);
  const { count } = await db.ledgerEntry.updateMany({
    where: { id: entryId, shopId, voidedAt: null },
    data: { voidedAt: new Date() },
  });
  if (!count) throw new AppError("This entry is already cancelled.", 409);
}
