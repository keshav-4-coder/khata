import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { AppError, notFound } from "@/lib/errors";
import { db } from "./db";
import { deleteShops, fillDemoShop } from "./demo-data";

const KEEP_MS = 24 * 60 * 60_000;
const MAX_PER_HOUR = 60;

export const demoEnabled = () => process.env.DEMO_MODE === "1";

/**
 * Gives each visitor their own shop, so nobody sees or spoils another visitor's demo.
 * Demo shops older than a day are deleted when the next one is made.
 */
export async function createDemoUser() {
  if (!demoEnabled()) throw notFound("The demo");
  const now = Date.now();
  const recent = await db.shop.count({ where: { demo: true, createdAt: { gte: new Date(now - 60 * 60_000) } } });
  if (recent >= MAX_PER_HOUR) throw new AppError("The demo is busy. Try again in an hour, or open your own khata.", 429);

  return db.$transaction(
    async (tx) => {
      await deleteShops(tx, { demo: true, createdAt: { lt: new Date(now - KEEP_MS) } });
      const user = await tx.user.create({
        data: {
          name: "Demo Owner",
          email: `demo-${randomUUID()}@khata.invalid`,
          // Not a bcrypt hash, so no password can ever match it.
          passwordHash: `demo:${randomBytes(16).toString("hex")}`,
          shop: { create: { name: "Himal Kirana Pasal", demo: true } },
        },
      });
      await fillDemoShop(tx, user.shopId);
      return user;
    },
    { timeout: 20_000 },
  );
}
