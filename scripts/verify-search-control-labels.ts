import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { chromium, expect, type Page } from "@playwright/test";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

if (existsSync(".env.local")) {
  loadEnvFile?.(".env.local");
}

const npmExe = process.platform === "win32" ? "npm.cmd" : "npm";
const serverPort = Number.parseInt(
  process.env.VERIFY_SEARCH_LABELS_PORT || "3014",
  10,
);
const baseUrl =
  process.env.VERIFY_BASE_URL || `http://127.0.0.1:${serverPort}`;
const browserExecutablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;

type ViewportCase = {
  name: string;
  width: number;
  height: number;
};

const viewports: ViewportCase[] = [
  { name: "mobile-360", width: 360, height: 740 },
  { name: "mobile-430", width: 430, height: 932 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

const labelRoutes = [
  "/for-sale",
  "/to-rent",
  "/commercial/for-sale",
  "/for-sale/limpopo/vhembe/thulamela/thohoyandou",
];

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

async function assertNoDuplicateIds(page: Page, context: string) {
  const duplicateIds = await page.evaluate(() => {
    const counts = new Map<string, number>();
    document.querySelectorAll<HTMLElement>("[id]").forEach((element) => {
      const id = element.id.trim();
      if (id) {
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
    });

    return [...counts.entries()]
      .filter(([, count]) => count > 1)
      .map(([id, count]) => `${id} (${count})`);
  });

  expect(duplicateIds, `${context}: duplicate IDs`).toEqual([]);
}

async function assertRelevantControlsHaveLabels(page: Page, context: string) {
  const missingLabels = await page.evaluate(() => {
    const selectors = [
      'input[name="minPrice"]:not([type="hidden"])',
      'input[name="maxPrice"]:not([type="hidden"])',
      'select[name="sort"]',
    ];

    return selectors.flatMap((selector) =>
      [...document.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
        selector,
      )]
        .filter((control) => {
          if (control instanceof HTMLInputElement) {
            return control.type !== "hidden";
          }

          return true;
        })
        .filter((control) => {
          const explicitLabel = control.id
            ? document.querySelector(`label[for="${CSS.escape(control.id)}"]`)
            : null;
          return !explicitLabel && !control.closest("label");
        })
        .map((control) => `${control.tagName.toLowerCase()}[name="${control.name}"]`),
    );
  });

  expect(missingLabels, `${context}: missing labels`).toEqual([]);
}

async function assertNoHorizontalOverflow(page: Page, context: string) {
  const overflow = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));

  expect(
    overflow.scrollWidth,
    `${context}: document should not overflow horizontally`,
  ).toBeLessThanOrEqual(overflow.clientWidth + 1);
}

async function assertPrimaryAccessibleNames(page: Page, context: string) {
  await expect(
    page.getByRole("spinbutton", { name: "Minimum price", exact: true }).first(),
    `${context}: Minimum price accessible name`,
  ).toBeAttached();
  await expect(
    page.getByRole("spinbutton", { name: "Maximum price", exact: true }).first(),
    `${context}: Maximum price accessible name`,
  ).toBeAttached();
  await expect(
    page.getByRole("combobox", { name: "Sort results", exact: true }),
    `${context}: Sort results accessible name`,
  ).toBeAttached();
}

async function getFilterForm(page: Page, viewport: ViewportCase) {
  if (viewport.width >= 1024) {
    return page.locator("aside form").first();
  }

  const filtersPanel = page.locator("details").filter({ hasText: "Filters" }).first();
  await filtersPanel.locator("summary").click();
  return filtersPanel.locator("form").first();
}

async function exerciseFilterForm(
  page: Page,
  viewport: ViewportCase,
  route: string,
) {
  await gotoStable(page, route);
  const form = await getFilterForm(page, viewport);
  const minPrice = form.getByRole("spinbutton", {
    name: "Minimum price",
    exact: true,
  });
  const maxPrice = form.getByRole("spinbutton", {
    name: "Maximum price",
    exact: true,
  });

  await expect(minPrice).toBeVisible();
  await expect(maxPrice).toBeVisible();

  await minPrice.fill("200000");
  await maxPrice.fill("850000");
  await expect(minPrice).toHaveValue("200000");
  await expect(maxPrice).toHaveValue("850000");
  await form.getByRole("button", { name: "Apply filters" }).click();
  await page.waitForURL((url) => url.searchParams.get("minPrice") === "200000");

  const filteredUrl = new URL(page.url());
  expect(filteredUrl.pathname).toBe(route);
  expect(filteredUrl.searchParams.get("minPrice")).toBe("200000");
  expect(filteredUrl.searchParams.get("maxPrice")).toBe("850000");

  const sortSelect = page.getByRole("combobox", {
    name: "Sort results",
    exact: true,
  });
  await sortSelect.focus();
  await expect(sortSelect).toBeFocused();
  await sortSelect.selectOption("priceAsc");
  await page.getByRole("button", { name: "Sort", exact: true }).click();
  await page.waitForURL((url) => url.searchParams.get("sort") === "priceAsc");

  const sortedUrl = new URL(page.url());
  expect(sortedUrl.pathname).toBe(route);
  expect(sortedUrl.searchParams.get("minPrice")).toBe("200000");
  expect(sortedUrl.searchParams.get("maxPrice")).toBe("850000");
  expect(sortedUrl.searchParams.get("sort")).toBe("priceAsc");

  const resetForm = await getFilterForm(page, viewport);
  await resetForm.getByRole("link", { name: "Reset" }).click();
  await page.waitForURL((url) => url.pathname === route && !url.search);
}

async function validateRouteAtViewport(
  page: Page,
  route: string,
  viewport: ViewportCase,
) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await gotoStable(page, route);
  await getFilterForm(page, viewport);

  const context = `${route} @ ${viewport.name}`;
  await assertNoDuplicateIds(page, context);
  await assertRelevantControlsHaveLabels(page, context);
  await assertPrimaryAccessibleNames(page, context);
  await assertNoHorizontalOverflow(page, context);
}

async function main() {
  const serverProcess = startServerIfNeeded();
  await waitForHealth(serverProcess);

  const browser = await chromium.launch({
    executablePath: browserExecutablePath,
  });

  try {
    const page = await browser.newPage();

    for (const route of labelRoutes) {
      for (const viewport of viewports) {
        await validateRouteAtViewport(page, route, viewport);
      }
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await exerciseFilterForm(page, viewports[3], "/for-sale");

    await page.setViewportSize({ width: 360, height: 740 });
    await exerciseFilterForm(page, viewports[0], "/to-rent");

    await page.close();
    console.log(
      "Search control label verification passed for minimum price, maximum price, and result sorting.",
    );
  } finally {
    await browser.close();
    await stopServer(serverProcess);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
