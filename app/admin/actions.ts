"use server";

import { redirect } from "next/navigation";
import {
  createAdminCsrfToken,
  createAdminSessionToken,
  safeCompare,
} from "@/lib/admin-auth";
import {
  clearAdminCsrfCookie,
  clearAdminSessionCookie,
  setAdminCsrfCookie,
  setAdminSessionCookie,
} from "@/lib/admin-auth-server";

export type AdminLoginActionState = {
  error?: string;
};

export async function loginAdminAction(
  _previousState: AdminLoginActionState,
  formData: FormData,
): Promise<AdminLoginActionState> {
  const enteredPassword = formData.get("password");
  const password =
    typeof enteredPassword === "string" ? enteredPassword.trim() : "";

  if (password.length < 1 || password.length > 200) {
    return { error: "Enter a valid password." };
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    return { error: "ADMIN_PASSWORD is not configured." };
  }

  if (!safeCompare(password, adminPassword)) {
    return { error: "Invalid password." };
  }

  const sessionToken = await createAdminSessionToken();
  const csrfToken = createAdminCsrfToken();
  await setAdminSessionCookie(sessionToken);
  await setAdminCsrfCookie(csrfToken);
  redirect("/admin/listings");
}

export async function logoutAdminAction(): Promise<void> {
  await clearAdminCsrfCookie();
  await clearAdminSessionCookie();
  redirect("/admin/login");
}
