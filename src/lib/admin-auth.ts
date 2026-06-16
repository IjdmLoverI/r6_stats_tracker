import { cookies } from "next/headers";

/**
 * Minimal bearer/cookie admin gate. For production, swap this for your real
 * auth provider (NextAuth, Clerk, etc.) — the check is isolated here so the
 * admin routes/pages don't need to change.
 */
const ADMIN_COOKIE = "siege_admin";

export function isAdminToken(token: string | null | undefined): boolean {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;
  return Boolean(token) && token === expected;
}

/** For API routes: check the Authorization: Bearer <token> header. */
export function isAuthorizedRequest(req: Request): boolean {
  const header = req.headers.get("authorization");
  const token = header?.toLowerCase().startsWith("bearer ") ? header.slice(7) : null;
  return isAdminToken(token);
}

/** For server components: check the admin cookie. */
export async function isAdminSession(): Promise<boolean> {
  const store = await cookies();
  return isAdminToken(store.get(ADMIN_COOKIE)?.value);
}

export const ADMIN_COOKIE_NAME = ADMIN_COOKIE;
