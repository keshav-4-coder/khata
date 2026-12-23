import { restockSchema } from "@/lib/validation";
import { parseBody, shopRoute } from "@/server/api";
import { restock } from "@/server/products";

export const POST = shopRoute<{ id: string }>(async ({ request, session, params }) => {
  const { qtyMilli } = await parseBody(request, restockSchema);
  await restock(session.shopId, params.id, qtyMilli);
});
