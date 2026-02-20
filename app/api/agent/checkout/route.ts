import { SubscriptionStatus } from "@prisma/client";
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

  const [agent, plan, existingSubscription] = await Promise.all([
    prisma.agent.findUnique({
      where: {
        id: user.agentId,
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
    }),
    prisma.subscriptionPlan.findUnique({
      where: {
        tier: "BASIC",
      },
      select: {
        id: true,
        stripePriceId: true,
      },
    }),
    prisma.subscription.findUnique({
      where: {
        agentId: user.agentId,
      },
      select: {
        id: true,
        stripeCustomerId: true,
      },
    }),
  ]);

  if (!agent) {
    return NextResponse.json(
      { ok: false, error: "Agent not found" },
      { status: 404 },
    );
  }
  if (!plan) {
    return NextResponse.json(
      { ok: false, error: "Subscription plan not found" },
      { status: 404 },
    );
  }
  if (plan.stripePriceId.startsWith("price_placeholder")) {
    return NextResponse.json(
      { ok: false, error: "Billing is not configured yet." },
      { status: 503 },
    );
  }

  try {
    let stripeCustomerId = existingSubscription?.stripeCustomerId || "";
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: agent.email,
        name: agent.name,
        metadata: {
          agentId: agent.id,
        },
      });
      stripeCustomerId = customer.id;
    }

    if (existingSubscription) {
      await prisma.subscription.update({
        where: {
          id: existingSubscription.id,
        },
        data: {
          planId: plan.id,
          stripeCustomerId,
        },
      });
    } else {
      await prisma.subscription.create({
        data: {
          agentId: agent.id,
          planId: plan.id,
          stripeCustomerId,
          status: SubscriptionStatus.UNPAID,
        },
      });
    }

    const baseUrl = getBaseUrl(request);
    const session = await stripe.checkout.sessions.create({
      customerId: stripeCustomerId,
      successUrl: `${baseUrl}/agent/subscription?success=1`,
      cancelUrl: `${baseUrl}/agent/subscription?canceled=1`,
      priceId: plan.stripePriceId,
      clientReferenceId: agent.id,
      subscriptionMetadata: {
        agentId: agent.id,
      },
    });

    if (!session.url) {
      return NextResponse.json(
        { ok: false, error: "Unable to start checkout." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, url: session.url });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to start checkout." },
      { status: 500 },
    );
  }
}
