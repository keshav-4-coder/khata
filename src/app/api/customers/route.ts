import { customerSchema } from "@/lib/validation";
import { parseBody, shopRoute } from "@/server/api";
import { createCustomer } from "@/server/customers";

export const POST = shopRoute(async ({ request, session }) => {
  const { id } = await createCustomer(session.shopId, await parseBody(request, customerSchema));
  return { id };
});
