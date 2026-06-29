import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { chromium, expect, type Browser, type Page } from "@playwright/test";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

if (existsSync(".env.local")) {
  loadEnvFile?.(".env.local");
}

const npmExe = process.platform === "win32" ? "npm.cmd" : "npm";
const serverPort = Number.parseInt(
  process.env.VERIFY_LEAD_FORM_PORT || "3013",
  10,
);
const baseUrl = process.env.VERIFY_BASE_URL || `http://127.0.0.1:${serverPort}`;
const browserExecutablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toAbsoluteUrl(route: string) {
  return new URL(route, baseUrl).toString();
}

async function waitForHealth(serverProcess?: ChildProcess) {
  const timeoutMs = 60_000;
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (serverProcess && serverProcess.exitCode !== null) {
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

function startServerIfNeeded(): ChildProcess | undefined {
  if (process.env.VERIFY_BASE_URL) {
    return undefined;
  }

  const args = [
    "run",
    "start",
    "--",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(serverPort),
  ];

  return spawn(npmExe, args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: "inherit",
    shell: false,
    detached: process.platform !== "win32",
  });
}

async function stopServer(serverProcess: ChildProcess | undefined) {
  if (!serverProcess || serverProcess.exitCode !== null) {
    return;
  }

  await new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, 5_000);
    serverProcess.once("exit", () => {
      clearTimeout(timeout);
      resolve();
    });

    if (process.platform === "win32") {
      serverProcess.kill("SIGTERM");
      return;
    }

    if (typeof serverProcess.pid === "number") {
      try {
        process.kill(-serverProcess.pid, "SIGTERM");
      } catch {
        serverProcess.kill("SIGTERM");
      }
    }
  });
}

async function gotoStable(page: Page, route: string) {
  await page.goto(toAbsoluteUrl(route), { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle").catch(() => {});
}

async function getFirstListingHref(page: Page): Promise<string> {
  await gotoStable(page, "/for-sale");
  const href = await page
    .locator('a[href^="/listing/"]')
    .first()
    .getAttribute("href");

  if (!href) {
    throw new Error("No public listing link was available for form tests.");
  }

  return href;
}

function getVisibleEnquiryForm(page: Page) {
  return page
    .locator("form")
    .filter({ hasText: /Send an enquiry/i })
    .filter({ visible: true })
    .first();
}

async function fillVisibleEnquiryForm(
  page: Page,
  values: { name: string; phone: string; email?: string; message?: string },
) {
  const form = getVisibleEnquiryForm(page);
  await form.getByLabel("Name").fill(values.name);
  await form.getByLabel("Phone").fill(values.phone);
  await form.getByLabel("Email (optional)").fill(values.email || "");
  await form
    .getByLabel("Message")
    .fill(values.message || "Lead form verification message.");
  return form;
}

async function openListingPage(browser: Browser, listingHref: string) {
  const page = await browser.newPage({
    baseURL: baseUrl,
    viewport: { width: 1440, height: 900 },
  });
  await gotoStable(page, listingHref);
  return page;
}

async function verifySuccess(browser: Browser, listingHref: string) {
  const page = await openListingPage(browser, listingHref);
  let requestCount = 0;

  await page.route("**/api/leads", async (route) => {
    requestCount += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });

  const form = await fillVisibleEnquiryForm(page, {
    name: "Success QA",
    phone: "+27820000001",
    email: "qa@example.com",
  });
  await form.locator('button[type="submit"]').click();

  await expect(form.getByText("Enquiry sent successfully.")).toBeVisible();
  await expect(form.getByLabel("Name")).toHaveValue("");
  await expect(form.getByLabel("Phone")).toHaveValue("");
  await expect(form.getByLabel("Email (optional)")).toHaveValue("");
  await expect(form.getByLabel("Message")).toHaveValue("");
  expect(requestCount).toBe(1);

  await page.close();
}

async function verifyFailureResponse(browser: Browser, listingHref: string) {
  const page = await openListingPage(browser, listingHref);

  await page.route("**/api/leads", async (route) => {
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ ok: false, error: "QA server failure" }),
    });
  });

  const form = await fillVisibleEnquiryForm(page, {
    name: "Failure QA",
    phone: "+27820000002",
  });
  await form.locator('button[type="submit"]').click();

  await expect(form.getByText("QA server failure")).toBeVisible();
  await expect(form.getByLabel("Name")).toHaveValue("Failure QA");

  await page.close();
}

async function verifyNetworkFailure(browser: Browser, listingHref: string) {
  const page = await openListingPage(browser, listingHref);

  await page.route("**/api/leads", async (route) => {
    await route.abort("failed");
  });

  const form = await fillVisibleEnquiryForm(page, {
    name: "Network QA",
    phone: "+27820000003",
  });
  await form.locator('button[type="submit"]').click();

  await expect(
    form.getByText("Unable to submit enquiry right now."),
  ).toBeVisible();
  await expect(form.getByLabel("Name")).toHaveValue("Network QA");

  await page.close();
}

async function verifyPendingDuplicateGuard(
  browser: Browser,
  listingHref: string,
) {
  const page = await openListingPage(browser, listingHref);
  let requestCount = 0;
  let releaseResponse: (() => void) | undefined;
  const responseGate = new Promise<void>((resolve) => {
    releaseResponse = resolve;
  });

  await page.route("**/api/leads", async (route) => {
    requestCount += 1;
    await responseGate;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });

  const form = await fillVisibleEnquiryForm(page, {
    name: "Pending QA",
    phone: "+27820000004",
  });
  const submitButton = form.locator('button[type="submit"]');

  await submitButton.click();
  await expect(submitButton).toBeDisabled();
  await expect(submitButton).toHaveText("Sending...");
  await submitButton.click({ force: true });
  expect(requestCount).toBe(1);

  releaseResponse?.();
  await expect(form.getByText("Enquiry sent successfully.")).toBeVisible();
  expect(requestCount).toBe(1);

  await page.close();
}

async function main() {
  const serverProcess = startServerIfNeeded();
  let browser: Browser | null = null;

  try {
    await waitForHealth(serverProcess);
    browser = await chromium.launch({
      headless: true,
      executablePath: browserExecutablePath,
    });
    const page = await browser.newPage({ baseURL: baseUrl });
    const listingHref = await getFirstListingHref(page);
    await page.close();

    await verifySuccess(browser, listingHref);
    await verifyFailureResponse(browser, listingHref);
    await verifyNetworkFailure(browser, listingHref);
    await verifyPendingDuplicateGuard(browser, listingHref);

    console.log(
      JSON.stringify(
        {
          ok: true,
          baseUrl,
          listingHref,
          checks: [
            "success_state",
            "reset_after_success",
            "non_2xx_failure",
            "network_failure",
            "pending_duplicate_guard",
          ],
        },
        null,
        2,
      ),
    );
  } finally {
    await browser?.close();
    await stopServer(serverProcess);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
