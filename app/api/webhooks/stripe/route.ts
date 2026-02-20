import { Prisma, SubscriptionStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyStripeWebhookSignature } from "@/lib/stripe";

export const runtime = "nodejs";

type StripeWebhookEvent = {
  id: string;
  type: string;
  data?: {
    object?: Record<string, unknown>;
  };
};

function asObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function readBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function unixToDate(value: number | undefined): Date | null {
  if (!value || value <= 0) {
    return null;
  }
  return new Date(value * 1000);
}

function mapStripeStatus(status: string | undefined): SubscriptionStatus {
  if (!status) {
    return SubscriptionStatus.UNPAID;
  }
  if (status === "active") {
    return SubscriptionStatus.ACTIVE;
  }
  if (status === "trialing") {
    return SubscriptionStatus.TRIALING;
  }
  if (status === "canceled") {
    return SubscriptionStatus.CANCELED;
  }
  if (status === "past_due") {
    return SubscriptionStatus.PAST_DUE;
  }
  if (status === "unpaid") {
    return SubscriptionStatus.UNPAID;
  }
  return SubscriptionStatus.UNPAID;
}

async function resolvePlanId(
  priceId: string | undefined,
): Promise<string | null> {
  if (priceId) {
    const plan = await prisma.subscriptionPlan.findUnique({
      where: {
        stripePriceId: priceId,
      },
      select: {
        id: true,
      },
    });
    if (plan) {
      return plan.id;
    }
  }

  const basicPlan = await prisma.subscriptionPlan.findUnique({
    where: {
      tier: "BASIC",
    },
    select: {
      id: true,
    },
  });
  if (basicPlan) {
    return basicPlan.id;
  }

  const fallbackPlan = await prisma.subscriptionPlan.findFirst({
    select: {
      id: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });
  return fallbackPlan?.id || null;
}

function getSubscriptionPriceId(
  subscriptionObject: Record<string, unknown>,
): string | undefined {
  const items = asObject(subscriptionObject.items);
  const data = Array.isArray(items?.data) ? items.data : [];
  const firstItem = asObject(data[0]);
  const price = asObject(firstItem?.price);
  return readString(price?.id);
}

async function ensureCheckoutLinkage(
  checkoutObject: Record<string, unknown>,
): Promise<string | null> {
  const agentId = readString(checkoutObject.client_reference_id);
  const stripeCustomerId = readString(checkoutObject.customer);
  const stripeSubscriptionId = readString(checkoutObject.subscription);
  if (!agentId || !stripeCustomerId) {
    return null;
  }

  const agent = await prisma.agent.findUnique({
    where: {
      id: agentId,
    },
    select: {
      id: true,
    },
  });
  if (!agent) {
    return null;
  }

  const planId = await resolvePlanId(undefined);
  if (!planId) {
    return null;
  }

  const existing = await prisma.subscription.findUnique({
    where: {
      agentId,
    },
    select: {
      id: true,
    },
  });

  if (existing) {
    const updated = await prisma.subscription.update({
      where: {
        id: existing.id,
      },
      data: {
        planId,
        stripeCustomerId,
        stripeSubscriptionId: stripeSubscriptionId || undefined,
      },
      select: {
        id: true,
      },
    });
    return updated.id;
  }

  const created = await prisma.subscription.create({
    data: {
      agentId,
      planId,
      stripeCustomerId,
      stripeSubscriptionId: stripeSubscriptionId || null,
      status: SubscriptionStatus.UNPAID,
    },
    select: {
      id: true,
    },
  });
  return created.id;
}

async function upsertFromSubscriptionEvent(
  subscriptionObject: Record<string, unknown>,
): Promise<string | null> {
  const stripeCustomerId = readString(subscriptionObject.customer);
  const stripeSubscriptionId = readString(subscriptionObject.id);
  if (!stripeCustomerId || !stripeSubscriptionId) {
    return null;
  }

  const metadata = asObject(subscriptionObject.metadata);
  const agentIdFromMetadata = readString(metadata?.agentId);
  const planId = await resolvePlanId(
    getSubscriptionPriceId(subscriptionObject),
  );
  if (!planId) {
    return null;
  }

  const whereClauses: Prisma.SubscriptionWhereInput[] = [
    { stripeSubscriptionId },
    { stripeCustomerId },
  ];
  if (agentIdFromMetadata) {
    whereClauses.push({ agentId: agentIdFromMetadata });
  }

  const existing = await prisma.subscription.findFirst({
    where: {
      OR: whereClauses,
    },
    select: {
      id: true,
      agentId: true,
    },
  });

  const status = mapStripeStatus(readString(subscriptionObject.status));
  const currentPeriodStart = unixToDate(
    readNumber(subscriptionObject.current_period_start),
  );
  const currentPeriodEnd = unixToDate(
    readNumber(subscriptionObject.current_period_end),
  );
  const cancelAtPeriodEnd =
    readBoolean(subscriptionObject.cancel_at_period_end) || false;

  if (existing) {
    const updated = await prisma.subscription.update({
      where: {
        id: existing.id,
      },
      data: {
        planId,
        stripeCustomerId,
        stripeSubscriptionId,
        status,
        currentPeriodStart,
        currentPeriodEnd,
        cancelAtPeriodEnd,
      },
      select: {
        id: true,
      },
    });
    return updated.id;
  }

  if (!agentIdFromMetadata) {
    return null;
  }
  const agent = await prisma.agent.findUnique({
    where: {
      id: agentIdFromMetadata,
    },
    select: {
      id: true,
    },
  });
  if (!agent) {
    return null;
  }

  const created = await prisma.subscription.create({
    data: {
      agentId: agent.id,
      planId,
      stripeCustomerId,
      stripeSubscriptionId,
      status,
      currentPeriodStart,
      currentPeriodEnd,
      cancelAtPeriodEnd,
    },
    select: {
      id: true,
    },
  });
  return created.id;
}

async function handleInvoicePaid(
  invoiceObject: Record<string, unknown>,
): Promise<string | null> {
  const stripeCustomerId = readString(invoiceObject.customer);
  const stripeSubscriptionId = readString(invoiceObject.subscription);
  if (!stripeCustomerId && !stripeSubscriptionId) {
    return null;
  }

  const lines = asObject(invoiceObject.lines);
  const lineItems = Array.isArray(lines?.data) ? lines.data : [];
  const firstLine = asObject(lineItems[0]);
  const linePeriod = asObject(firstLine?.period);
  const currentPeriodStart = unixToDate(
    readNumber(linePeriod?.start) || readNumber(invoiceObject.period_start),
  );
  const currentPeriodEnd = unixToDate(
    readNumber(linePeriod?.end) || readNumber(invoiceObject.period_end),
  );

  const subscription = await prisma.subscription.findFirst({
    where: {
      OR: [
        stripeSubscriptionId ? { stripeSubscriptionId } : undefined,
        stripeCustomerId ? { stripeCustomerId } : undefined,
      ].filter(Boolean) as Prisma.SubscriptionWhereInput[],
    },
    select: {
      id: true,
    },
  });
  if (!subscription) {
    return null;
  }

  await prisma.subscription.update({
    where: {
      id: subscription.id,
    },
    data: {
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: currentPeriodStart || undefined,
      currentPeriodEnd: currentPeriodEnd || undefined,
    },
  });

  return subscription.id;
}

async function handleInvoiceFailed(
  invoiceObject: Record<string, unknown>,
): Promise<string | null> {
  const stripeCustomerId = readString(invoiceObject.customer);
  const stripeSubscriptionId = readString(invoiceObject.subscription);
  if (!stripeCustomerId && !stripeSubscriptionId) {
    return null;
  }

  const subscription = await prisma.subscription.findFirst({
    where: {
      OR: [
        stripeSubscriptionId ? { stripeSubscriptionId } : undefined,
        stripeCustomerId ? { stripeCustomerId } : undefined,
      ].filter(Boolean) as Prisma.SubscriptionWhereInput[],
    },
    select: {
      id: true,
    },
  });
  if (!subscription) {
    return null;
  }

  await prisma.subscription.update({
    where: {
      id: subscription.id,
    },
    data: {
      status: SubscriptionStatus.PAST_DUE,
    },
  });
  return subscription.id;
}

async function processStripeEvent(
  event: StripeWebhookEvent,
): Promise<string | null> {
  const object = asObject(event.data?.object);
  if (!object) {
    return null;
  }

  if (event.type === "checkout.session.completed") {
    return ensureCheckoutLinkage(object);
  }
  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    return upsertFromSubscriptionEvent(object);
  }
  if (event.type === "invoice.paid") {
    return handleInvoicePaid(object);
  }
  if (event.type === "invoice.payment_failed") {
    return handleInvoiceFailed(object);
  }
  return null;
}

export async function POST(request: Request) {
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
  if (!webhookSecret) {
    return NextResponse.json(
      { ok: false, error: "Webhook secret not configured." },
      { status: 500 },
    );
  }

  const rawPayload = await request.text();
  const signatureHeader = request.headers.get("stripe-signature");
  const isValidSignature = verifyStripeWebhookSignature(
    rawPayload,
    signatureHeader,
    webhookSecret,
  );
  if (!isValidSignature) {
    return NextResponse.json(
      { ok: false, error: "Invalid signature" },
      { status: 400 },
    );
  }

  const parsedPayload = JSON.parse(rawPayload) as StripeWebhookEvent;
  const stripeEventId = readString(parsedPayload.id);
  const eventType = readString(parsedPayload.type);
  if (!stripeEventId || !eventType) {
    return NextResponse.json(
      { ok: false, error: "Invalid event payload." },
      { status: 400 },
    );
  }

  const existingEvent = await prisma.paymentEvent.findUnique({
    where: {
      stripeEventId,
    },
    select: {
      id: true,
    },
  });
  if (existingEvent) {
    return NextResponse.json({ ok: true });
  }

  let paymentEventId = "";
  try {
    const paymentEvent = await prisma.paymentEvent.create({
      data: {
        stripeEventId,
        eventType,
        payload: parsedPayload as unknown as Prisma.InputJsonValue,
        processed: false,
      },
      select: {
        id: true,
      },
    });
    paymentEventId = paymentEvent.id;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json({ ok: true });
    }
    throw error;
  }

  let linkedSubscriptionId: string | null = null;
  try {
    linkedSubscriptionId = await processStripeEvent(parsedPayload);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to process webhook event." },
      { status: 500 },
    );
  }

  await prisma.paymentEvent.update({
    where: {
      id: paymentEventId,
    },
    data: {
      processed: true,
      subscriptionId: linkedSubscriptionId || null,
    },
  });

  return NextResponse.json({ ok: true });
}
