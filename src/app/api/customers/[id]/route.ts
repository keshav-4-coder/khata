import { customerSchema } from "@/lib/validation";
import { parseBody, shopRoute } from "@/server/api";
import { updateCustomer } from "@/server/customers";

export const PATCH = shopRoute<{ id: string }>(async ({ request, session, params }) =>
  updateCustomer(session.shopId, params.id, await parseBody(request, customerSchema)),
);
