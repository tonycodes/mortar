// Kanban (#321) visual references: the board's columns, cards, empty column,
// collapsed and expanded Done, keyboard focus, and the phone stack, in light
// and dark. Baselines are Linux images from the visual-candidates workflow.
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

const candidates = process.env.MORTAR_VISUAL_CANDIDATES === "1";

const scenes = [
  { name: "board", width: 1280, act: async () => {} },
  { name: "phone", width: 390, act: async () => {} },
  {
    name: "expanded",
    width: 1280,
    act: async (board) =>
      board.getByRole("button", { name: "Show Done" }).click(),
  },
  {
    name: "focus",
    width: 1280,
    act: async (board, page) => {
      await board
        .getByRole("button", { name: "Add search to GitDocs" })
        .focus();
      // A keyboard move, so the ring is the :focus-visible one.
      await page.keyboard.press("ArrowRight");
    },
  },
];

for (const theme of ["light", "dark"])
  for (const scene of scenes)
    test(`Kanban ${scene.name} ${theme}`, async ({ page }) => {
      const name = `kanban-${scene.name}-${theme}.png`;
      // Until a Linux candidate has been reviewed and committed there is no
      // reference to compare with; the candidates workflow still renders it.
      test.skip(
        !candidates &&
          !existsSync(new URL(`./baselines/linux/${name}`, import.meta.url)),
        "No accepted Kanban baseline yet. Propose one from the CI visual-candidates artifact.",
      );
      expect(
        components.find((entry) => entry.export === "Kanban"),
        "catalog entry for Kanban",
      ).toBeTruthy();
      await page.setViewportSize({ width: scene.width, height: 900 });
      await page.goto(
        "/?" + new URLSearchParams({ component: "Kanban", theme }),
      );
      const board = page
        .locator('[data-mortar-preview="Kanban"]')
        .getByRole("region", { name: "Agent board", exact: true });
      await expect(board).toBeVisible();
      await scene.act(board, page);
      await page.evaluate(() => document.fonts.ready);
      await expect(board).toHaveScreenshot(name);
    });
