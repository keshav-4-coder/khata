import { publicRoute } from "@/server/api";
import { createDemoUser } from "@/server/demo";
import { signIn } from "@/server/session";

export const POST = publicRoute(async () => {
  const user = await createDemoUser();
  await signIn(user.id);
});
