import "./setup";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, beforeEach, test } from "node:test";

const { db } = await import("@/server/db");
const { createCustomer, getCustomer } = await import("@/server/customers");
const { createProduct } = await import("@/server/products");
const { createSale, voidSale } = await import("@/server/sales");
const { addEntry, voidEntry } = await import("@/server/ledger");
const { register, verifyLogin, createSession, findSession, deleteSession } = await import("@/server/auth");
const { getDashboard, getDailyReport } = await import("@/server/reports");
const { createDemoUser } = await import("@/server/demo");

let shopId: string;
let customerId: string;
let riceId: string;

beforeEach(async () => {
  await db.$executeRaw`TRUNCATE "Shop" CASCADE`;
  await db.failedLogin.deleteMany();
  shopId = (await db.shop.create({ data: { name: "Test Store" } })).id;
  customerId = (await createCustomer(shopId, { name: "Sita", phone: null, address: null, creditLimit: 100_000 })).id;
  riceId = (await createProduct(shopId, { name: "Rice", unit: "kg", price: 10_000, stockMilli: 10_000, lowMilli: 2_000 })).id;
});
after(() => db.$disconnect());

const sell = (qtyMilli: number, paid: number, extra = {}) =>
  createSale(shopId, { customerId, paid, requestId: randomUUID(), items: [{ productId: riceId, qtyMilli }], ...extra });
const pay = (amount: number) =>
  addEntry(shopId, customerId, { type: "PAYMENT", amount, note: null, requestId: randomUUID() });
const balance = async () => (await getCustomer(shopId, customerId)).balance;
const stock = async () => (await db.product.findUniqueOrThrow({ where: { id: riceId } })).stockMilli;

test("a part-paid sale reduces stock and puts the rest on the ledger", async () => {
  const sale = await sell(2_500, 5_000);
  assert.equal(sale.total, 25_000);
  assert.equal(await balance(), 20_000);
  assert.equal(await stock(), 7_500);
});

test("a failed sale changes nothing", async () => {
  const oil = await createProduct(shopId, { name: "Oil", unit: "litre", price: 100, stockMilli: 0, lowMilli: 0 });
  const items = [{ productId: riceId, qtyMilli: 1_000 }, { productId: oil.id, qtyMilli: 1_000 }];
  await assert.rejects(sell(0, 0, { items }), /Only 0 litre of Oil/);
  assert.equal(await stock(), 10_000);
  assert.equal(await balance(), 0);
  assert.equal(await db.sale.count(), 0);
});

test("two sales at once cannot sell the same stock", async () => {
  const results = await Promise.allSettled([sell(6_000, 60_000), sell(6_000, 60_000)]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(await stock(), 4_000);
});

test("two sales at once cannot pass the credit limit together", async () => {
  await db.product.update({ where: { id: riceId }, data: { stockMilli: 100_000 } });
  const results = await Promise.allSettled([sell(6_000, 0), sell(6_000, 0)]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(await balance(), 60_000);
});

test("repeating a request does not record it twice", async () => {
  const requestId = randomUUID();
  const [a, b] = await Promise.all([sell(1_000, 0, { requestId }), sell(1_000, 0, { requestId })]);
  assert.equal(a.id, b.id);
  assert.equal(await balance(), 10_000);
  assert.equal(await stock(), 9_000);
});

test("credit needs a customer; cash does not", async () => {
  await assert.rejects(sell(1_000, 0, { customerId: null }), /Choose a customer/);
  await sell(1_000, 10_000, { customerId: null });
});

test("cancelling a sale returns stock and credit, once", async () => {
  const sale = await sell(2_000, 0);
  const results = await Promise.allSettled([voidSale(shopId, sale.id), voidSale(shopId, sale.id)]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(await stock(), 10_000);
  assert.equal(await balance(), 0);
});

test("payments cannot exceed the balance, even when sent together", async () => {
  await sell(2_000, 0);
  const results = await Promise.allSettled([pay(15_000), pay(15_000)]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(await balance(), 5_000);
});

test("cancelled entries stay visible but do not count", async () => {
  await sell(2_000, 0);
  const payment = await pay(5_000);
  await voidEntry(shopId, payment.id);
  const customer = await getCustomer(shopId, customerId);
  assert.equal(customer.balance, 20_000);
  assert.equal(customer.entries.length, 2);
  const credit = customer.entries.find((e) => e.saleId)!;
  await assert.rejects(voidEntry(shopId, credit.id), /Cancel the sale/);
});

test("one shop cannot reach another shop's records", async () => {
  const other = await db.shop.create({ data: { name: "Other Store" } });
  const sale = await sell(1_000, 0);
  await assert.rejects(getCustomer(other.id, customerId), /not found/);
  await assert.rejects(voidSale(other.id, sale.id));
  await assert.rejects(
    createSale(other.id, { customerId: null, paid: 0, requestId: randomUUID(), items: [{ productId: riceId, qtyMilli: 1 }] }),
    /not found/,
  );
  await assert.rejects(
    addEntry(other.id, customerId, { type: "PAYMENT", amount: 1, note: null, requestId: randomUUID() }),
    /not found/,
  );
});

test("dashboard and daily report agree with the ledger", async () => {
  await sell(3_000, 10_000);
  await pay(5_000);
  const cancelled = await sell(1_000, 10_000);
  await voidSale(shopId, cancelled.id);
  const dashboard = await getDashboard(shopId);
  assert.equal(dashboard.toReceive, 15_000);
  assert.equal(dashboard.soldToday, 30_000);
  assert.equal(dashboard.cashToday, 15_000);
  const report = await getDailyReport(shopId, 7);
  assert.equal(report.length, 7);
  assert.deepEqual(
    { ...report.at(-1), day: "" },
    { day: "", sold: 30_000, credit: 20_000, collected: 15_000 },
  );
});

test("login checks the password, locks after repeated failures and can be revoked", async () => {
  const email = "owner@example.com";
  const user = await register({ shopName: "S", name: "Owner", email, password: "correct horse" });
  assert.equal((await verifyLogin({ email, password: "correct horse" })).id, user.id);

  const { token } = await createSession(user.id);
  assert.equal((await findSession(token))?.userId, user.id);
  await deleteSession(token);
  assert.equal(await findSession(token), null);

  for (let i = 0; i < 5; i++) await assert.rejects(verifyLogin({ email, password: "wrong" }), /incorrect/);
  await assert.rejects(verifyLogin({ email, password: "correct horse" }), /Too many/);
});

test("each demo visitor gets a separate shop, and old demo shops are deleted", async () => {
  delete process.env.DEMO_MODE;
  await assert.rejects(createDemoUser(), /not found/);
  process.env.DEMO_MODE = "1";
  const [first, second] = [await createDemoUser(), await createDemoUser()];
  assert.notEqual(first.shopId, second.shopId);
  const dashboard = await getDashboard(first.shopId);
  assert.equal(dashboard.debtorCount, 4); // Anita has paid in full; Hari never bought on credit
  assert.ok(dashboard.soldToday > 0);
  await assert.rejects(verifyLogin({ email: first.email, password: "" }), /incorrect/);

  await db.shop.update({ where: { id: first.shopId }, data: { createdAt: new Date(Date.now() - 25 * 3_600_000) } });
  await createDemoUser();
  assert.equal(await db.shop.count({ where: { id: first.shopId } }), 0);
  assert.equal(await db.shop.count({ where: { id: { in: [second.shopId, shopId] } } }), 2);
});
