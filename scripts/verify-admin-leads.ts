import { randomUUID } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import {
  ActorType,
  ListingCategory,
  ListingStatus,
  PrismaClient,
  SaleType,
} from "@prisma/client";
import { chromium, expect, type Locator, type Page } from "@playwright/test";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;
const require = createRequire(import.meta.url);
type SqliteDatabase = {
  exec(sql: string): void;
  close(): void;
};
const { DatabaseSync } = require("node:sqlite") as {
  DatabaseSync: new (path: string) => SqliteDatabase;
};

if (existsSync(path.join(process.cwd(), ".env.local"))) {
  loadEnvFile?.(".env.local");
}

const defaultVerificationAdminPassword = "verify-admin-password";
const defaultVerificationDatabaseUrl = "file:./verify-admin-leads.db";
const defaultVerificationAdminCookieSigningKey =
  "verify-admin-cookie-signing-key";
const usingEphemeralDatabase = !process.env.DATABASE_URL?.trim();

if (!process.env.ADMIN_PASSWORD?.trim()) {
  process.env.ADMIN_PASSWORD = defaultVerificationAdminPassword;
}

if (!process.env.ADMIN_COOKIE_SIGNING_KEY?.trim()) {
  process.env.ADMIN_COOKIE_SIGNING_KEY =
    defaultVerificationAdminCookieSigningKey;
}

if (usingEphemeralDatabase) {
  process.env.DATABASE_URL = defaultVerificationDatabaseUrl;
}

const baseUrl = "http://127.0.0.1:3012";
const serverPort = 3012;
const npmExe = process.platform === "win32" ? "npm.cmd" : "npm";
const repoRoot = process.cwd();
const adminPassword = process.env.ADMIN_PASSWORD?.trim() || "";
const verificationArtifactsDir = path.join(
  "coverage",
  "playwright",
  "admin-leads-live",
);
let prisma: PrismaClient | null = null;

function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
  }

  return prisma;
}

type VerificationFixtureIds = {
  locationId: string;
  agentId: string;
  listingId: string;
  leadIds: string[];
};

type VerificationFixtures = {
  ids: VerificationFixtureIds;
  listingTitle: string;
  newLeadName: string;
  actionedLeadName: string;
  resolvedLeadName: string;
  staleLeadName: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toAbsoluteUrl(route: string) {
  return new URL(route, baseUrl).toString();
}

async function runNpmCommand(args: string[], label: string) {
  await new Promise<void>((resolve, reject) => {
    const child =
      process.platform === "win32"
        ? spawn("cmd.exe", ["/c", "npm", ...args], {
            stdio: "inherit",
            env: process.env,
            shell: false,
            cwd: repoRoot,
          })
        : spawn(npmExe, args, {
            stdio: "inherit",
            env: process.env,
            shell: false,
            cwd: repoRoot,
          });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${label} failed with exit code ${code ?? "unknown"}`));
    });
  });
}

async function waitForHealth(serverProcess: ChildProcess) {
  const timeoutMs = 60_000;
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (serverProcess.exitCode !== null) {
      throw new Error(
        `Verification server exited early with code ${serverProcess.exitCode}.`,
      );
    }

    try {
      const response = await fetch(toAbsoluteUrl("/api/health"));
      if (response.ok) {
        return;
      }
    } catch {
      // Retry while the server starts.
    }

    await sleep(1_000);
  }

  throw new Error(`Timed out waiting for verification server at ${baseUrl}`);
}

async function startProductionServer() {
  await runNpmCommand(["run", "build"], "npm run build");

  const startArgs = ["run", "start", "--", "-p", String(serverPort)];
  const serverProcess =
    process.platform === "win32"
      ? spawn("cmd.exe", ["/c", "npm", ...startArgs], {
          stdio: "inherit",
          env: process.env,
          shell: false,
          cwd: repoRoot,
        })
      : spawn(npmExe, startArgs, {
          stdio: "inherit",
          env: process.env,
          shell: false,
          cwd: repoRoot,
        });

  await waitForHealth(serverProcess);
  return serverProcess;
}

async function ensureVerificationDatabaseReady() {
  if (!usingEphemeralDatabase) {
    return;
  }

  const databasePath = path.join(repoRoot, "prisma", "verify-admin-leads.db");
  const database = new DatabaseSync(databasePath);

  try {
    database.exec(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS "Location" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "province" TEXT NOT NULL,
        "district" TEXT NOT NULL,
        "localMunicipality" TEXT,
        "town" TEXT NOT NULL,
        "area" TEXT NOT NULL,
        "subArea" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS "Agent" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "phone" TEXT NOT NULL,
        "email" TEXT NOT NULL,
        "agencyName" TEXT NOT NULL,
        "avatarUrl" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE UNIQUE INDEX IF NOT EXISTS "Agent_email_key" ON "Agent"("email");

      CREATE TABLE IF NOT EXISTS "Listing" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "price" INTEGER NOT NULL,
        "saleType" TEXT NOT NULL,
        "category" TEXT NOT NULL,
        "propertyType" TEXT NOT NULL,
        "bedrooms" INTEGER,
        "bathrooms" INTEGER,
        "parking" INTEGER,
        "erfSize" INTEGER,
        "floorSize" INTEGER,
        "addressText" TEXT NOT NULL,
        "lat" REAL,
        "lng" REAL,
        "images" TEXT NOT NULL,
        "featured" BOOLEAN NOT NULL DEFAULT false,
        "publishedAt" DATETIME,
        "status" TEXT NOT NULL DEFAULT 'ACTIVE',
        "reviewNote" TEXT,
        "reviewedAt" DATETIME,
        "reviewedBy" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL,
        "locationId" TEXT NOT NULL,
        "agentId" TEXT NOT NULL,
        CONSTRAINT "Listing_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "Listing_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
      );

      CREATE TABLE IF NOT EXISTS "Lead" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "listingId" TEXT,
        "name" TEXT NOT NULL,
        "phone" TEXT NOT NULL,
        "email" TEXT,
        "message" TEXT NOT NULL,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "Lead_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
      );

      CREATE TABLE IF NOT EXISTS "AuditLog" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "actorType" TEXT NOT NULL,
        "actorId" TEXT,
        "actorEmail" TEXT,
        "action" TEXT NOT NULL,
        "entityType" TEXT NOT NULL,
        "entityId" TEXT,
        "summary" TEXT NOT NULL,
        "metadata" TEXT,
        "ip" TEXT
      );

      CREATE INDEX IF NOT EXISTS "Lead_listingId_createdAt_idx" ON "Lead"("listingId", "createdAt");
      CREATE INDEX IF NOT EXISTS "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");
      CREATE INDEX IF NOT EXISTS "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");
    `);
  } finally {
    database.close();
  }
}

async function stopProductionServer(serverProcess: ChildProcess | null) {
  if (!serverProcess || serverProcess.exitCode !== null) {
    return;
  }

  if (process.platform === "win32" && serverProcess.pid) {
    await new Promise<void>((resolve) => {
      const killer = spawn(
        "taskkill",
        ["/pid", String(serverProcess.pid), "/t", "/f"],
        { stdio: "ignore" },
      );

      killer.on("error", () => resolve());
      killer.on("exit", () => resolve());
    });
    return;
  }

  serverProcess.kill("SIGTERM");
}

function formatVerificationDate(offsetMs: number): Date {
  return new Date(Date.now() - offsetMs);
}

async function createVerificationFixtures(): Promise<VerificationFixtures> {
  const prismaClient = getPrismaClient();
  const runId = randomUUID().slice(0, 8);
  const location = await prismaClient.location.create({
    data: {
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality: "Thulamela",
      town: `Verify Town ${runId}`,
      area: "Verify Area",
      subArea: `Run ${runId}`,
    },
    select: {
      id: true,
    },
  });

  const agent = await prismaClient.agent.create({
    data: {
      name: `Verify Agent ${runId}`,
      phone: "+27825550001",
      email: `verify-agent-${runId}@example.com`,
      agencyName: "Verify Realty",
    },
    select: {
      id: true,
    },
  });

  const listingTitle = `Playwright Verify Listing ${runId}`;
  const listing = await prismaClient.listing.create({
    data: {
      title: listingTitle,
      description: "Playwright verification listing for admin lead inbox checks.",
      price: 1250000,
      saleType: SaleType.FOR_SALE,
      category: ListingCategory.RESIDENTIAL,
      propertyType: "House",
      addressText: `Verification Street ${runId}`,
      images: [],
      featured: false,
      publishedAt: new Date(),
      status: ListingStatus.ACTIVE,
      locationId: location.id,
      agentId: agent.id,
    },
    select: {
      id: true,
    },
  });

  const newLeadCreatedAt = formatVerificationDate(30 * 60 * 1000);
  const actionedLeadCreatedAt = formatVerificationDate(3 * 60 * 60 * 1000);
  const actionedAt = formatVerificationDate(45 * 60 * 1000);
  const resolvedLeadCreatedAt = formatVerificationDate(4 * 60 * 60 * 1000);
  const resolvedAt = formatVerificationDate(15 * 60 * 1000);
  const staleLeadCreatedAt = formatVerificationDate(26 * 60 * 60 * 1000);

  const newLeadName = `PW New Lead ${runId}`;
  const actionedLeadName = `PW Actioned Lead ${runId}`;
  const resolvedLeadName = `PW Resolved Lead ${runId}`;
  const staleLeadName = `PW Stale Lead ${runId}`;

  const newLead = await prismaClient.lead.create({
    data: {
      listingId: listing.id,
      name: newLeadName,
      phone: "+27825550011",
      email: `verify-new-${runId}@example.com`,
      message: "Verification lead that should render as new.",
      createdAt: newLeadCreatedAt,
    },
    select: {
      id: true,
    },
  });

  const actionedLead = await prismaClient.lead.create({
    data: {
      listingId: listing.id,
      name: actionedLeadName,
      phone: "+27825550012",
      email: `verify-actioned-${runId}@example.com`,
      message: "Verification lead that should render as actioned.",
      createdAt: actionedLeadCreatedAt,
    },
    select: {
      id: true,
    },
  });

  const resolvedLead = await prismaClient.lead.create({
    data: {
      name: resolvedLeadName,
      phone: "+27825550013",
      email: `verify-resolved-${runId}@example.com`,
      message: "Verification support enquiry that should render as resolved.",
      createdAt: resolvedLeadCreatedAt,
    },
    select: {
      id: true,
    },
  });

  const staleLead = await prismaClient.lead.create({
    data: {
      name: staleLeadName,
      phone: "+27825550014",
      email: `verify-stale-${runId}@example.com`,
      message: "Verification support enquiry that should render as stale.",
      createdAt: staleLeadCreatedAt,
    },
    select: {
      id: true,
    },
  });

  await prismaClient.auditLog.createMany({
    data: [
      {
        actorType: ActorType.SYSTEM,
        action: "LEAD_RECEIVED",
        entityType: "LEAD",
        entityId: newLead.id,
        summary: `Playwright received listing enquiry for "${listingTitle}".`,
        createdAt: newLeadCreatedAt,
      },
      {
        actorType: ActorType.SYSTEM,
        action: "LEAD_RECEIVED",
        entityType: "LEAD",
        entityId: actionedLead.id,
        summary: `Playwright received listing enquiry for "${listingTitle}".`,
        createdAt: actionedLeadCreatedAt,
      },
      {
        actorType: ActorType.ADMIN,
        actorId: `verify-admin-${runId}`,
        action: "LEAD_ACTIONED",
        entityType: "LEAD",
        entityId: actionedLead.id,
        summary: `Playwright marked listing enquiry for "${listingTitle}" as actioned.`,
        createdAt: actionedAt,
      },
      {
        actorType: ActorType.SYSTEM,
        action: "SUPPORT_RECEIVED",
        entityType: "LEAD",
        entityId: resolvedLead.id,
        summary: "Playwright received support enquiry.",
        createdAt: resolvedLeadCreatedAt,
      },
      {
        actorType: ActorType.ADMIN,
        actorId: `verify-admin-${runId}`,
        action: "SUPPORT_RESOLVED",
        entityType: "LEAD",
        entityId: resolvedLead.id,
        summary: "Playwright resolved support enquiry.",
        createdAt: resolvedAt,
      },
      {
        actorType: ActorType.SYSTEM,
        action: "SUPPORT_RECEIVED",
        entityType: "LEAD",
        entityId: staleLead.id,
        summary: "Playwright received stale support enquiry.",
        createdAt: staleLeadCreatedAt,
      },
    ],
  });

  return {
    ids: {
      locationId: location.id,
      agentId: agent.id,
      listingId: listing.id,
      leadIds: [newLead.id, actionedLead.id, resolvedLead.id, staleLead.id],
    },
    listingTitle,
    newLeadName,
    actionedLeadName,
    resolvedLeadName,
    staleLeadName,
  };
}

async function cleanupVerificationFixtures(
  fixtureIds: VerificationFixtureIds | null,
): Promise<void> {
  if (!fixtureIds) {
    return;
  }

  const prismaClient = getPrismaClient();

  await prismaClient.auditLog.deleteMany({
    where: {
      entityType: "LEAD",
      entityId: {
        in: fixtureIds.leadIds,
      },
    },
  });

  await prismaClient.lead.deleteMany({
    where: {
      id: {
        in: fixtureIds.leadIds,
      },
    },
  });

  await prismaClient.listing.deleteMany({
    where: {
      id: fixtureIds.listingId,
    },
  });

  await prismaClient.agent.deleteMany({
    where: {
      id: fixtureIds.agentId,
    },
  });

  await prismaClient.location.deleteMany({
    where: {
      id: fixtureIds.locationId,
    },
  });
}

async function loginAdmin(page: Page) {
  if (!adminPassword) {
    throw new Error("ADMIN_PASSWORD must be set in .env.local for verification.");
  }

  await page.goto(toAbsoluteUrl("/admin/login"), { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: "Admin Login" }),
  ).toBeVisible();
  await page.getByLabel("Admin password").fill(adminPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/admin\/listings$/, { timeout: 30_000 });
}

async function verifyLeadRow(params: {
  row: Locator;
  status: string;
  ownerText?: RegExp;
  lastAction: string;
  lastActionBy: RegExp;
  agingState: "Active" | "Stale";
}) {
  await expect(params.row).toContainText(params.status);
  await expect(params.row).toContainText(params.lastAction);
  await expect(params.row).toContainText(params.agingState);
  await expect(params.row).toContainText(/Received (just now|\d+[mhdw] ago)/);
  await expect(params.row).toContainText(/Last action (just now|\d+[mhdw] ago)/);

  if (params.ownerText) {
    await expect(params.row).toContainText(params.ownerText);
  }

  await expect(params.row).toContainText(params.lastActionBy);
}

async function main() {
  let browser: Awaited<ReturnType<typeof chromium.launch>> | null = null;
  let serverProcess: ChildProcess | null = null;
  let fixtureIds: VerificationFixtureIds | null = null;

  try {
    await ensureVerificationDatabaseReady();

    serverProcess = await startProductionServer();

    const fixtures = await createVerificationFixtures();
    fixtureIds = fixtures.ids;

    const artifactDir = path.join(
      verificationArtifactsDir,
      new Date().toISOString().replace(/[:.]/g, "-"),
    );
    await mkdir(artifactDir, { recursive: true });

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1600, height: 1200 },
    });
    await context.tracing.start({ screenshots: true, snapshots: true });
    const page = await context.newPage();

    await loginAdmin(page);
    await page.goto(toAbsoluteUrl("/admin/leads"), { waitUntil: "networkidle" });

    await expect(
      page.getByRole("heading", { name: "Lead inbox" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        /Use this inbox as the operational fallback during private beta/i,
      ),
    ).toBeVisible();

    const newLeadRow = page.locator("tbody tr", {
      hasText: fixtures.newLeadName,
    });
    const actionedLeadRow = page.locator("tbody tr", {
      hasText: fixtures.actionedLeadName,
    });
    const resolvedLeadRow = page.locator("tbody tr", {
      hasText: fixtures.resolvedLeadName,
    });
    const staleLeadRow = page.locator("tbody tr", {
      hasText: fixtures.staleLeadName,
    });

    await expect(newLeadRow).toContainText(fixtures.listingTitle);
    await verifyLeadRow({
      row: newLeadRow,
      status: "New lead",
      ownerText: /Unassigned/,
      lastAction: "Received",
      lastActionBy: /By System/,
      agingState: "Active",
    });

    await verifyLeadRow({
      row: actionedLeadRow,
      status: "Actioned",
      ownerText: /Admin session/,
      lastAction: "Marked actioned",
      lastActionBy: /By Admin session/,
      agingState: "Active",
    });

    await verifyLeadRow({
      row: resolvedLeadRow,
      status: "Resolved",
      ownerText: /Admin session/,
      lastAction: "Marked resolved",
      lastActionBy: /By Admin session/,
      agingState: "Active",
    });

    await verifyLeadRow({
      row: staleLeadRow,
      status: "Open support",
      ownerText: /Unassigned/,
      lastAction: "Received",
      lastActionBy: /By System/,
      agingState: "Stale",
    });
    await expect(staleLeadRow).toHaveClass(/bg-amber-500\/5/);

    const screenshotPath = path.join(artifactDir, "admin-leads-live.png");
    await page.screenshot({ path: screenshotPath, fullPage: true });

    const tracePath = path.join(artifactDir, "admin-leads-live-trace.zip");
    await context.tracing.stop({ path: tracePath });
    await context.close();

    console.log(`[verify:admin-leads] screenshot -> ${path.resolve(screenshotPath)}`);
    console.log(`[verify:admin-leads] trace -> ${path.resolve(tracePath)}`);
  } finally {
    await cleanupVerificationFixtures(fixtureIds);
    if (browser) {
      await browser.close();
    }
    await stopProductionServer(serverProcess);
    if (prisma) {
      await prisma.$disconnect();
    }
    if (usingEphemeralDatabase) {
      await rm(path.join(repoRoot, "prisma", "verify-admin-leads.db"), {
        force: true,
      });
      await rm(path.join(repoRoot, "prisma", "verify-admin-leads.db-journal"), {
        force: true,
      });
    }
  }
}

void main().catch((error) => {
  console.error("[verify:admin-leads] failed", error);
  process.exitCode = 1;
});
