import { productSchema } from "@/lib/validation";
import { parseBody, shopRoute } from "@/server/api";
import { updateProduct } from "@/server/products";

export const PATCH = shopRoute<{ id: string }>(async ({ request, session, params }) =>
  updateProduct(session.shopId, params.id, await parseBody(request, productSchema)),
);
