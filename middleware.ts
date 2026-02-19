import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  adminCsrfCookieName,
  adminSessionCookieName,
  createAdminCsrfToken,
  getAdminCookieMaxAge,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";
import {
  agentCsrfCookieName,
  agentSessionCookieName,
  createAgentCsrfToken,
  getAgentCookieMaxAge,
  verifyAgentSessionToken,
} from "@/lib/agent-auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    const token = request.cookies.get(adminSessionCookieName)?.value;
    const isAuthenticated = await verifyAdminSessionToken(token);

    if (isAuthenticated) {
      const response = NextResponse.next();
      const csrfToken = request.cookies.get(adminCsrfCookieName)?.value;
      if (!csrfToken) {
        response.cookies.set(adminCsrfCookieName, createAdminCsrfToken(), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: getAdminCookieMaxAge(),
        });
      }

      return response;
    }

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/agent")) {
    if (pathname === "/agent/login" || pathname === "/agent/register") {
      return NextResponse.next();
    }

    const token = request.cookies.get(agentSessionCookieName)?.value;
    const isAuthenticated = await verifyAgentSessionToken(token);

    if (isAuthenticated) {
      const response = NextResponse.next();
      const csrfToken = request.cookies.get(agentCsrfCookieName)?.value;
      if (!csrfToken) {
        response.cookies.set(agentCsrfCookieName, createAgentCsrfToken(), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: getAgentCookieMaxAge(),
        });
      }

      return response;
    }

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/agent/login";
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/agent/:path*"],
};
