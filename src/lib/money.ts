// Everything is an integer: money in paisa, quantities in thousandths of a unit.

export const MAX_PAISA = 2_000_000_000; // Rs 2 crore, inside a 32-bit column
export const MAX_MILLI = 1_000_000_000; // 10 lakh units

/** Turns typed text into an integer scaled by 10^places, without floating point. */
function parseScaled(input: string, places: number): number | null {
  const text = input.trim().replace(/,/g, "");
  const match = /^(\d{1,10})(?:\.(\d+))?$/.exec(text);
  if (!match) return null;
  const fraction = match[2] ?? "";
  if (fraction.length > places) return null;
  return Number(match[1]! + fraction.padEnd(places, "0"));
}

export const parseRupees = (input: string) => parseScaled(input, 2);
export const parseQty = (input: string) => parseScaled(input, 3);

/** Price x quantity, rounded half up to the nearest paisa. */
export function lineTotal(price: number, qtyMilli: number): number {
  return Number((BigInt(price) * BigInt(qtyMilli) + 500n) / 1000n);
}

// en-IN gives the lakh/crore grouping used in Nepal: 1,25,000
const rupees = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatRs(paisa: number): string {
  const value = Math.abs(paisa) / 100;
  const text = Number.isInteger(value) ? rupees.format(value) : value.toLocaleString("en-IN", { minimumFractionDigits: 2 });
  return `${paisa < 0 ? "-" : ""}Rs ${text}`;
}

export const formatQty = (milli: number) => rupees3.format(milli / 1000);
const rupees3 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });

/** Plain decimal text, for form fields and CSV files. */
export const toDecimal = (value: number, places = 2) =>
  (value / 10 ** places).toFixed(places).replace(/\.?0+$/, "") || "0";
