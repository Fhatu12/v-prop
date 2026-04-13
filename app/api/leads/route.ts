import { NextRequest, NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";
import { newLeadToAdmin, newLeadToAgent } from "@/lib/email-templates";
import { checkRateLimit } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

type LeadPayload = {
  listingId?: unknown;
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  message?: unknown;
  company?: unknown;
};

function readString(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() : undefined;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function sanitizeMessage(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

function normalizePhone(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, "");
  const hasLeadingPlus = trimmed.startsWith("+");
  const digitsOnly = trimmed.replace(/\D/g, "");
  return `${hasLeadingPlus ? "+" : ""}${digitsOnly}`;
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function getRequestIp(request: NextRequest): string {
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    const forwardedIp = xForwardedFor.split(",")[0]?.trim();
    if (forwardedIp) {
      return forwardedIp;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  const requestIp = (request as NextRequest & { ip?: string }).ip;
  return requestIp?.trim() || "unknown";
}

function validateLeadPayload(payload: LeadPayload): {
  error?: string;
  value?: {
    listingId: string | null;
    name: string;
    phone: string;
    email: string | null;
    message: string;
    honeypotFilled: boolean;
  };
} {
  const company = readString(payload.company) || "";
  if (company.length > 0) {
    return {
      value: {
        listingId: null,
        name: "",
        phone: "",
        email: null,
        message: "",
        honeypotFilled: true,
      },
    };
  }

  const name = readString(payload.name) || "";
  const phone = normalizePhone(readString(payload.phone) || "");
  const email = readString(payload.email)
    ? normalizeEmail(readString(payload.email) || "")
    : null;
  const message = sanitizeMessage(readString(payload.message) || "");
  const listingId = readString(payload.listingId);

  if (name.length < 2 || name.length > 60) {
    return { error: "Invalid request." };
  }

  if (!/^\+?\d{7,20}$/.test(phone)) {
    return { error: "Invalid request." };
  }

  if (email && (email.length > 120 || !isValidEmail(email))) {
    return { error: "Invalid request." };
  }

  if (message.length > 1000) {
    return { error: "Invalid request." };
  }

  if (listingId && listingId.length > 40) {
    return { error: "Invalid request." };
  }

  return {
    value: {
      listingId: listingId || null,
      name,
      phone,
      email: email || null,
      message,
      honeypotFilled: false,
    },
  };
}

function logLeadFailure(reason: string, status: number): void {
  console.error(`[api/leads] failure status=${status} reason=${reason}`);
}

export async function POST(request: NextRequest) {
  const invalidRequestError = "Invalid request.";
  const genericFailureError = "Unable to submit enquiry right now.";

  try {
    let payload: LeadPayload | null = null;
    try {
      payload = (await request.json()) as LeadPayload;
    } catch {
      logLeadFailure("invalid_json", 400);
      return NextResponse.json(
        { ok: false, error: invalidRequestError },
        { status: 400 },
      );
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      logLeadFailure("invalid_payload_shape", 400);
      return NextResponse.json(
        { ok: false, error: invalidRequestError },
        { status: 400 },
      );
    }

    const validationResult = validateLeadPayload(payload);
    const lead = validationResult.value;

    if (!lead || validationResult.error) {
      logLeadFailure("validation_failed", 400);
      return NextResponse.json(
        { ok: false, error: invalidRequestError },
        { status: 400 },
      );
    }

    if (lead.honeypotFilled) {
      return NextResponse.json({ ok: true });
    }

    const ipAddress = getRequestIp(request);
    const rateLimitResult = checkRateLimit({
      key: `leads:${ipAddress}`,
      limit: 10,
      windowMs: 10 * 60 * 1000,
    });

    if (!rateLimitResult.allowed) {
      logLeadFailure("ip_rate_limited", 429);
      return NextResponse.json(
        {
          ok: false,
          error: "Too many requests. Please try again in a few minutes.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimitResult.retryAfterSeconds),
          },
        },
      );
    }

    if (lead.listingId) {
      const listingExists = await prisma.listing.findUnique({
        where: { id: lead.listingId },
        select: { id: true },
      });

      if (!listingExists) {
        logLeadFailure("listing_not_found", 400);
        return NextResponse.json(
          { ok: false, error: invalidRequestError },
          { status: 400 },
        );
      }
    }

    const recentCutoff = new Date(Date.now() - 5 * 60 * 1000);
    const existingLead = await prisma.lead.findFirst({
      where: {
        listingId: lead.listingId,
        phone: lead.phone,
        createdAt: {
          gte: recentCutoff,
        },
      },
      select: {
        id: true,
      },
    });

    if (existingLead) {
      logLeadFailure("listing_phone_throttled", 429);
      return NextResponse.json(
        {
          ok: false,
          error:
            "Duplicate enquiry detected. Please wait 5 minutes before trying again.",
        },
        { status: 429 },
      );
    }

    const createdLead = await prisma.lead.create({
      data: {
        listingId: lead.listingId,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        message: lead.message,
      },
      select: {
        id: true,
      },
    });
    let listingContext:
      | {
          title: string;
          agent: {
            email: string;
          } | null;
        }
      | null = null;

    if (lead.listingId) {
      listingContext = await prisma.listing.findUnique({
        where: {
          id: lead.listingId,
        },
        select: {
          title: true,
          agent: {
            select: {
              email: true,
            },
          },
        },
      });
    }

    await writeAuditLog({
      actorType: "SYSTEM",
      action: lead.listingId ? "LEAD_RECEIVED" : "SUPPORT_RECEIVED",
      entityType: "LEAD",
      entityId: createdLead.id,
      summary:
        lead.listingId && listingContext?.title
          ? `Listing enquiry received for "${listingContext.title}".`
          : lead.listingId
            ? `Listing enquiry received for listing ${lead.listingId}.`
            : "General enquiry received.",
      metadata: {
        leadType: lead.listingId ? "LISTING_ENQUIRY" : "GENERAL_ENQUIRY",
        listingId: lead.listingId,
      },
    });

    try {
      if (lead.listingId) {
        if (listingContext?.agent?.email) {
          const template = newLeadToAgent(
            listingContext.title,
            lead.listingId,
            lead.name,
            lead.phone,
            lead.email || undefined,
            lead.message,
          );
          await sendEmail({
            to: listingContext.agent.email,
            subject: template.subject,
            text: template.text,
          });
        }
      } else {
        const adminEmail = (process.env.EMAIL_ADMIN_TO || "").trim();
        if (adminEmail) {
          const template = newLeadToAdmin(
            lead.name,
            lead.phone,
            lead.email || undefined,
            lead.message,
          );
          await sendEmail({
            to: adminEmail,
            subject: template.subject,
            text: template.text,
          });
        }
      }
    } catch {
      console.error(
        `[email] failed event=lead_notification leadId=${createdLead.id}`,
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    logLeadFailure("unexpected_error", 500);
    return NextResponse.json(
      { ok: false, error: genericFailureError },
      { status: 500 },
    );
  }
}
