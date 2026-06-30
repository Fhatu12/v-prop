import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const adminSessionCookieName = "vprop_admin_session";
const adminCsrfCookieName = "vprop_admin_csrf";
const agentSessionCookieName = "vprop_agent_session";
const agentCsrfCookieName = "vprop_agent_csrf";
const sessionDurationSeconds = 60 * 60 * 8;

function getAdminSigningKey(): string {
  const signingKey = process.env.ADMIN_COOKIE_SIGNING_KEY;
  if (process.env.NODE_ENV === "production" && !signingKey?.trim()) {
    throw new Error("ADMIN_COOKIE_SIGNING_KEY must be set in production.");
  }

  return signingKey || "dev-only-signing-key";
}

function getAgentSigningKey(): string {
  const signingKey = process.env.AGENT_COOKIE_SIGNING_KEY;
  if (process.env.NODE_ENV === "production" && !signingKey?.trim()) {
    throw new Error("AGENT_COOKIE_SIGNING_KEY is required in production");
  }

  return signingKey || "dev-agent-signing-key-local-only";
}

function toHexString(input: ArrayBuffer): string {
  return Array.from(new Uint8Array(input))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function safeCompare(left: string, right: string): boolean {
  if (left.length !== right.length) {
    return false;
  }

  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }

  return mismatch === 0;
}

function getTimestampSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

async function signPayload(payload: string, signingKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(signingKey),
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload),
  );

  return toHexString(signature);
}

async function verifySessionToken(
  token: string | undefined | null,
  signingKey: string,
): Promise<boolean> {
  if (!token) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return false;
  }

  const [issuedAt, randomPart, providedSignature] = parts;
  if (!issuedAt || !randomPart || !providedSignature) {
    return false;
  }

  const issuedAtNumber = Number.parseInt(issuedAt, 10);
  if (Number.isNaN(issuedAtNumber)) {
    return false;
  }

  if (getTimestampSeconds() - issuedAtNumber > sessionDurationSeconds) {
    return false;
  }

  const expectedSignature = await signPayload(
    `${issuedAt}.${randomPart}`,
    signingKey,
  );
  return safeCompare(expectedSignature, providedSignature);
}

function createCsrfToken(): string {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(tokenBytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    const token = request.cookies.get(adminSessionCookieName)?.value;
    const isAuthenticated = await verifySessionToken(token, getAdminSigningKey());

    if (isAuthenticated) {
      const response = NextResponse.next();
      const csrfToken = request.cookies.get(adminCsrfCookieName)?.value;
      if (!csrfToken) {
        response.cookies.set(adminCsrfCookieName, createCsrfToken(), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: sessionDurationSeconds,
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
    const isAuthenticated = await verifySessionToken(token, getAgentSigningKey());

    if (isAuthenticated) {
      const response = NextResponse.next();
      const csrfToken = request.cookies.get(agentCsrfCookieName)?.value;
      if (!csrfToken) {
        response.cookies.set(agentCsrfCookieName, createCsrfToken(), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: sessionDurationSeconds,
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
