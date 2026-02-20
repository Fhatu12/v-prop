import { NextResponse } from "next/server";
import { getAuthenticatedAgentUser } from "@/lib/agent-auth-server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

function getBaseUrl(request: Request): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  const subscription = await prisma.subscription.findUnique({
    where: {
      agentId: user.agentId,
    },
    select: {
      stripeCustomerId: true,
    },
  });
  if (!subscription?.stripeCustomerId) {
    return NextResponse.json(
      { ok: false, error: "No billing account found." },
      { status: 400 },
    );
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customerId: subscription.stripeCustomerId,
      returnUrl: `${getBaseUrl(request)}/agent/subscription`,
    });
    return NextResponse.json({
      ok: true,
      url: session.url,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to open billing portal." },
      { status: 500 },
    );
  }
}
