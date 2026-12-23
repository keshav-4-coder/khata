import "server-only";
import { ageDebt } from "@/lib/aging";
import { AppError, notFound } from "@/lib/errors";
import type { CustomerInput } from "@/lib/validation";
import { db, isUniqueViolation } from "./db";

const duplicatePhone = (error: unknown): never => {
  if (isUniqueViolation(error)) throw new AppError("Another customer already uses this mobile number.", 409);
  throw error;
};

/** Customers with balance and age of debt, largest balance first. */
export async function listCustomers(shopId: string, search = "") {
  const customers = await db.customer.findMany({
    where: {
      shopId,
      ...(search && {
        OR: [{ name: { contains: search, mode: "insensitive" } }, { phone: { contains: search } }],
      }),
    },
    include: {
      entries: { where: { voidedAt: null }, select: { type: true, amount: true, createdAt: true } },
    },
  });
  return customers
    .map(({ entries, ...customer }) => ({ ...customer, ...ageDebt(entries) }))
    .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));
}

export async function getCustomer(shopId: string, id: string) {
  const customer = await db.customer.findFirst({
    where: { id, shopId },
    include: { entries: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
  });
  if (!customer) throw notFound("That customer");

  let running = 0;
  const entries = customer.entries.map((entry) => {
    if (!entry.voidedAt) running += entry.type === "CREDIT" ? entry.amount : -entry.amount;
    return { ...entry, running };
  });
  return { ...customer, entries, ...ageDebt(entries.filter((e) => !e.voidedAt)) };
}

export const createCustomer = (shopId: string, input: CustomerInput) =>
  db.customer.create({ data: { shopId, ...input } }).catch(duplicatePhone);

export async function updateCustomer(shopId: string, id: string, input: CustomerInput) {
  const { count } = await db.customer.updateMany({ where: { id, shopId }, data: input }).catch(duplicatePhone);
  if (!count) throw notFound("That customer");
}
