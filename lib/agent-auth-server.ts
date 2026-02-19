import "server-only";

import { hash, compare } from "bcryptjs";
import { cookies } from "next/headers";
import {
  agentCsrfCookieName,
  agentSessionCookieName,
  createAgentCsrfToken,
  createAgentSessionToken,
  getAgentCookieMaxAge,
  safeCompare,
  verifyAgentSessionToken,
} from "@/lib/agent-auth";
import { prisma } from "@/lib/prisma";

export type AuthenticatedAgentUser = {
  userId: string;
  agentId: string;
  email: string;
};

export async function hashAgentPassword(password: string): Promise<string> {
  return hash(password, 12);
}

export async function verifyAgentPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return compare(password, passwordHash);
}

async function getSessionTokenFromCookie(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get(agentSessionCookieName)?.value || "";
}

export async function setAgentSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(agentSessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: getAgentCookieMaxAge(),
  });
}

export async function clearAgentSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(agentSessionCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function setAgentCsrfCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(agentCsrfCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: getAgentCookieMaxAge(),
  });
}

export async function clearAgentCsrfCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(agentCsrfCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function ensureAgentCsrfCookie(): Promise<string> {
  const cookieStore = await cookies();
  const existingToken = cookieStore.get(agentCsrfCookieName)?.value || "";
  if (existingToken && existingToken.length <= 200) {
    return existingToken;
  }

  const csrfToken = createAgentCsrfToken();
  cookieStore.set(agentCsrfCookieName, csrfToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: getAgentCookieMaxAge(),
  });

  return csrfToken;
}

export async function getAgentCsrfTokenFromCookie(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get(agentCsrfCookieName)?.value || "";
}

export async function verifyAgentCsrfToken(
  formData: FormData,
): Promise<boolean> {
  const csrfFromForm = formData.get("csrfToken");
  const csrfToken = typeof csrfFromForm === "string" ? csrfFromForm.trim() : "";
  return verifyAgentCsrfTokenValue(csrfToken);
}

export async function verifyAgentCsrfTokenValue(
  csrfToken: string,
): Promise<boolean> {
  if (!csrfToken || csrfToken.length > 200) {
    return false;
  }

  const csrfCookieToken = await getAgentCsrfTokenFromCookie();
  if (!csrfCookieToken || csrfCookieToken.length > 200) {
    return false;
  }

  return safeCompare(csrfToken, csrfCookieToken);
}

export async function createAgentSession(userId: string): Promise<void> {
  const token = await createAgentSessionToken();
  const expiresAt = new Date(Date.now() + getAgentCookieMaxAge() * 1000);

  await prisma.agentSession.create({
    data: {
      token,
      userId,
      expiresAt,
    },
  });

  await setAgentSessionCookie(token);
}

export async function clearAgentSession(): Promise<void> {
  const token = await getSessionTokenFromCookie();
  if (token) {
    await prisma.agentSession.deleteMany({
      where: {
        token,
      },
    });
  }

  await clearAgentCsrfCookie();
  await clearAgentSessionCookie();
}

export async function getAuthenticatedAgentUser(): Promise<AuthenticatedAgentUser | null> {
  const token = await getSessionTokenFromCookie();
  if (!(await verifyAgentSessionToken(token))) {
    return null;
  }

  const session = await prisma.agentSession.findUnique({
    where: {
      token,
    },
    include: {
      user: {
        select: {
          id: true,
          agentId: true,
          email: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.agentSession.delete({
      where: {
        id: session.id,
      },
    });
    await clearAgentSessionCookie();
    return null;
  }

  return {
    userId: session.user.id,
    agentId: session.user.agentId,
    email: session.user.email,
  };
}

export async function isAgentAuthenticated(): Promise<boolean> {
  return (await getAuthenticatedAgentUser()) !== null;
}
