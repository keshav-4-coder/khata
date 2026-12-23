import assert from "node:assert/strict";
import { test } from "node:test";
import { ageDebt } from "@/lib/aging";
import { toCsv } from "@/lib/csv";
import { formatRs, lineTotal, parseQty, parseRupees, toDecimal } from "@/lib/money";
import { isoDay, startOfDay } from "@/lib/time";
import { customerSchema } from "@/lib/validation";

test("money text becomes exact paisa", () => {
  assert.equal(parseRupees("1,250.5"), 125050);
  assert.equal(parseRupees("0.29"), 29); // 0.29 * 100 is 28.999... in floating point
  for (const bad of ["", "-5", "1.234", "abc", "1e5"]) assert.equal(parseRupees(bad), null);
  assert.equal(parseQty("0.25"), 250);
});

test("line totals round half up to the paisa", () => {
  assert.equal(lineTotal(9500, 1500), 14250);
  assert.equal(lineTotal(333, 500), 167);
});

test("rupees use lakh grouping", () => {
  assert.equal(formatRs(12500000), "Rs 1,25,000");
  assert.equal(formatRs(9950), "Rs 99.50");
  assert.equal(formatRs(-500), "-Rs 5");
  assert.equal(toDecimal(10000), "100");
});

test("a day starts at midnight in Nepal, not UTC", () => {
  const lateEvening = new Date("2026-12-22T18:20:00Z"); // 00:05 on the 23rd in Kathmandu
  assert.equal(isoDay(lateEvening), "2026-12-23");
  assert.equal(startOfDay(lateEvening).toISOString(), "2026-12-22T18:15:00.000Z");
});

test("payments settle the oldest credit first", () => {
  const day = (n: number) => new Date(Date.UTC(2026, 10, n, 6));
  const entries = [
    { type: "CREDIT" as const, amount: 1000, createdAt: day(1) },
    { type: "CREDIT" as const, amount: 500, createdAt: day(20) },
    { type: "PAYMENT" as const, amount: 1000, createdAt: day(21) },
  ];
  assert.deepEqual(ageDebt(entries, day(30)), { balance: 500, oldestUnpaid: day(20), days: 10 });
  const settled = [...entries, { type: "PAYMENT" as const, amount: 500, createdAt: day(22) }];
  assert.deepEqual(ageDebt(settled, day(30)), { balance: 0, oldestUnpaid: null, days: 0 });
});

test("CSV escapes quotes and disarms formulas", () => {
  assert.equal(toCsv([["=1+1", 'a "b", c', -5]]), '\uFEFF\'=1+1,"a ""b"", c",-5\r\n');
});

test("mobile numbers are stored in one form", () => {
  const phone = (value: string) => customerSchema.safeParse({ name: "Sita", phone: value });
  assert.equal(phone("+977 984-1234567").data?.phone, "9841234567");
  assert.equal(phone("").data?.phone, null);
  assert.equal(phone("12345").success, false);
});
