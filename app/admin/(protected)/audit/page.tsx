import type { Metadata } from "next";
import { ActorType, type Prisma } from "@prisma/client";
import {
  uiButtonSecondaryClass,
  uiInputClass,
  uiSectionCardClass,
} from "@/components/ui";
import { prisma } from "@/lib/prisma";

type PageProps = {
  searchParams?:
    | Promise<Record<string, string | string[] | undefined>>
    | Record<string, string | string[] | undefined>;
};

export const metadata: Metadata = {
  title: "Audit Log | Admin",
  description: "Browse moderation and listing audit events.",
};

function getSingleSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function normalizeFilter(value: string | undefined, maxLength: number): string {
  if (!value) {
    return "";
  }

  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) {
    return "";
  }

  return normalized;
}

export default async function AdminAuditPage({ searchParams }: PageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const actionFilter = normalizeFilter(
    getSingleSearchParam(resolvedSearchParams.action),
    80,
  );
  const entityIdFilter = normalizeFilter(
    getSingleSearchParam(resolvedSearchParams.entityId),
    80,
  );
  const actorTypeParam = normalizeFilter(
    getSingleSearchParam(resolvedSearchParams.actorType),
    20,
  );
  const actorTypeFilter = Object.values(ActorType).includes(
    actorTypeParam as ActorType,
  )
    ? (actorTypeParam as ActorType)
    : "";

  const whereClause: Prisma.AuditLogWhereInput = {};
  if (actionFilter) {
    whereClause.action = actionFilter;
  }
  if (entityIdFilter) {
    whereClause.entityId = entityIdFilter;
  }
  if (actorTypeFilter) {
    whereClause.actorType = actorTypeFilter;
  }

  const logs = await prisma.auditLog.findMany({
    where: whereClause,
    orderBy: {
      createdAt: "desc",
    },
    take: 100,
  });

  return (
    <section className={`space-y-4 ${uiSectionCardClass}`}>
      <div className="space-y-1">
        <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
          Audit log
        </h2>
        <p className="text-sm text-[color:var(--muted-foreground)]">
          Showing the latest 100 entries.
        </p>
      </div>

      <form method="get" className="grid gap-2 md:grid-cols-4">
        <input
          name="action"
          defaultValue={actionFilter}
          placeholder="Action"
          maxLength={80}
          className={uiInputClass}
        />
        <input
          name="entityId"
          defaultValue={entityIdFilter}
          placeholder="Entity id"
          maxLength={80}
          className={uiInputClass}
        />
        <select
          name="actorType"
          defaultValue={actorTypeFilter}
          className={uiInputClass}
        >
          <option value="">All actors</option>
          {Object.values(ActorType).map((actorType) => (
            <option key={actorType} value={actorType}>
              {actorType}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className={uiButtonSecondaryClass}>
            Filter
          </button>
          <a href="/admin/audit" className={uiButtonSecondaryClass}>
            Reset
          </a>
        </div>
      </form>

      {logs.length < 1 ? (
        <p className="text-sm text-[color:var(--muted-foreground)]">
          No audit logs found.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead>
              <tr className="border-b border-[color:var(--border)] text-[color:var(--muted-foreground)]">
                <th className="px-2 py-2 font-medium">When</th>
                <th className="px-2 py-2 font-medium">Actor</th>
                <th className="px-2 py-2 font-medium">Action</th>
                <th className="px-2 py-2 font-medium">Entity</th>
                <th className="px-2 py-2 font-medium">Summary</th>
                <th className="px-2 py-2 font-medium">Metadata</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-[color:var(--border)] align-top"
                >
                  <td className="px-2 py-2">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-2 py-2">
                    <div>{log.actorType}</div>
                    {log.actorId ? (
                      <div className="text-xs text-[color:var(--muted-foreground)]">
                        {log.actorId}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-2 py-2">{log.action}</td>
                  <td className="px-2 py-2">
                    <div>{log.entityType}</div>
                    {log.entityId ? (
                      <div className="text-xs text-[color:var(--muted-foreground)]">
                        {log.entityId}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-2 py-2">{log.summary}</td>
                  <td className="px-2 py-2 text-xs text-[color:var(--muted-foreground)]">
                    {log.metadata ? JSON.stringify(log.metadata) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
