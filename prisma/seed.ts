import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { lineTotal } from "../src/lib/money";

// Demo data for local use. Running it again resets only the demo shop.
if (process.env.NODE_ENV === "production") throw new Error("The demo account must not be created in production.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const EMAIL = "demo@khata.local";
const daysAgo = (days: number, hour = 5) => {
  const at = new Date(Date.now() - days * 86_400_000);
  if (days > 0) at.setUTCHours(hour, (days * 7) % 60, 0, 0);
  return at;
};

async function main() {
  const old = await db.user.findUnique({ where: { email: EMAIL } });
  if (old) {
    const where = { shopId: old.shopId };
    await db.ledgerEntry.deleteMany({ where });
    await db.sale.deleteMany({ where });
    await db.shop.delete({ where: { id: old.shopId } });
  }

  const shop = await db.shop.create({
    data: {
      name: "Himal Kirana Pasal",
      users: { create: { name: "Demo Owner", email: EMAIL, passwordHash: await bcrypt.hash("demo-khata", 12) } },
    },
  });
  const shopId = shop.id;

  const product = (name: string, unit: string, price: number, stock: number, low: number) =>
    db.product.create({ data: { shopId, name, unit, price: price * 100, stockMilli: stock * 1000, lowMilli: low * 1000 } });
  const rice = await product("Jeera Masino rice", "kg", 95, 180, 40);
  const oil = await product("Mustard oil", "litre", 290, 6, 10);
  const dal = await product("Musuro dal", "kg", 175, 42, 15);
  const sugar = await product("Sugar", "kg", 105, 9, 12);
  const noodles = await product("Instant noodles", "packet", 25, 240, 60);
  const tea = await product("CTC tea", "packet", 160, 34, 10);

  const customer = (name: string, phone: string, address: string, limit: number | null) =>
    db.customer.create({ data: { shopId, name, phone, address, creditLimit: limit && limit * 100 } });
  // Numbers starting 900 are placeholders, so a test reminder reaches nobody.
  const sita = await customer("Sita Gurung", "9000000001", "Gairidhara", 15000);
  const ram = await customer("Ram Bahadur Karki", "9000000002", "Naxal", 10000);
  const maya = await customer("Maya Tamang", "9000000003", "Hattisar", 8000);
  const bikash = await customer("Bikash Shrestha", "9000000004", "Baluwatar", 20000);
  const anita = await customer("Anita Rai", "9000000005", "Naxal", null);
  await customer("Hari Prasad Adhikari", "9000000006", "Lazimpat", 5000);

  type Line = [typeof rice, number];
  async function sale(days: number, customerId: string | null, lines: Line[], paidShare: number, hour?: number) {
    const createdAt = daysAgo(days, hour);
    const items = lines.map(([p, qty]) => ({
      productId: p.id, name: p.name, unit: p.unit, price: p.price, qtyMilli: qty * 1000, lineTotal: lineTotal(p.price, qty * 1000),
    }));
    const total = items.reduce((sum, i) => sum + i.lineTotal, 0);
    // Part payments are made in round hundreds of rupees.
    const paid = paidShare === 1 ? total : Math.floor((total * paidShare) / 10000) * 10000;
    const requestId = randomUUID();
    await db.sale.create({
      data: {
        shopId, customerId, total, paid, requestId, createdAt,
        items: { create: items },
        ...(total > paid && customerId && {
          entries: { create: { shopId, customerId, type: "CREDIT", amount: total - paid, note: items.map((i) => i.name).join(", "), requestId: randomUUID(), createdAt } },
        }),
      },
    });
  }
  const payment = (days: number, customerId: string, rs: number, note: string) =>
    db.ledgerEntry.create({ data: { shopId, customerId, type: "PAYMENT", amount: rs * 100, note, requestId: randomUUID(), createdAt: daysAgo(days, 9) } });

  await sale(48, ram.id, [[rice, 30], [oil, 5]], 0);
  await sale(33, ram.id, [[dal, 6], [tea, 4]], 0);
  await payment(30, ram.id, 1500, "Cash");
  await sale(24, maya.id, [[rice, 20], [sugar, 5]], 0);
  await payment(12, maya.id, 1000, "eSewa");
  await sale(16, sita.id, [[rice, 25], [dal, 5], [oil, 2]], 0);
  await payment(9, sita.id, 2000, "Cash");
  await sale(5, sita.id, [[noodles, 30], [tea, 2]], 0);
  await sale(4, bikash.id, [[rice, 50], [oil, 5], [sugar, 10]], 0.4);
  await sale(3, anita.id, [[dal, 3], [sugar, 2]], 0);
  await payment(1, anita.id, 735, "Khalti");
  for (let day = 13; day >= 0; day--) {
    await sale(day, null, [[noodles, 6 + ((day * 5) % 9)], [rice, 5 + ((day * 3) % 11)]], 1, 4);
    if (day % 2 === 0) await sale(day, null, [[tea, 2], [oil, 1 + (day % 3)]], 1, 10);
  }
  console.log(`Demo shop ready. Sign in with ${EMAIL} / demo-khata`);
}

main().finally(() => db.$disconnect());
