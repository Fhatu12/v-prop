"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  clearAgentSession,
  createAgentSession,
  hashAgentPassword,
  setAgentCsrfCookie,
  verifyAgentCsrfToken,
  verifyAgentPassword,
} from "@/lib/agent-auth-server";
import { createAgentCsrfToken } from "@/lib/agent-auth";
import { prisma } from "@/lib/prisma";

export type AgentAuthActionState = {
  error?: string;
};

export type AgentLogoutActionState = {
  ok: boolean;
  error?: string;
};

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value: string): boolean {
  return /^[0-9+()\-\s.]{7,20}$/.test(value);
}

export async function registerAgentAction(
  _previousState: AgentAuthActionState,
  formData: FormData,
): Promise<AgentAuthActionState> {
  if (!(await verifyAgentCsrfToken(formData))) {
    return { error: "Session check failed. Refresh and try again." };
  }

  const name = readString(formData, "name");
  const email = readString(formData, "email").toLowerCase();
  const phone = readString(formData, "phone");
  const agencyName = readString(formData, "agencyName");
  const password = readString(formData, "password");
  const confirmPassword = readString(formData, "confirmPassword");

  if (name.length < 2 || name.length > 80) {
    return { error: "Enter a valid name." };
  }
  if (email.length < 5 || email.length > 120 || !isValidEmail(email)) {
    return { error: "Enter a valid email address." };
  }
  if (phone.length < 7 || phone.length > 20 || !isValidPhone(phone)) {
    return { error: "Enter a valid phone number." };
  }
  if (agencyName.length < 2 || agencyName.length > 100) {
    return { error: "Enter a valid agency name." };
  }
  if (password.length < 8 || password.length > 120) {
    return { error: "Password must be between 8 and 120 characters." };
  }
  if (password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  const rateLimitResult = checkRateLimit({
    key: `agent-register:${email}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rateLimitResult.allowed) {
    return {
      error: `Too many attempts. Try again in ${rateLimitResult.retryAfterSeconds}s.`,
    };
  }

  try {
    const passwordHash = await hashAgentPassword(password);
    const agentUser = await prisma.$transaction(async (tx) => {
      const agent = await tx.agent.create({
        data: {
          name,
          email,
          phone,
          agencyName,
        },
        select: {
          id: true,
        },
      });

      return tx.agentUser.create({
        data: {
          email,
          passwordHash,
          agentId: agent.id,
          lastLoginAt: new Date(),
        },
        select: {
          id: true,
        },
      });
    });

    await createAgentSession(agentUser.id);
    await setAgentCsrfCookie(createAgentCsrfToken());
    redirect("/agent");
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        error:
          "Unable to create account. Please try a different email or log in.",
      };
    }

    return { error: "Unable to create account right now." };
  }
}

export async function loginAgentAction(
  _previousState: AgentAuthActionState,
  formData: FormData,
): Promise<AgentAuthActionState> {
  if (!(await verifyAgentCsrfToken(formData))) {
    return { error: "Session check failed. Refresh and try again." };
  }

  const email = readString(formData, "email").toLowerCase();
  const password = readString(formData, "password");

  if (email.length < 5 || email.length > 120 || !isValidEmail(email)) {
    return { error: "Enter a valid email address." };
  }
  if (password.length < 1 || password.length > 120) {
    return { error: "Enter a valid password." };
  }

  const rateLimitResult = checkRateLimit({
    key: `agent-login:${email}`,
    limit: 10,
    windowMs: 5 * 60 * 1000,
  });
  if (!rateLimitResult.allowed) {
    return {
      error: `Too many attempts. Try again in ${rateLimitResult.retryAfterSeconds}s.`,
    };
  }

  const user = await prisma.agentUser.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
      passwordHash: true,
    },
  });

  if (!user || !(await verifyAgentPassword(password, user.passwordHash))) {
    return { error: "Invalid email or password." };
  }

  await prisma.agentUser.update({
    where: {
      id: user.id,
    },
    data: {
      lastLoginAt: new Date(),
    },
  });

  await createAgentSession(user.id);
  await setAgentCsrfCookie(createAgentCsrfToken());
  redirect("/agent");
}

export async function logoutAgentAction(formData: FormData): Promise<void>;
export async function logoutAgentAction(
  formData: FormData,
): Promise<AgentLogoutActionState | void> {
  if (!(await verifyAgentCsrfToken(formData))) {
    return { ok: false, error: "Invalid request" };
  }

  await clearAgentSession();
  redirect("/agent/login");
}
