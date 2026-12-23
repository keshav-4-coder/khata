import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { z } from "zod";
import { AppError } from "@/lib/errors";
import type { loginSchema, registerSchema } from "@/lib/validation";
import { db, isUniqueViolation } from "./db";

export const SESSION_DAYS = 30;
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60_000;
const COST = 12;
// Compared when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", COST);

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function register(input: z.output<typeof registerSchema>) {
  const passwordHash = await bcrypt.hash(input.password, COST);
  try {
    return await db.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        shop: { create: { name: input.shopName } },
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError("That email already has an account. Sign in instead.", 409);
    throw error;
  }
}

export async function verifyLogin({ email, password }: z.output<typeof loginSchema>) {
  const since = new Date(Date.now() - WINDOW_MS);
  const failures = await db.failedLogin.count({ where: { email, createdAt: { gte: since } } });
  if (failures >= MAX_FAILURES) throw new AppError("Too many attempts. Try again in 15 minutes.", 429);

  const user = await db.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    await db.failedLogin.create({ data: { email } });
    throw new AppError("Email or password is incorrect.", 401);
  }
  await db.failedLogin.deleteMany({ where: { email } });
  return user;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  await db.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
  return { token, expiresAt };
}

export async function findSession(token: string) {
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { shop: true } } },
  });
  if (!session || session.expiresAt < new Date()) return null;
  const { id, name, shopId, shop } = session.user;
  return { userId: id, userName: name, shopId, shopName: shop.name };
}

export const deleteSession = (token: string) =>
  db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
