import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

const { components } = JSON.parse(
  await readFile(new URL("../../catalog.json", import.meta.url), "utf8"),
);

test.skip(
  process.platform !== "linux",
  "Visual baselines are Linux-only; run on Linux or rely on CI.",
);

const pages = [
  { name: "A4", width: 794, height: 1123 },
  { name: "80mm", width: 302, height: 900 },
];

for (const theme of ["light", "dark"])
  for (const size of pages)
    test(`PrintRoot print ${theme} ${size.name}`, async ({ page }) => {
      const name = `print-root-${theme}-${size.name}.png`;
      // Accepted baselines are Linux images from CI. A local capture will not
      // match that rasteriser, so skip until the visual-candidates artifact
      // has been reviewed and committed.
      test.skip(
        !existsSync(new URL(`./baselines/linux/${name}`, import.meta.url)),
        "No accepted PrintRoot baseline yet. Propose one from the CI visual-candidates artifact.",
      );
      const component = components.find(
        (entry) => entry.export === "PrintRoot",
      );
      expect(component, "catalog entry for PrintRoot").toBeTruthy();
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto(
        "/?" +
          new URLSearchParams({
            component: "PrintRoot",
            theme,
          }),
      );
      await page.emulateMedia({ media: "print" });
      const root = page.locator(
        'body > [data-m-component="PrintRoot"][data-print="true"]',
      );
      await expect(root).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(root).toHaveScreenshot(name);
    });
