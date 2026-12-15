// Workbench visual references: the list beside the detail, the phone stack and
// the detail reached by a keyboard pick on a phone, in light and dark.
// Baselines are Linux images from the visual-candidates workflow.
import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";

test.skip(
  process.platform !== "linux",
  "Visual baselines are Linux-only; run on Linux or rely on CI.",
);

const candidates = process.env.MORTAR_VISUAL_CANDIDATES === "1";

const scenes = [
  { name: "wide", width: 1280 },
  { name: "phone", width: 390 },
  { name: "picked", width: 390, pick: true },
];

for (const theme of ["light", "dark"])
  for (const scene of scenes)
    test(`Workbench ${scene.name} ${theme}`, async ({ page }) => {
      const name = `workbench-${scene.name}-${theme}.png`;
      test.skip(
        !candidates &&
          !existsSync(new URL(`./baselines/linux/${name}`, import.meta.url)),
        "No accepted Workbench baseline yet. Propose one from the CI visual-candidates artifact.",
      );
      await page.setViewportSize({ width: scene.width, height: 900 });
      await page.goto(
        "/?" + new URLSearchParams({ component: "Workbench", theme }),
      );
      const bench = page
        .locator('[data-mortar-preview="Workbench"] .m-workbench')
        .first();
      await expect(bench).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (scene.pick) {
        await bench.getByRole("button", { name: /^Desk lamp/ }).focus();
        await page.keyboard.press("Enter");
        await expect(
          bench.getByRole("region", { name: "Desk lamp, wrong colour" }),
        ).toBeFocused();
        await expect(page).toHaveScreenshot(name);
      } else await expect(bench).toHaveScreenshot(name);
    });
