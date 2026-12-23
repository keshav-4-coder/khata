import "server-only";
import { AppError, notFound } from "@/lib/errors";
import { MAX_MILLI } from "@/lib/money";
import type { NewProductInput, ProductInput } from "@/lib/validation";
import { db, isUniqueViolation } from "./db";

const duplicateName = (error: unknown): never => {
  if (isUniqueViolation(error)) throw new AppError("You already have a product with this name.", 409);
  throw error;
};

export const listProducts = (shopId: string) =>
  db.product.findMany({ where: { shopId, active: true }, orderBy: { name: "asc" } });

export const createProduct = (shopId: string, input: NewProductInput) =>
  db.product.create({ data: { shopId, ...input } }).catch(duplicateName);

export async function updateProduct(shopId: string, id: string, input: ProductInput) {
  const { count } = await db.product.updateMany({ where: { id, shopId, active: true }, data: input }).catch(duplicateName);
  if (!count) throw notFound("That product");
}

export async function restock(shopId: string, id: string, qtyMilli: number) {
  // The database does the addition, so a sale at the same moment is not lost.
  const { count } = await db.product.updateMany({
    where: { id, shopId, active: true, stockMilli: { lte: MAX_MILLI - qtyMilli } },
    data: { stockMilli: { increment: qtyMilli } },
  });
  if (!count) throw new AppError("Stock could not be added. Check the quantity.", 409);
}
