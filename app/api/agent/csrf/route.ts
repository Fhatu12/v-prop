import { NextResponse } from "next/server";
import { agentCsrfCookieName, createAgentCsrfToken } from "@/lib/agent-auth";

const csrfMaxAgeSeconds = 60 * 60 * 2;

export async function GET() {
  const csrfToken = createAgentCsrfToken();
  const response = NextResponse.json(
    {
      ok: true,
      csrfToken,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );

  response.cookies.set(agentCsrfCookieName, csrfToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: csrfMaxAgeSeconds,
  });

  return response;
}
