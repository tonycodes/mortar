import { test, expect } from "@playwright/test";
import { overflow } from "../support/preview.mjs";

// A notched phone: status bar / Dynamic Island above, home indicator below.
const TOP = 47;
const BOTTOM = 34;
const SIDE = 21;

const pad = (locator) =>
  locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      top: s.paddingTop,
      right: s.paddingRight,
      bottom: s.paddingBottom,
      left: s.paddingLeft,
      transition: s.transitionDuration,
    };
  });

async function simulateInsets(page, insets) {
  const client = await page.context().newCDPSession(page);
  let viaEnv = false;
  try {
    await client.send("Emulation.setSafeAreaInsetsOverride", { insets });
    viaEnv = await page.evaluate((expected) => {
      const probe = document.createElement("div");
      probe.style.paddingTop = "env(safe-area-inset-top, 0px)";
      document.body.appendChild(probe);
      const value = getComputedStyle(probe).paddingTop;
      probe.remove();
      return value === `${expected}px`;
    }, insets.top);
  } catch {
    viaEnv = false;
  }
  if (!viaEnv)
    await page.addStyleTag({
      content: `:root {
        --m-safe-top: ${insets.top}px;
        --m-safe-right: ${insets.right}px;
        --m-safe-bottom: ${insets.bottom}px;
        --m-safe-left: ${insets.left}px;
      }`,
    });
  return viaEnv;
}

async function openSafeArea(page, theme) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/?component=SafeArea&theme=${theme}`);
  const root = page.locator('[data-mortar-preview="SafeArea"]');
  await expect(root).toBeVisible();
  return root;
}

for (const theme of ["light", "dark"]) {
  test(`notched phone ${theme}: header and home bar clear the insets`, async ({
    page,
  }) => {
    const root = await openSafeArea(page, theme);
    await simulateInsets(page, {
      top: TOP,
      right: 0,
      bottom: BOTTOM,
      left: 0,
    });
    const header = root
      .locator('[data-m-component="SafeArea"]')
      .filter({ hasText: "Inbox" });
    const home = root
      .locator('[data-m-component="SafeArea"]')
      .filter({ hasText: "Home" });
    const headerPad = await pad(header);
    const homePad = await pad(home);
    expect(headerPad.top).toBe(`${TOP}px`);
    expect(homePad.bottom).toBe(`${BOTTOM}px`);
    const title = header.getByText("Inbox");
    const headerBox = await header.boundingBox();
    const titleBox = await title.boundingBox();
    expect(titleBox.y).toBeGreaterThanOrEqual(headerBox.y + TOP - 1);
    const token = theme === "dark" ? "rgb(245, 245, 247)" : "rgb(0, 0, 0)";
    expect(await title.evaluate((el) => getComputedStyle(el).color)).toBe(
      token,
    );
    expect(headerPad.transition).toBe("0s");
    await overflow(page);
  });
}

test("with no safe-area insets the utilities add no padding", async ({
  page,
}) => {
  const root = await openSafeArea(page, "light");
  await simulateInsets(page, { top: 0, right: 0, bottom: 0, left: 0 });
  const header = root
    .locator('[data-m-component="SafeArea"]')
    .filter({ hasText: "Inbox" });
  const home = root
    .locator('[data-m-component="SafeArea"]')
    .filter({ hasText: "Home" });
  const sides = root.locator(".m-safe-area-l.m-safe-area-r");
  expect(await pad(header)).toMatchObject({ top: "0px" });
  expect(await pad(home)).toMatchObject({ bottom: "0px" });
  expect(await pad(sides)).toMatchObject({ left: "0px", right: "0px" });
  await overflow(page);
});

test("side utilities pad the left and right insets without widening the page", async ({
  page,
}) => {
  const root = await openSafeArea(page, "light");
  await simulateInsets(page, {
    top: 0,
    right: SIDE,
    bottom: 0,
    left: SIDE,
  });
  const sides = root.locator(".m-safe-area-l.m-safe-area-r");
  expect(await pad(sides)).toMatchObject({
    left: `${SIDE}px`,
    right: `${SIDE}px`,
  });
  const phone = root.locator("[data-safe-demo='phone']");
  const box = await phone.evaluate((el) => ({
    scroll: el.scrollWidth,
    client: el.clientWidth,
  }));
  expect(box.scroll).toBeLessThanOrEqual(box.client + 1);
  await overflow(page);
});

test("reduced motion does not change safe-area padding", async ({ page }) => {
  const root = await openSafeArea(page, "light");
  await simulateInsets(page, {
    top: TOP,
    right: 0,
    bottom: BOTTOM,
    left: 0,
  });
  const header = root
    .locator('[data-m-component="SafeArea"]')
    .filter({ hasText: "Inbox" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await pad(header);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const full = await pad(header);
  expect(reduced.top).toBe(`${TOP}px`);
  expect(full.top).toBe(reduced.top);
  expect(full.transition).toBe("0s");
  expect(reduced.transition).toBe("0s");
});

test("a standalone sticky header clears the status bar only when installed", async ({
  page,
}) => {
  const root = await openSafeArea(page, "light");
  await simulateInsets(page, {
    top: TOP,
    right: 0,
    bottom: 0,
    left: 0,
  });
  const header = root
    .locator('[data-m-component="SafeArea"]')
    .filter({ hasText: "Inbox" });
  const standalone = root.locator(
    '[data-m-component="SafeArea"][data-standalone="true"]',
  );
  await expect(standalone).toBeVisible();
  // The always-on top utility still clears the inset in a browser tab.
  expect((await pad(header)).top).toBe(`${TOP}px`);
  const client = await page.context().newCDPSession(page);
  // Chromium accepts this feature and then ignores it: matchMedia stays false.
  // The media query is asserted in tests/safe-area.test.mjs.
  let emulated = false;
  try {
    await client.send("Emulation.setEmulatedMedia", {
      features: [{ name: "display-mode", value: "standalone" }],
    });
    emulated = await page.evaluate(
      () => matchMedia("(display-mode: standalone)").matches,
    );
  } catch {
    emulated = false;
  }
  if (emulated) {
    expect((await pad(standalone)).top).toBe(`${TOP}px`);
    await client.send("Emulation.setEmulatedMedia", {
      features: [{ name: "display-mode", value: "browser" }],
    });
  }
  expect(
    await page.evaluate(() => matchMedia("(display-mode: standalone)").matches),
  ).toBe(false);
  // In a browser tab the status bar sits outside the page, so the modifier
  // adds nothing. The media query itself is asserted in tests/safe-area.test.mjs.
  expect((await pad(standalone)).top).toBe("0px");
});

test("the bottom banner offset follows the safe-area token", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?component=Banner&theme=light");
  const banner = page.getByRole("region", { name: "Cookie notice" });
  await expect(banner).toBeVisible();
  expect(await banner.evaluate((el) => getComputedStyle(el).bottom)).toBe(
    "16px",
  );
  await simulateInsets(page, { top: 0, right: 0, bottom: BOTTOM, left: 0 });
  expect(await banner.evaluate((el) => getComputedStyle(el).bottom)).toBe(
    `${BOTTOM}px`,
  );
});

test("the playground opts into viewport-fit=cover so insets are reported", async ({
  page,
}) => {
  await page.goto("/?component=SafeArea&theme=light");
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    "content",
    /viewport-fit=cover/,
  );
});
