import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { SaleForm } from "@/components/sale-form";
import { listCustomers } from "@/server/customers";
import { listProducts } from "@/server/products";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "New sale" };

export default async function NewSalePage({ searchParams }: { searchParams: Promise<{ customer?: string | string[] }> }) {
  const { shopId } = await requireSession();
  const [{ customer }, products, customers] = await Promise.all([searchParams, listProducts(shopId), listCustomers(shopId)]);
  const options = customers
    .map(({ id, name, balance, creditLimit }) => ({ id, name, balance, creditLimit }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="New sale" />
      {products.length === 0 ? (
        <p className="sheet p-6">Add a product before your first sale. <Link href="/products" className="btn-text">Go to stock</Link></p>
      ) : (
        <SaleForm
          products={products.map(({ id, name, unit, price, stockMilli }) => ({ id, name, unit, price, stockMilli }))}
          customers={options}
          initialCustomer={options.some((c) => c.id === customer) ? String(customer) : ""}
        />
      )}
    </>
  );
}
