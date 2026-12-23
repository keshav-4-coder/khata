import { registerSchema } from "@/lib/validation";
import { parseBody, publicRoute } from "@/server/api";
import { register } from "@/server/auth";
import { signIn } from "@/server/session";

export const POST = publicRoute(async (request) => {
  const user = await register(await parseBody(request, registerSchema));
  await signIn(user.id);
});
