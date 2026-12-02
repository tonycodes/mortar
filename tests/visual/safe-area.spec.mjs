import { existsSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { mount } from "../support/preview.mjs";

const { components } = JSON.parse(
  await readFile(new URL("../../catalog.json", import.meta.url), "utf8"),
);
const component = components.find((c) => c.export === "SafeArea");

test.skip(
  process.platform !== "linux",
  "Visual baselines are Linux-only; run on Linux or rely on CI.",
);

// Notched-phone viewport, light and dark. Safe-area utilities add no motion,
// so the suite's reduced-motion setting does not change this capture.
for (const theme of ["light", "dark"])
  test(`safe area ${theme} notched phone`, async ({ page }, testInfo) => {
    const name = `safe-area-${theme}.png`;
    // Required CI compares accepted images and never writes them. Until a
    // reviewed candidate is copied into tests/visual/baselines, skip rather
    // than fail on a missing snapshot. The candidates workflow updates
    // snapshots, so it still renders a proposal.
    test.skip(
      testInfo.config.updateSnapshots === "none" &&
        !existsSync(
          new URL(`./baselines/${process.platform}/${name}`, import.meta.url),
        ),
      "No accepted Linux baseline yet. Review mortar-visual-candidates-<sha> from the Visual baseline candidates workflow, then copy the image into tests/visual/baselines/linux.",
    );
    await page.setViewportSize({ width: 390, height: 844 });
    const { root, errors } = await mount(page, component, { theme });
    await page.addStyleTag({
      content:
        ":root { --m-safe-top: 47px; --m-safe-right: 0px; --m-safe-bottom: 34px; --m-safe-left: 0px; }",
    });
    await page.evaluate(() => document.fonts.ready);
    await expect(root).toHaveScreenshot(name);
    expect(errors).toEqual([]);
  });
