import { shopRoute } from "@/server/api";
import { voidSale } from "@/server/sales";

export const POST = shopRoute<{ id: string }>(({ session, params }) => voidSale(session.shopId, params.id));
