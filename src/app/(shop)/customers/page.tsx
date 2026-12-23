import type { Metadata } from "next";
import Link from "next/link";
import { CustomerFields } from "@/components/customer-fields";
import { FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { formatRs } from "@/lib/money";
import { listCustomers } from "@/server/customers";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { shopId } = await requireSession();
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim() : "";
  const customers = await listCustomers(shopId, search);

  return (
    <>
      <PageHeader title="Customers">
        <FormDialog trigger="Add customer" triggerClass="btn btn-main" title="Add customer" submit="Add customer" url="/api/customers">
          <CustomerFields />
        </FormDialog>
      </PageHeader>

      <form className="mb-4 flex max-w-md gap-2">
        <input type="search" name="q" defaultValue={search} aria-label="Search by name or mobile number" placeholder="Name or mobile number" className="input" />
        <button className="btn btn-line">Search</button>
      </form>

      <div className="sheet overflow-x-auto">
        {customers.length === 0 ? (
          <p className="p-6 text-muted">{search ? `No customer matches "${search}".` : "Add your first customer to start their khata."}</p>
        ) : (
          <table className="ledger">
            <thead><tr><th>Name</th><th className="hidden sm:table-cell">Mobile</th><th>Oldest unpaid</th><th className="num margin-rule">Balance</th></tr></thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-desk/60">
                  <td><Link href={`/customers/${c.id}`} className="font-medium underline-offset-4 hover:underline">{c.name}</Link>{c.address && <span className="block text-sm text-muted">{c.address}</span>}</td>
                  <td className="hidden sm:table-cell">{c.phone ?? "Not added"}</td>
                  <td>{c.balance > 0 ? (c.days === 0 ? "Today" : `${c.days} ${c.days === 1 ? "day" : "days"}`) : ""}</td>
                  <td className={`num margin-rule font-medium ${c.balance > 0 ? "text-cloth" : "text-paid"}`}>
                    {c.balance === 0 ? "Settled" : c.balance < 0 ? `${formatRs(-c.balance)} advance` : formatRs(c.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
