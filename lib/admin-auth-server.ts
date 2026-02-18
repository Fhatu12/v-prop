import "server-only";

import { cookies } from "next/headers";
import {
  adminCsrfCookieName,
  adminSessionCookieName,
  getAdminCookieMaxAge,
  safeCompare,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(adminSessionCookieName)?.value;
  return verifyAdminSessionToken(token);
}

export async function setAdminSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(adminSessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: getAdminCookieMaxAge(),
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(adminSessionCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function setAdminCsrfCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(adminCsrfCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: getAdminCookieMaxAge(),
  });
}

export async function clearAdminCsrfCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(adminCsrfCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getAdminCsrfTokenFromCookie(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get(adminCsrfCookieName)?.value || "";
}

export async function verifyAdminCsrfToken(
  formData: FormData,
): Promise<boolean> {
  const csrfFromForm = formData.get("csrfToken");
  const csrfToken = typeof csrfFromForm === "string" ? csrfFromForm.trim() : "";

  if (!csrfToken || csrfToken.length > 200) {
    return false;
  }

  const csrfCookieToken = await getAdminCsrfTokenFromCookie();
  if (!csrfCookieToken || csrfCookieToken.length > 200) {
    return false;
  }

  return safeCompare(csrfToken, csrfCookieToken);
}
