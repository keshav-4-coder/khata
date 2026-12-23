import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { AppError } from "@/lib/errors";
import { getSession } from "./session";

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;
type Context<P> = { params: Promise<P> };

function toResponse(error: unknown) {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error(error);
  return NextResponse.json({ error: "Something went wrong on the server. Try again." }, { status: 500 });
}

/** Browsers send Origin on every write; a different site means a forged request. */
function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && URL.parse(origin)?.host !== host) throw new AppError("This request came from another site.", 403);
}

export async function parseBody<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) throw new AppError(result.error.issues[0]?.message ?? "Check the form and try again.", 422);
  return result.data;
}

/** Wraps a write that needs no login (register, login, logout). */
export const publicRoute = (handler: (request: Request) => Promise<unknown>) => async (request: Request) => {
  try {
    assertSameOrigin(request);
    return NextResponse.json((await handler(request)) ?? { ok: true });
  } catch (error) {
    return toResponse(error);
  }
};

/** Wraps a write that needs a signed-in shopkeeper. */
export const shopRoute =
  <P = Record<string, never>>(handler: (args: { request: Request; session: Session; params: P }) => Promise<unknown>) =>
  async (request: Request, context: Context<P>) => {
    try {
      assertSameOrigin(request);
      const session = await getSession();
      if (!session) throw new AppError("Your session has ended. Sign in again.", 401);
      const result = await handler({ request, session, params: await context.params });
      return NextResponse.json(result ?? { ok: true });
    } catch (error) {
      return toResponse(error);
    }
  };
