import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, type Page } from "@playwright/test";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

loadEnvFile?.(".env.local");

const baseUrl = process.env.GUIDE_BASE_URL?.trim() || "http://localhost:3000";
const guideAgentEmail = process.env.GUIDE_AGENT_EMAIL?.trim() || "";
const guideAgentPassword = process.env.GUIDE_AGENT_PASSWORD?.trim() || "";

type CaptureTarget = {
  slug: string;
  route: string;
};

function dateStamp() {
  return new Date().toISOString().slice(0, 10);
}

function toAbsoluteUrl(route: string) {
  return new URL(route, baseUrl).toString();
}

async function ensureSiteRunning() {
  try {
    const response = await fetch(toAbsoluteUrl("/api/health"), {
      method: "GET",
      redirect: "follow",
    });
    if (!response.ok) {
      throw new Error(`Healthcheck failed: ${response.status}`);
    }
  } catch (error) {
    throw new Error(
      `Unable to reach ${baseUrl}. Start the app with "npm run dev" in another terminal. ${(error as Error).message}`,
    );
  }
}

async function captureRoute(
  page: Page,
  outputDir: string,
  target: CaptureTarget,
) {
  await page.goto(toAbsoluteUrl(target.route), { waitUntil: "networkidle" });
  const filePath = path.join(outputDir, `${target.slug}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  console.log(`[screenshots] saved ${filePath}`);
}

async function loginAgent(page: Page) {
  if (!guideAgentEmail || !guideAgentPassword) {
    throw new Error(
      "GUIDE_AGENT_EMAIL and GUIDE_AGENT_PASSWORD are required for authenticated screenshots.",
    );
  }

  await page.goto(toAbsoluteUrl("/agent/login"), { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill(guideAgentEmail);
  await page.getByLabel("Password").fill(guideAgentPassword);
  await page.waitForFunction(() => {
    const submitButton = document.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    if (!submitButton) {
      return false;
    }
    return !submitButton.disabled;
  });

  await Promise.all([
    page.waitForURL("**/agent", { timeout: 20_000 }),
    page.getByRole("button", { name: "Sign in" }).click(),
  ]);
}

async function main() {
  await ensureSiteRunning();

  const outputDir = path.join("docs", "guide-images", dateStamp());
  await mkdir(outputDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1024 },
  });
  const page = await context.newPage();

  const publicTargets: CaptureTarget[] = [
    { slug: "01-home", route: "/" },
    { slug: "02-for-sale", route: "/for-sale" },
    { slug: "03-to-rent", route: "/to-rent" },
    { slug: "04-commercial-for-sale", route: "/commercial/for-sale" },
    { slug: "05-areas", route: "/areas" },
    { slug: "06-developments", route: "/developments" },
    { slug: "07-estate-agents", route: "/estate-agents" },
    { slug: "08-contact", route: "/contact" },
    { slug: "09-agent-login", route: "/agent/login" },
    { slug: "10-agent-register", route: "/agent/register" },
    { slug: "11-agent-subscription-public", route: "/agent/subscription" },
  ];

  for (const target of publicTargets) {
    await captureRoute(page, outputDir, target);
  }

  await loginAgent(page);

  const agentTargets: CaptureTarget[] = [
    { slug: "12-agent-dashboard", route: "/agent" },
    { slug: "13-agent-listings", route: "/agent/listings" },
    { slug: "14-agent-listings-new", route: "/agent/listings/new" },
    { slug: "15-agent-subscription", route: "/agent/subscription" },
  ];

  for (const target of agentTargets) {
    await captureRoute(page, outputDir, target);
  }

  await browser.close();
  console.log(`[screenshots] done -> ${path.resolve(outputDir)}`);
}

void main().catch((error) => {
  console.error("[screenshots] failed", error);
  process.exitCode = 1;
});
