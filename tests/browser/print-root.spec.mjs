import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { contrast } from "../support/preview.mjs";

const { components } = JSON.parse(
  await readFile(new URL("../../catalog.json", import.meta.url), "utf8"),
);
const component = components.find((entry) => entry.export === "PrintRoot");

const pages = [
  { name: "A4", width: 794, height: 1123 },
  { name: "80mm", width: 302, height: 900 },
];

async function open(page, theme) {
  expect(component, "catalog entry for PrintRoot").toBeTruthy();
  await page.goto(
    "/?" +
      new URLSearchParams({
        component: "PrintRoot",
        theme,
      }),
  );
  await expect(
    page.locator('[data-mortar-preview="PrintRoot"] .m-print-root'),
  ).toHaveCount(2);
}

test("on screen the shell, toast and both regions stay in normal flow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "dark");
  const preview = page.locator('[data-mortar-preview="PrintRoot"]');
  await expect(preview.getByRole("link", { name: "Orders" })).toBeVisible();
  await expect(
    page.getByText("Order sent to the kitchen", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Kitchen copy")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Guest receipt" }),
  ).toBeVisible();
  const root = preview.locator('[data-print="true"]');
  await expect(root).toHaveCount(1);
  const box = await root.evaluate((el) => {
    const style = getComputedStyle(el);
    return { position: style.position, background: style.backgroundColor };
  });
  expect(box.position).toBe("static");
  expect(box.background).toBe("rgba(0, 0, 0, 0)");
});

for (const theme of ["light", "dark"])
  for (const size of pages)
    test(`print ${theme} ${size.name} shows only the active root on paper`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await open(page, theme);
      await page.emulateMedia({ media: "print" });

      await expect(page.getByRole("link", { name: "Orders" })).toBeHidden();
      await expect(
        page.getByText("Order sent to the kitchen", { exact: true }),
      ).toBeHidden();
      await expect(page.getByText("Kitchen copy")).toBeHidden();
      await expect(
        page.getByRole("heading", { name: "PrintRoot" }),
      ).toBeHidden();
      const receipt = page.getByRole("heading", { name: "Guest receipt" });
      await expect(receipt).toBeVisible();
      await expect(
        page.getByRole("rowheader", { name: "Roast chicken" }),
      ).toBeVisible();

      const root = page.locator(
        'body > [data-m-component="PrintRoot"][data-print="true"]',
      );
      await expect(root).toHaveCount(1);
      const colors = await root.evaluate((el) => {
        const style = getComputedStyle(el);
        const prose = el.querySelector(".m-prose p");
        return {
          background: style.backgroundColor,
          color: style.color,
          prose: prose ? getComputedStyle(prose).color : "",
          ink: style.getPropertyValue("--m-ink").trim(),
        };
      });
      const paper = colors.background.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      expect(paper, colors.background).toBeTruthy();
      for (const channel of paper.slice(1))
        expect(Number(channel)).toBeGreaterThan(240);
      expect(contrast(colors.color, colors.background)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrast(colors.prose, colors.background)).toBeGreaterThanOrEqual(
        4.5,
      );

      const clipped = await root.evaluate((el) => {
        const bounds = el.getBoundingClientRect();
        return [...el.querySelectorAll("th, td")].some((cell) => {
          const box = cell.getBoundingClientRect();
          return (
            cell.scrollWidth > cell.clientWidth + 1 ||
            box.right > bounds.right + 1 ||
            box.left < bounds.left - 1
          );
        });
      });
      expect(clipped).toBe(false);

      expect(await page.locator("style[data-m-print-page]").textContent()).toBe(
        "@page { size: 80mm; }",
      );
    });
