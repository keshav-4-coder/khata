import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { deleteShops, fillDemoShop } from "../src/server/demo-data";

// Demo data for local use. Running it again resets only the demo shop.
// It has a published password, so a live site uses DEMO_MODE instead (see README).
if (process.env.NODE_ENV === "production") throw new Error("The demo account must not be created in production.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const EMAIL = "demo@khata.local";

async function main() {
  const passwordHash = await bcrypt.hash("demo-khata", 12);
  await db.$transaction(async (tx) => {
    await deleteShops(tx, { users: { some: { email: EMAIL } } });
    const shop = await tx.shop.create({
      data: { name: "Himal Kirana Pasal", users: { create: { name: "Demo Owner", email: EMAIL, passwordHash } } },
    });
    await fillDemoShop(tx, shop.id);
  });
  console.log(`Demo shop ready. Sign in with ${EMAIL} / demo-khata`);
}

main().finally(() => db.$disconnect());
