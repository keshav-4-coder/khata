import { saleSchema } from "@/lib/validation";
import { parseBody, shopRoute } from "@/server/api";
import { createSale } from "@/server/sales";

export const POST = shopRoute(async ({ request, session }) => {
  const { id } = await createSale(session.shopId, await parseBody(request, saleSchema));
  return { id };
});
