const productionLikeValues = new Set([
  "prod",
  "production",
  "live",
]);

const explicitEnvironmentKeys = [
  "VERCEL_ENV",
  "APP_ENV",
  "ENVIRONMENT",
  "DEPLOY_ENV",
  "DATABASE_ENV",
] as const;

const localHosts = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "host.docker.internal",
]);

export type DatabaseTargetInfo = {
  protocol: string | null;
  host: string | null;
  isLocalHost: boolean;
};

export function getDatabaseTargetInfo(
  databaseUrl = process.env.DATABASE_URL ?? "",
): DatabaseTargetInfo {
  if (!databaseUrl) {
    return {
      protocol: null,
      host: null,
      isLocalHost: false,
    };
  }

  let host: string | null = null;
  let protocol: string | null = null;

  try {
    const parsed = new URL(databaseUrl);
    host = parsed.hostname || null;
    protocol = parsed.protocol.replace(/:$/, "");
  } catch {
    return {
      protocol: null,
      host: null,
      isLocalHost: false,
    };
  }

  return {
    protocol,
    host,
    isLocalHost: Boolean(host && localHosts.has(host)),
  };
}

export function getProductionClassifiers(
  env: Record<string, string | undefined> = process.env,
): string[] {
  return explicitEnvironmentKeys.flatMap((key) => {
    const rawValue = env[key];
    const value = rawValue?.trim().toLowerCase();
    if (!value || !productionLikeValues.has(value)) {
      return [];
    }

    return [`${key}=${rawValue}`];
  });
}

export function assertDestructiveSeedAllowed(
  env: Record<string, string | undefined> = process.env,
): void {
  const productionClassifiers = getProductionClassifiers(env);
  if (productionClassifiers.length > 0) {
    throw new Error(
      `Destructive Prisma seed refused because the environment is production-classified (${productionClassifiers.join(", ")}).`,
    );
  }

  const target = getDatabaseTargetInfo(env.DATABASE_URL);
  const nonLocalOverride =
    env.ALLOW_NON_LOCAL_DESTRUCTIVE_SEED === "ALLOW_NON_LOCAL_DESTRUCTIVE_SEED";
  if (!target.isLocalHost && !nonLocalOverride) {
    const hostLabel = target.host ?? "unknown-host";
    throw new Error(
      `Destructive Prisma seed refused for non-local database host "${hostLabel}". Set ALLOW_NON_LOCAL_DESTRUCTIVE_SEED=ALLOW_NON_LOCAL_DESTRUCTIVE_SEED only for an explicitly authorised exceptional reset.`,
    );
  }
}

export function assertPreviewRefreshEnvironmentAllowed(
  env: Record<string, string | undefined> = process.env,
): void {
  const productionClassifiers = getProductionClassifiers(env);
  if (productionClassifiers.length > 0) {
    throw new Error(
      `Preview refresh refused because the environment is production-classified (${productionClassifiers.join(", ")}).`,
    );
  }
}

export function assertPreviewRefreshApplyAllowed(
  env: Record<string, string | undefined> = process.env,
): void {
  assertPreviewRefreshEnvironmentAllowed(env);
  if (
    env.PRISMA_PREVIEW_REFRESH_CONFIRM !== "REFRESH_VHEMBE_PREVIEW_SYNTHETIC_DATA"
  ) {
    throw new Error(
      "Preview refresh apply refused. Set PRISMA_PREVIEW_REFRESH_CONFIRM=REFRESH_VHEMBE_PREVIEW_SYNTHETIC_DATA and pass --apply to proceed.",
    );
  }
}
