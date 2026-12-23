import { entrySchema } from "@/lib/validation";
import { parseBody, shopRoute } from "@/server/api";
import { addEntry } from "@/server/ledger";

export const POST = shopRoute<{ id: string }>(async ({ request, session, params }) => {
  const { id } = await addEntry(session.shopId, params.id, await parseBody(request, entrySchema));
  return { id };
});
