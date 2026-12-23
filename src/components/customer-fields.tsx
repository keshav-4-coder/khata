import { toDecimal } from "@/lib/money";
import { Field } from "./field";

type Customer = { name: string; phone: string | null; address: string | null; creditLimit: number | null };

export function CustomerFields({ customer }: { customer?: Customer }) {
  return (
    <>
      <Field label="Name" name="name" required maxLength={80} defaultValue={customer?.name} />
      <Field label="Mobile number" name="phone" type="tel" inputMode="numeric" defaultValue={customer?.phone ?? ""} hint="Needed to send reminders. Example: 9841234567" />
      <Field label="Address (optional)" name="address" maxLength={120} defaultValue={customer?.address ?? ""} />
      <Field label="Credit limit in rupees (optional)" name="creditLimit" inputMode="decimal" defaultValue={customer?.creditLimit != null ? toDecimal(customer.creditLimit) : ""} hint="Leave empty for no limit." />
    </>
  );
}
