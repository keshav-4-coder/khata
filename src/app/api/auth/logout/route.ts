import { publicRoute } from "@/server/api";
import { signOut } from "@/server/session";

export const POST = publicRoute(signOut);
