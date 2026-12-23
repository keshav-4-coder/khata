import { loginSchema } from "@/lib/validation";
import { parseBody, publicRoute } from "@/server/api";
import { verifyLogin } from "@/server/auth";
import { signIn } from "@/server/session";

export const POST = publicRoute(async (request) => {
  const user = await verifyLogin(await parseBody(request, loginSchema));
  await signIn(user.id);
});
