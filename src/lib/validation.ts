import { z } from "zod";
import { MAX_MILLI, MAX_PAISA, parseQty, parseRupees } from "./money.ts";

const text = (label: string, max: number) =>
  z.string({ error: `Enter ${label}.` }).trim().min(1, `Enter ${label}.`).max(max, `Keep it under ${max} characters.`);

const optionalText = (max: number) =>
  z.string().trim().max(max, `Keep it under ${max} characters.`).optional().transform((v) => v || null);

function scaled(parse: (s: string) => number | null, max: number, min: number, hint: string) {
  return z.string({ error: hint }).transform((value, ctx) => {
    const parsed = parse(value);
    if (parsed === null || parsed < min || parsed > max) {
      ctx.addIssue({ code: "custom", message: hint });
      return z.NEVER;
    }
    return parsed;
  });
}

const amount = scaled(parseRupees, MAX_PAISA, 1, "Enter an amount above 0, such as 250 or 99.50.");
const amountOrZero = scaled(parseRupees, MAX_PAISA, 0, "Enter an amount, such as 250 or 99.50.");
const qty = scaled(parseQty, MAX_MILLI, 1, "Enter a quantity above 0, such as 2 or 0.5.");
const qtyOrZero = scaled(parseQty, MAX_MILLI, 0, "Enter a quantity, such as 2 or 0.5.");

const phone = z
  .string()
  .optional()
  .transform((value, ctx) => {
    const digits = (value ?? "").replace(/[\s-]/g, "").replace(/^(\+?977)(?=\d{10}$)/, "");
    if (!digits) return null;
    if (!/^9\d{9}$/.test(digits)) {
      ctx.addIssue({ code: "custom", message: "Enter a 10-digit mobile number starting with 9." });
      return z.NEVER;
    }
    return digits;
  });

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));

export const registerSchema = z.object({
  shopName: text("your shop name", 80),
  name: text("your name", 80),
  email,
  // bcrypt only reads the first 72 bytes, so longer passwords are refused.
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .refine((p) => new TextEncoder().encode(p).length <= 72, "Use a shorter password."),
});

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });

export const customerSchema = z.object({
  name: text("the customer's name", 80),
  phone,
  address: optionalText(120),
  creditLimit: z
    .string()
    .optional()
    .transform((v) => v?.trim() || undefined)
    .pipe(amountOrZero.optional())
    .transform((v) => v ?? null),
});

export const productSchema = z.object({
  name: text("the product name", 80),
  unit: text("a unit, such as kg or packet", 20),
  price: amount,
  lowMilli: qtyOrZero,
});
export const newProductSchema = productSchema.extend({ stockMilli: qtyOrZero });
export const restockSchema = z.object({ qtyMilli: qty });

const requestId = z.uuid();

export const entrySchema = z.object({
  type: z.enum(["CREDIT", "PAYMENT"]),
  amount,
  note: optionalText(200),
  requestId,
});

export const saleSchema = z.object({
  customerId: z.string().optional().transform((v) => v || null),
  paid: amountOrZero,
  requestId,
  items: z
    .array(z.object({ productId: z.string().min(1), qtyMilli: qty }))
    .min(1, "Add at least one product.")
    .max(100)
    .refine((items) => new Set(items.map((i) => i.productId)).size === items.length, "Each product can appear once."),
});

export type CustomerInput = z.output<typeof customerSchema>;
export type ProductInput = z.output<typeof productSchema>;
export type NewProductInput = z.output<typeof newProductSchema>;
export type EntryInput = z.output<typeof entrySchema>;
export type SaleInput = z.output<typeof saleSchema>;
