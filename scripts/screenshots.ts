import { spawn, type ChildProcess } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, expect, type Page } from "@playwright/test";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

loadEnvFile?.(".env.local");

const baseUrl = "http://localhost:3001";
const serverPort = 3001;
const guideAgentEmail = process.env.GUIDE_AGENT_EMAIL?.trim() || "";
const guideAgentPassword = process.env.GUIDE_AGENT_PASSWORD?.trim() || "";
const npmExe = process.platform === "win32" ? "npm.cmd" : "npm";
const repoRoot = process.cwd();
const screenshotDebug = process.env.SCREENSHOT_DEBUG === "1";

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

function assertOnBaseUrl(page: Page, route: string) {
  const currentUrl = page.url();
  if (!currentUrl.startsWith(baseUrl)) {
    throw new Error(
      `Unexpected URL after navigating to "${route}": ${currentUrl}. Expected prefix: ${baseUrl}`,
    );
  }
}

async function hideOverlays(page: Page) {
  await page.addStyleTag({
    content: `
      nextjs-portal,
      [data-nextjs-dialog],
      [data-nextjs-toast],
      #__next-build-watcher,
      #__next-dev-overlay,
      #__next-dev-tools,
      [id*="nextjs"][style*="position: fixed"][style*="bottom"][style*="left"],
      [class*="nextjs"][style*="position: fixed"][style*="bottom"][style*="left"],
      [style*="position: fixed"][style*="bottom"][style*="left"][id*="next"],
      [style*="position: fixed"][style*="bottom"][style*="left"][class*="next"] {
        display: none !important;
      }
    `,
  });
}

type OverlayDebugCandidate = {
  tagName: string;
  id: string;
  className: string;
  label: string;
  text: string;
  computedStyle: {
    position: string;
    zIndex: string;
    top: string;
    right: string;
    bottom: string;
    left: string;
    inset: string;
  };
  rect: {
    x: number;
    y: number;
    width: number;
    height: number;
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
};

async function logDebugOverlayCandidates(page: Page, route: string) {
  const candidates = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const result: OverlayDebugCandidate[] = [];

    for (const el of Array.from(document.querySelectorAll("*"))) {
      const style = window.getComputedStyle(el);
      if (style.position !== "fixed" && style.position !== "sticky") {
        continue;
      }

      const rect = el.getBoundingClientRect();
      if (style.display === "none" || style.visibility === "hidden") {
        continue;
      }
      if (Number.parseFloat(style.opacity || "1") === 0) {
        continue;
      }
      if (rect.width <= 0 || rect.height <= 0) {
        continue;
      }
      if (rect.width >= 260 || rect.height >= 120) {
        continue;
      }
      const nearTopOrBottom = rect.top <= 80 || rect.bottom >= vh - 80;
      const nearLeftOrRight = rect.left <= 80 || rect.right >= vw - 80;
      if (!(nearTopOrBottom && nearLeftOrRight)) {
        continue;
      }

      const rawClass =
        typeof (el as HTMLElement).className === "string"
          ? (el as HTMLElement).className
          : "";
      const labelText =
        (el as HTMLElement).getAttribute("aria-label") ||
        (el as HTMLElement).getAttribute("title") ||
        "";
      const normalizedLabel = labelText
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 120);
      const normalizedText = ((el as HTMLElement).textContent || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 120);

      result.push({
        tagName: el.tagName,
        id: (el as HTMLElement).id || "",
        className: rawClass.trim(),
        label: normalizedLabel,
        text: normalizedText,
        computedStyle: {
          position: style.position,
          zIndex: style.zIndex,
          top: style.top,
          right: style.right,
          bottom: style.bottom,
          left: style.left,
          inset: style.inset,
        },
        rect: {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          left: rect.left,
        },
      });
    }

    return result;
  });

  console.log(
    `[screenshots][debug] overlay candidates for ${route}: ${JSON.stringify(candidates, null, 2)}`,
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildFallbackGuideEmail(baseEmail: string): string {
  const [localPart, domainPart = "example.com"] = baseEmail
    .toLowerCase()
    .split("@");
  const safeLocalPart = (localPart || "guide").split("+")[0];
  return `${safeLocalPart}+guide-${Date.now()}@${domainPart}`;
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
        `Production server exited early with code ${serverProcess.exitCode}`,
      );
    }

    try {
      const response = await fetch(toAbsoluteUrl("/api/health"), {
        method: "GET",
        redirect: "follow",
      });
      if (response.ok) {
        return;
      }
    } catch {
      // Retry until timeout while server is starting.
    }

    await sleep(1_000);
  }

  throw new Error(`Timed out waiting for production server at ${baseUrl}`);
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

async function footerClip(page: Page) {
  const footer = page.locator("footer").last();
  await footer.waitFor({ state: "visible", timeout: 10_000 });
  await footer.scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);

  const [box, viewport, documentHeight] = await Promise.all([
    footer.boundingBox(),
    page.viewportSize(),
    page.evaluate(() =>
      Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight,
      ),
    ),
  ]);

  if (!box || !viewport) {
    return null;
  }

  const footerBottom = Math.ceil(box.y + box.height + 2);
  const height = Math.min(documentHeight, footerBottom);

  return {
    x: 0,
    y: 0,
    width: viewport.width,
    height,
  };
}

async function captureRoute(
  page: Page,
  outputDir: string,
  target: CaptureTarget,
) {
  await page.goto(toAbsoluteUrl(target.route), { waitUntil: "networkidle" });
  assertOnBaseUrl(page, target.route);
  if (screenshotDebug) {
    try {
      await logDebugOverlayCandidates(page, target.route);
    } catch (error) {
      console.warn(
        `[screenshots][debug] candidate scan failed for ${target.route}: ${(error as Error).message}`,
      );
    }
  } else {
    await hideOverlays(page);
  }

  const clip = await footerClip(page);
  if (!clip) {
    throw new Error(
      `Unable to determine footer clip area for route "${target.route}"`,
    );
  }

  const filePath = path.join(outputDir, `${target.slug}.png`);
  await page.screenshot({ path: filePath, clip });
  if (screenshotDebug) {
    const debugPath = path.join(outputDir, `${target.slug}-debug-overlay.png`);
    await page.screenshot({ path: debugPath, clip });
  }
  console.log(`[screenshots] saved ${filePath}`);
}

async function loginAgent(page: Page) {
  if (!guideAgentEmail || !guideAgentPassword) {
    throw new Error(
      "GUIDE_AGENT_EMAIL and GUIDE_AGENT_PASSWORD are required for authenticated screenshots.",
    );
  }

  const isProtectedAgentPath = (url: URL) => {
    const pathname = url.pathname;
    if (pathname === "/agent") {
      return true;
    }

    return (
      pathname.startsWith("/agent/") &&
      pathname !== "/agent/login" &&
      pathname !== "/agent/register"
    );
  };

  const loggedInMarker = page
    .locator('a[href^="/agent"]')
    .filter({ hasText: /Agent Portal|My Listings|Listings/i })
    .first();
  const waitForProtectedAgentRoute = () =>
    page.waitForFunction(
      () => {
        const pathname = window.location.pathname;
        if (pathname === "/agent") {
          return true;
        }

        return (
          pathname.startsWith("/agent/") &&
          pathname !== "/agent/login" &&
          pathname !== "/agent/register"
        );
      },
      { timeout: 30_000 },
    );

  await page.goto(toAbsoluteUrl("/agent/login"), { waitUntil: "networkidle" });
  assertOnBaseUrl(page, "/agent/login");

  if (isProtectedAgentPath(new URL(page.url()))) {
    return;
  }

  const submitButton = page.getByRole("button", { name: "Sign in" });
  await page
    .locator('input[name="csrfToken"]')
    .waitFor({ state: "attached", timeout: 20_000 });
  await expect(submitButton).toBeEnabled({ timeout: 20_000 });

  await page.getByLabel("Email").fill(guideAgentEmail);
  await page.getByLabel("Password").fill(guideAgentPassword);
  const waitForAgentRoute = waitForProtectedAgentRoute();
  const waitForLoggedInMarker = loggedInMarker.waitFor({
    timeout: 30_000,
  });
  const waitForInvalidCredentials = page
    .getByText("Invalid email or password.")
    .waitFor({ timeout: 30_000 })
    .then(() => "invalid_credentials" as const);
  const waitForCsrfError = page
    .getByText("Session check failed. Refresh and try again.")
    .waitFor({ timeout: 30_000 })
    .then(() => "csrf_failed" as const);

  await submitButton.click();
  const loginResult = await Promise.race([
    waitForAgentRoute,
    waitForLoggedInMarker,
    waitForInvalidCredentials,
    waitForCsrfError,
  ]);

  if (loginResult === "csrf_failed") {
    throw new Error("Guide login failed: CSRF token verification failed.");
  }

  if (loginResult === "invalid_credentials") {
    const fallbackEmail = buildFallbackGuideEmail(guideAgentEmail);

    await page.goto(toAbsoluteUrl("/agent/register"), {
      waitUntil: "networkidle",
    });
    assertOnBaseUrl(page, "/agent/register");
    await page
      .locator('input[name="csrfToken"]')
      .waitFor({ state: "attached", timeout: 20_000 });
    const registerButton = page.getByRole("button", { name: "Create account" });
    await expect(registerButton).toBeEnabled({ timeout: 20_000 });

    await page.locator('input[name="name"]').fill("Guide Agent");
    await page.locator('input[name="email"]').fill(fallbackEmail);
    await page.locator('input[name="phone"]').fill("+27 82 000 0000");
    await page.locator('input[name="agencyName"]').fill("Guide Realty");
    await page.locator('input[name="password"]').fill(guideAgentPassword);
    await page
      .locator('input[name="confirmPassword"]')
      .fill(guideAgentPassword);

    await registerButton.click();
    await Promise.race([
      waitForProtectedAgentRoute(),
      loggedInMarker.waitFor({ timeout: 30_000 }),
    ]);
  }

  if (!isProtectedAgentPath(new URL(page.url()))) {
    await waitForProtectedAgentRoute();
  }
}

async function main() {
  let browser: Awaited<ReturnType<typeof chromium.launch>> | null = null;
  let serverProcess: ChildProcess | null = null;

  try {
    serverProcess = await startProductionServer();

    const outputDir = path.join("docs", "guide-images", dateStamp());
    await mkdir(outputDir, { recursive: true });

    browser = await chromium.launch({ headless: true });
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

    console.log(`[screenshots] done -> ${path.resolve(outputDir)}`);
  } finally {
    if (browser) {
      await browser.close();
    }
    await stopProductionServer(serverProcess);
  }
}

void main().catch((error) => {
  console.error("[screenshots] failed", error);
  process.exitCode = 1;
});
