import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { lineTotal } from "@/lib/money";

// Used by `npm run db:seed` and by the live demo. It has no "server-only" import,
// because the seed script runs outside Next.js.

const daysAgo = (days: number, hour = 5) => {
  const at = new Date(Date.now() - days * 86_400_000);
  if (days > 0) at.setUTCHours(hour, (days * 7) % 60, 0, 0);
  return at;
};

/** Fills an empty shop with products, customers and seven weeks of trade, in six queries. */
export async function fillDemoShop(tx: Prisma.TransactionClient, shopId: string) {
  const products: Prisma.ProductCreateManyInput[] = [];
  const customers: Prisma.CustomerCreateManyInput[] = [];
  const sales: Prisma.SaleCreateManyInput[] = [];
  const items: Prisma.SaleItemCreateManyInput[] = [];
  const entries: Prisma.LedgerEntryCreateManyInput[] = [];

  const product = (name: string, unit: string, rs: number, stock: number, low: number) => {
    const row = { id: randomUUID(), shopId, name, unit, price: rs * 100, stockMilli: stock * 1000, lowMilli: low * 1000 };
    products.push(row);
    return row;
  };
  const customer = (name: string, phone: string, address: string, limitRs: number | null) => {
    const row = { id: randomUUID(), shopId, name, phone, address, creditLimit: limitRs && limitRs * 100 };
    customers.push(row);
    return row.id;
  };

  const rice = product("Jeera Masino rice", "kg", 95, 180, 40);
  const oil = product("Mustard oil", "litre", 290, 6, 10);
  const dal = product("Musuro dal", "kg", 175, 42, 15);
  const sugar = product("Sugar", "kg", 105, 9, 12);
  const noodles = product("Instant noodles", "packet", 25, 240, 60);
  const tea = product("CTC tea", "packet", 160, 34, 10);

  // Numbers starting 900 are placeholders, so a test reminder reaches nobody.
  const sita = customer("Sita Gurung", "9000000001", "Gairidhara", 15000);
  const ram = customer("Ram Bahadur Karki", "9000000002", "Naxal", 10000);
  const maya = customer("Maya Tamang", "9000000003", "Hattisar", 8000);
  const bikash = customer("Bikash Shrestha", "9000000004", "Baluwatar", 20000);
  const anita = customer("Anita Rai", "9000000005", "Naxal", null);
  customer("Hari Prasad Adhikari", "9000000006", "Lazimpat", 5000);

  type Line = [typeof rice, number];
  function sale(days: number, customerId: string | null, lines: Line[], paidShare: number, hour?: number) {
    const id = randomUUID();
    const createdAt = daysAgo(days, hour);
    const rows = lines.map(([p, qty]) => ({
      saleId: id, productId: p.id, name: p.name, unit: p.unit, price: p.price, qtyMilli: qty * 1000, lineTotal: lineTotal(p.price, qty * 1000),
    }));
    const total = rows.reduce((sum, i) => sum + i.lineTotal, 0);
    // Part payments are made in round hundreds of rupees.
    const paid = paidShare === 1 ? total : Math.floor((total * paidShare) / 10000) * 10000;
    sales.push({ id, shopId, customerId, total, paid, requestId: randomUUID(), createdAt });
    items.push(...rows);
    if (total > paid && customerId) {
      const note = rows.map((i) => i.name).join(", ");
      entries.push({ shopId, customerId, saleId: id, type: "CREDIT", amount: total - paid, note, requestId: randomUUID(), createdAt });
    }
  }
  const payment = (days: number, customerId: string, rs: number, note: string) =>
    entries.push({ shopId, customerId, type: "PAYMENT", amount: rs * 100, note, requestId: randomUUID(), createdAt: daysAgo(days, 9) });

  sale(48, ram, [[rice, 30], [oil, 5]], 0);
  sale(33, ram, [[dal, 6], [tea, 4]], 0);
  payment(30, ram, 1500, "Cash");
  sale(24, maya, [[rice, 20], [sugar, 5]], 0);
  payment(12, maya, 1000, "eSewa");
  sale(16, sita, [[rice, 25], [dal, 5], [oil, 2]], 0);
  payment(9, sita, 2000, "Cash");
  sale(5, sita, [[noodles, 30], [tea, 2]], 0);
  sale(4, bikash, [[rice, 50], [oil, 5], [sugar, 10]], 0.4);
  sale(3, anita, [[dal, 3], [sugar, 2]], 0);
  payment(1, anita, 735, "Khalti");
  for (let day = 13; day >= 0; day--) {
    sale(day, null, [[noodles, 6 + ((day * 5) % 9)], [rice, 5 + ((day * 3) % 11)]], 1, 4);
    if (day % 2 === 0) sale(day, null, [[tea, 2], [oil, 1 + (day % 3)]], 1, 10);
  }

  await tx.product.createMany({ data: products });
  await tx.customer.createMany({ data: customers });
  await tx.sale.createMany({ data: sales });
  await tx.saleItem.createMany({ data: items });
  await tx.ledgerEntry.createMany({ data: entries });
}

/** Deletes whole shops. Entries and sales go first, because they point at customers and products. */
export async function deleteShops(tx: Prisma.TransactionClient, where: Prisma.ShopWhereInput) {
  await tx.ledgerEntry.deleteMany({ where: { shop: where } });
  await tx.sale.deleteMany({ where: { shop: where } });
  await tx.shop.deleteMany({ where });
}
