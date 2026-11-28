import { test, expect } from "@playwright/test";

// Section layouts render as described at desktop and phone widths, and the
// cards variant follows the brand's surface.
const box = (locator) => locator.evaluate((el) => el.getBoundingClientRect());

test("CallToAction inline puts the actions beside the copy, then wraps", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?component=CallToAction&theme=light");
  const band = page.locator('.m-cta[data-layout="inline"]');
  const copy = await box(band.locator(".m-cta-copy"));
  const actions = await box(band.locator("> .m-actions"));
  expect(actions.left).toBeGreaterThan(copy.right - 1);
  expect(actions.top).toBeLessThan(copy.bottom);
  await page.setViewportSize({ width: 390, height: 900 });
  const narrowCopy = await box(band.locator(".m-cta-copy"));
  const narrowActions = await box(band.locator("> .m-actions"));
  expect(narrowActions.top).toBeGreaterThanOrEqual(narrowCopy.bottom - 1);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("FeatureSection stacked centres the copy over a full-width preview", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?component=FeatureSection&theme=light");
  const section = page.locator('.m-feature-section[data-layout="stacked"]');
  const copy = section.locator("> div:first-child");
  const preview = section.locator(".m-feature-preview");
  expect(await copy.evaluate((el) => getComputedStyle(el).textAlign)).toBe(
    "center",
  );
  const [p, c] = await Promise.all([box(preview), box(copy)]);
  // The preview fills the section's content box.
  const content = await section.evaluate((el) => {
    const s = getComputedStyle(el);
    return (
      el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)
    );
  });
  expect(p.width).toBeGreaterThan(content - 2);
  expect(p.top).toBeGreaterThan(c.bottom - 1);
});

test("FeatureGrid cards follow the surface preset", async ({ page }) => {
  const card = '[data-variant="cards"] > .m-feature-grid > article';
  const read = () =>
    page
      .locator(card)
      .first()
      .evaluate((el) => {
        const s = getComputedStyle(el);
        return { border: s.borderTopColor, shadow: s.boxShadow };
      });
  await page.goto("/?component=FeatureGrid&theme=light");
  const bordered = await read();
  expect(bordered.border).not.toBe("rgba(0, 0, 0, 0)");
  expect(bordered.shadow).toBe("none");
  await page.goto("/?component=FeatureGrid&theme=light&surface=raised");
  expect((await read()).shadow).not.toBe("none");
  await page.goto("/?component=FeatureGrid&theme=light&surface=flat");
  expect((await read()).border).toBe("rgba(0, 0, 0, 0)");
});

test("Testimonial start reads from the start edge", async ({ page }) => {
  await page.goto("/?component=Testimonial&theme=light");
  const quote = page.locator('.m-testimonial[data-align="start"]');
  expect(await quote.evaluate((el) => getComputedStyle(el).textAlign)).toBe(
    "start",
  );
});
