import "server-only";

import { ActorType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type WriteAuditLogInput = {
  actorType: ActorType;
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: "LISTING" | "LEAD" | "AGENT";
  entityId?: string | null;
  summary: string;
  metadata?: Prisma.InputJsonValue;
  ip?: string | null;
};

const blockedMetadataKeys = new Set(["email", "phone", "message"]);

function sanitizeMetadataValue(
  value: unknown,
): Prisma.InputJsonValue | undefined {
  if (value === null) {
    return undefined;
  }
  if (value === undefined) {
    return undefined;
  }
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeMetadataValue(item))
      .filter((item): item is Prisma.InputJsonValue => item !== undefined);
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !blockedMetadataKeys.has(key.toLowerCase()))
      .map(([key, item]) => [key, sanitizeMetadataValue(item)] as const)
      .filter(([, item]) => item !== undefined);
    return Object.fromEntries(entries) as Prisma.InputJsonObject;
  }

  return undefined;
}

export async function writeAuditLog(input: WriteAuditLogInput): Promise<void> {
  try {
    const metadata = sanitizeMetadataValue(input.metadata);
    await prisma.auditLog.create({
      data: {
        actorType: input.actorType,
        actorId: input.actorId || null,
        actorEmail: input.actorEmail || null,
        action: input.action.trim().slice(0, 80),
        entityType: input.entityType,
        entityId: input.entityId || null,
        summary: input.summary.trim().slice(0, 300),
        metadata,
        ip: input.ip || null,
      },
    });
  } catch {
    console.error(
      `[audit] failed action=${input.action} entityType=${input.entityType} entityId=${input.entityId || "unknown"}`,
    );
  }
}
