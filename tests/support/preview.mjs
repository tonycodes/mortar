import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { contrast as ratio } from "./color.mjs";
export async function mount(page, component, params = {}) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(
    "/?" +
      new URLSearchParams({
        component: component.export,
        theme: "light",
        ...params,
      }),
  );
  const root = page.locator(`[data-mortar-preview="${component.export}"]`);
  await assertPreview(root, component.testing.target);
  return { root, errors };
}
export async function assertPreview(root, target, timeout = 5000) {
  await expect(root).toBeVisible({ timeout });
  await expect(root.getByText(/Unknown (fixture|component)/)).toHaveCount(0, {
    timeout,
  });
  await expect(root.locator(target).first()).toBeVisible({ timeout });
}
const violations = (results) =>
  results.violations.map((v) => ({
    id: v.id,
    nodes: v.nodes.map((n) => n.target),
  }));
/**
 * WCAG 2.1 A/AA axe checks of the whole page. The whole-page pass already
 * covers the scoped region, so a passing page is scanned once. Only when it
 * finds violations does a scoped pass run, so the failure still says whether
 * the component itself or the page around it broke the rule.
 */
export async function accessibility(page, scope, { exclude = [] } = {}) {
  const build = () => {
    const builder = new AxeBuilder({ page }).withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21aa",
    ]);
    for (const selector of exclude) builder.exclude(selector);
    return builder;
  };
  const whole = violations(await build().analyze());
  if (whole.length && scope)
    expect(
      violations(await build().include(scope).analyze()),
      `axe violations inside ${scope}`,
    ).toEqual([]);
  expect(
    whole,
    scope ? `axe violations on the page around ${scope}` : "axe violations",
  ).toEqual([]);
}
/**
 * WCAG contrast ratio of two computed `rgb()`/`rgba()` colours (alpha
 * ignored). An unparseable colour, such as an empty string, scores 0.
 */
export function contrast(a, b) {
  try {
    return ratio(String(a), String(b));
  } catch {
    return 0;
  }
}
/** A colour token as its computed `rgb()` value inside `within` (default: body). */
export function tokenColor(page, token, within = page.locator("body")) {
  return within.evaluate((el, token) => {
    const probe = el.ownerDocument.createElement("span");
    probe.style.backgroundColor = `var(${token})`;
    el.appendChild(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  }, token);
}
export async function overflow(page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1);
}
export const openers = {
  Modal: "Open dialog",
  ConfirmDialog: "Delete project",
  SlideOver: "Add variable",
  CommandPalette: "Open command menu",
  SearchDialog: "Search docs",
  SearchTrigger: "Search docs",
  ProductQuickView: "Quick view",
};
export async function openOverlay(page, component, root) {
  const opener = root.getByRole("button", {
    name: openers[component.export],
    exact: !component.export.startsWith("Search"),
  });
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  // The portalled dialog root is the component's root (DESIGN.md, "Component
  // marker"); SearchTrigger's fixture opens a SearchDialog.
  await expect(dialog).toHaveAttribute(
    "data-m-component",
    component.export === "SearchTrigger" ? "SearchDialog" : component.export,
  );
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    expect(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
  }
  await accessibility(page, '[role="dialog"]');
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  // A separate pointer path also exercises the controlled open/close callbacks.
  await opener.click();
  await expect(dialog).toBeVisible();
  if (component.export === "ConfirmDialog") {
    // Description is already a slot here (Headless UI Description), separate
    // from Modal's. It must keep naming the dialog's accessible description.
    await expect(dialog).toHaveAccessibleDescription(
      "This removes the project, its deployments and environment variables.",
    );
    const confirm = dialog.getByRole("button", {
      name: "Delete project",
      exact: true,
    });
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel("Type Northwind to confirm").fill("Northwind");
    await expect(confirm).toBeEnabled();
    await confirm.click();
  } else await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
}
