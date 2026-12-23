import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createSession, deleteSession, findSession } from "./auth";

const COOKIE = "khata_session";

export const getSession = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? findSession(token) : null;
});

/** For pages: sends signed-out visitors to the login screen. */
export async function requireSession() {
  return (await getSession()) ?? redirect("/login");
}

export async function signIn(userId: string) {
  const { token, expiresAt } = await createSession(userId);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await deleteSession(token);
  jar.delete(COOKIE);
}
