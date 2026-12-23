import type { Metadata } from "next";
import { Field } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { formatQty, formatRs, toDecimal } from "@/lib/money";
import { listProducts } from "@/server/products";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Stock" };

function ProductFields({ product }: { product?: { name: string; unit: string; price: number; lowMilli: number } }) {
  return (
    <>
      <Field label="Product name" name="name" required maxLength={80} defaultValue={product?.name} />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Sold by" name="unit" required maxLength={20} defaultValue={product?.unit} placeholder="kg, packet" />
        <Field label="Price in rupees" name="price" inputMode="decimal" required defaultValue={product && toDecimal(product.price)} />
      </div>
      <Field label="Warn me when stock reaches" name="lowMilli" inputMode="decimal" required defaultValue={product ? toDecimal(product.lowMilli, 3) : "0"} />
    </>
  );
}

export default async function ProductsPage() {
  const { shopId } = await requireSession();
  const products = await listProducts(shopId);

  return (
    <>
      <PageHeader title="Stock">
        <FormDialog trigger="Add product" triggerClass="btn btn-main" title="Add product" submit="Add product" url="/api/products">
          <ProductFields />
          <Field label="In stock now" name="stockMilli" inputMode="decimal" required defaultValue="0" />
        </FormDialog>
      </PageHeader>
      <div className="sheet overflow-x-auto">
        {products.length === 0 ? (
          <p className="p-6 text-muted">Add the products you sell to start tracking stock.</p>
        ) : (
          <table className="ledger">
            <thead><tr><th>Product</th><th className="num">Price</th><th className="num margin-rule">In stock</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {products.map((p) => {
                const low = p.stockMilli <= p.lowMilli;
                return (
                  <tr key={p.id}>
                    <td className="font-medium">{p.name}</td>
                    <td className="num">{formatRs(p.price)} / {p.unit}</td>
                    <td className={`num margin-rule ${low ? "font-medium text-amber" : ""}`}>{formatQty(p.stockMilli)} {p.unit}{low && <span className="block text-sm">Running low</span>}</td>
                    <td className="num space-x-3">
                      <FormDialog trigger={<>Add stock<span className="sr-only"> of {p.name}</span></>} triggerClass="btn-text" title={`Add stock of ${p.name}`} submit="Add stock" url={`/api/products/${p.id}/restock`}>
                        <Field label={`Quantity in ${p.unit}`} name="qtyMilli" inputMode="decimal" required hint={`${formatQty(p.stockMilli)} ${p.unit} in stock now.`} />
                      </FormDialog>
                      <FormDialog trigger={<>Edit<span className="sr-only"> {p.name}</span></>} triggerClass="btn-text" title={`Edit ${p.name}`} submit="Save product" url={`/api/products/${p.id}`} method="PATCH">
                        <ProductFields product={p} />
                      </FormDialog>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
