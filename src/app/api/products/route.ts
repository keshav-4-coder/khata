import { newProductSchema } from "@/lib/validation";
import { parseBody, shopRoute } from "@/server/api";
import { createProduct } from "@/server/products";

export const POST = shopRoute(async ({ request, session }) => {
  const { id } = await createProduct(session.shopId, await parseBody(request, newProductSchema));
  return { id };
});
