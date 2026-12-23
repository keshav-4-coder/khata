import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerFields } from "@/components/customer-fields";
import { Field } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { ReminderButton } from "@/components/reminder-button";
import { AppError } from "@/lib/errors";
import { formatRs, toDecimal } from "@/lib/money";
import { formatDate } from "@/lib/time";
import { getCustomer } from "@/server/customers";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Customer khata" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { shopId, shopName } = await requireSession();
  const { id } = await params;
  const customer = await getCustomer(shopId, id).catch((error) => {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  });
  const { balance, days, entries } = customer;

  return (
    <>
      <Link href="/customers" className="btn-text mb-1">All customers</Link>
      <PageHeader title={customer.name} note={[customer.phone, customer.address].filter(Boolean).join(", ")}>
        <FormDialog trigger="Edit details" title="Edit details" submit="Save details" url={`/api/customers/${id}`} method="PATCH">
          <CustomerFields customer={customer} />
        </FormDialog>
      </PageHeader>

      <section className="sheet">
        <div className="flex flex-wrap items-end justify-between gap-4 p-4 sm:p-6">
          <div>
            <p className="text-muted">{balance > 0 ? "Owes you" : balance < 0 ? "Paid in advance" : "Balance"}</p>
            <p className={`text-4xl font-bold tabular-nums ${balance > 0 ? "text-cloth" : "text-paid"}`}>{balance === 0 ? "Settled" : formatRs(Math.abs(balance))}</p>
            <p className="text-sm text-muted">
              {balance > 0 && (days === 0 ? "Oldest credit is from today. " : `Oldest credit is ${days} ${days === 1 ? "day" : "days"} old. `)}
              {customer.creditLimit === null ? "No credit limit." : `Credit limit ${formatRs(customer.creditLimit)}.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {balance > 0 && (
              <FormDialog trigger="Record payment" triggerClass="btn btn-main" title={`Payment from ${customer.name}`} submit="Record payment" url={`/api/customers/${id}/entries`} extra={{ type: "PAYMENT" }}>
                <Field label="Amount in rupees" name="amount" inputMode="decimal" required defaultValue={toDecimal(balance)} hint={`Full balance is ${formatRs(balance)}.`} />
                <Field label="Note (optional)" name="note" maxLength={200} placeholder="Cash, eSewa, Khalti" />
              </FormDialog>
            )}
            <Link href={`/sales/new?customer=${id}`} className="btn btn-line">New sale</Link>
            <FormDialog trigger="Add old credit" title="Add credit without a sale" submit="Add credit" url={`/api/customers/${id}/entries`} extra={{ type: "CREDIT" }}>
              <p className="text-muted">Use this to carry over a balance from your paper khata. Stock does not change.</p>
              <Field label="Amount in rupees" name="amount" inputMode="decimal" required />
              <Field label="Note (optional)" name="note" maxLength={200} />
            </FormDialog>
            {balance > 0 && <ReminderButton shop={shopName} name={customer.name} phone={customer.phone} balance={balance} />}
          </div>
        </div>

        {entries.length === 0 ? (
          <p className="border-t border-rule p-6 text-muted">Nothing written here yet. A sale on credit will appear on this page.</p>
        ) : (
          <div className="relative overflow-x-auto border-t border-rule">
            <table className="ledger">
              <thead>
                <tr><th>Date</th><th>Details</th><th className="num margin-rule">Credit</th><th className="num">Paid</th><th className="num">Balance</th><th><span className="sr-only">Action</span></th></tr>
              </thead>
              <tbody>
                {entries.map((e) => {
                  const cancelled = e.voidedAt !== null;
                  const strike = cancelled ? "text-muted line-through" : "";
                  return (
                    <tr key={e.id}>
                      <td className="whitespace-nowrap">{formatDate(e.createdAt)}</td>
                      <td className="min-w-40"><span className={strike}>{e.note ?? (e.type === "CREDIT" ? "Credit" : "Payment")}</span>{cancelled && <span className="block text-sm text-muted">Cancelled {formatDate(e.voidedAt!)}</span>}</td>
                      <td className={`num margin-rule ${strike || "text-cloth"}`}>{e.type === "CREDIT" && formatRs(e.amount)}</td>
                      <td className={`num ${strike || "text-paid"}`}>{e.type === "PAYMENT" && formatRs(e.amount)}</td>
                      <td className="num font-medium">{!cancelled && formatRs(e.running)}</td>
                      <td className="num">
                        {!cancelled && !e.saleId && (
                          <FormDialog trigger="Cancel" triggerClass="btn-text" title="Cancel this entry?" submit="Cancel entry" danger url={`/api/entries/${e.id}/void`}>
                            <p>{formatRs(e.amount)} on {formatDate(e.createdAt)} will stop counting. It stays in the khata, crossed out.</p>
                          </FormDialog>
                        )}
                        {!cancelled && e.saleId && <Link href="/sales" className="btn-text">Sale</Link>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
