import { NextResponse, type NextRequest } from "next/server";

// Edge middleware: adds a per-request nonce-free CSP and protects admin routes.
// Heavy logic (rate limiting, provider calls) lives in route handlers — the
// middleware stays lightweight so it runs at the edge cheaply.

export function middleware(req: NextRequest) {
  const res = NextResponse.next();

  // Baseline Content-Security-Policy. 'unsafe-inline'/'unsafe-eval' are needed
  // for Next dev + Recharts; tighten with a nonce in a hardened deployment.
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https:",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  res.headers.set("Content-Security-Policy", csp);

  // Gate the admin API at the edge (UI gate is in the page via cookie).
  if (req.nextUrl.pathname.startsWith("/api/admin")) {
    const auth = req.headers.get("authorization");
    const cookie = req.cookies.get("siege_admin")?.value;
    const token = auth?.toLowerCase().startsWith("bearer ") ? auth.slice(7) : cookie;
    if (!token) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
