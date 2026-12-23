import "server-only";
import { AppError, notFound } from "@/lib/errors";
import { formatQty, formatRs, lineTotal, MAX_PAISA } from "@/lib/money";
import type { SaleInput } from "@/lib/validation";
import { db, isUniqueViolation } from "./db";
import { assertWithinLimit, getBalance, lockCustomer } from "./ledger";

/**
 * Records a sale. Stock, sale and ledger change together or not at all.
 * Prices come from the database: the browser only says what and how much.
 */
export async function createSale(shopId: string, input: SaleInput) {
  const findExisting = () =>
    db.sale.findUnique({ where: { shopId_requestId: { shopId, requestId: input.requestId } } });

  const existing = await findExisting();
  if (existing) return existing;

  try {
    return await db.$transaction(async (tx) => {
      const customer = input.customerId ? await lockCustomer(tx, shopId, input.customerId) : null;

      const products = await tx.product.findMany({
        where: { shopId, active: true, id: { in: input.items.map((i) => i.productId) } },
      });
      const byId = new Map(products.map((p) => [p.id, p]));

      const items = input.items.map(({ productId, qtyMilli }) => {
        const product = byId.get(productId);
        if (!product) throw notFound("One of the products");
        return {
          productId,
          name: product.name,
          unit: product.unit,
          price: product.price,
          qtyMilli,
          lineTotal: lineTotal(product.price, qtyMilli),
        };
      });

      const total = items.reduce((sum, item) => sum + item.lineTotal, 0);
      if (total > MAX_PAISA) throw new AppError("This sale is too large to record.");
      if (input.paid > total) throw new AppError(`The total is ${formatRs(total)}. Enter that amount or less as paid.`);

      const due = total - input.paid;
      if (due > 0) {
        if (!customer) throw new AppError("Choose a customer to sell on credit.");
        assertWithinLimit(customer, await getBalance(tx, customer.id), due);
      }

      // Same order every time, so two sales can never wait on each other forever.
      for (const item of [...items].sort((a, b) => (a.productId < b.productId ? -1 : 1))) {
        const { count } = await tx.product.updateMany({
          where: { id: item.productId, stockMilli: { gte: item.qtyMilli } },
          data: { stockMilli: { decrement: item.qtyMilli } },
        });
        if (!count) {
          const left = byId.get(item.productId)!.stockMilli;
          throw new AppError(`Only ${formatQty(left)} ${item.unit} of ${item.name} left in stock.`, 409);
        }
      }

      return tx.sale.create({
        data: {
          shopId,
          customerId: customer?.id,
          total,
          paid: input.paid,
          requestId: input.requestId,
          items: { create: items },
          ...(due > 0 && {
            entries: {
              create: {
                shopId,
                customerId: customer!.id,
                type: "CREDIT" as const,
                amount: due,
                note: items.map((i) => i.name).join(", ").slice(0, 200),
                requestId: input.requestId,
              },
            },
          }),
        },
      });
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      const saved = await findExisting();
      if (saved) return saved;
    }
    throw error;
  }
}

/** Cancels a sale: returns the stock and cancels the credit it created. */
export async function voidSale(shopId: string, saleId: string) {
  await db.$transaction(async (tx) => {
    const voidedAt = new Date();
    // The voidedAt condition lets only one of two simultaneous requests through.
    const { count } = await tx.sale.updateMany({ where: { id: saleId, shopId, voidedAt: null }, data: { voidedAt } });
    if (!count) throw new AppError("This sale is already cancelled or does not exist.", 409);

    const items = await tx.saleItem.findMany({ where: { saleId }, orderBy: { productId: "asc" } });
    for (const item of items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stockMilli: { increment: item.qtyMilli } },
      });
    }
    await tx.ledgerEntry.updateMany({ where: { saleId, voidedAt: null }, data: { voidedAt } });
  });
}

export const PAGE_SIZE = 20;

export async function listSales(shopId: string, page: number) {
  const [sales, count] = await Promise.all([
    db.sale.findMany({
      where: { shopId },
      include: { customer: { select: { id: true, name: true } }, items: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.sale.count({ where: { shopId } }),
  ]);
  return { sales, pages: Math.max(1, Math.ceil(count / PAGE_SIZE)) };
}
