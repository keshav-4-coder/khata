import { shopRoute } from "@/server/api";
import { voidEntry } from "@/server/ledger";

export const POST = shopRoute<{ id: string }>(({ session, params }) => voidEntry(session.shopId, params.id));
