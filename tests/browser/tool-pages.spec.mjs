import { test, expect } from "@playwright/test";
import { accessibility, overflow } from "../support/preview.mjs";
import { channels, mixOklab } from "../support/color.mjs";

// The playground's email preview (?page=email).
async function open(page, query) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(`/?${query}`);
  return errors;
}

for (const theme of ["light", "dark"])
  for (const width of [390, 1280]) {
    test(`email preview passes axe in ${theme} at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      const errors = await open(page, `page=email&theme=${theme}`);
      await expect(
        page.getByRole("heading", { name: "Email preview", level: 1 }),
      ).toBeVisible();
      await expect(
        page
          .frameLocator('iframe[title="Verify email email, HTML"]')
          .getByRole("heading", { name: "Confirm your email address" }),
      ).toBeVisible();
      await accessibility(page);
      await overflow(page);
      expect(errors).toEqual([]);
    });
  }

test("the email preview renders every template and its plain text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const errors = await open(page, "page=email&email-brand=green");
  const template = page.getByLabel("Template", { exact: true });
  await expect(template).toBeVisible();
  for (const [id, heading] of [
    ["verify", "Confirm your email address"],
    ["magic-link", "Sign in to Hive"],
    ["password-reset", "Reset your password"],
    ["invite", "Grace Hopper invited you to Compilers"],
    ["receipt", "Thanks for your order"],
    ["notification", "Grace mentioned you in Roadmap"],
  ]) {
    await template.selectOption(id);
    await expect(
      page
        .locator("iframe")
        .contentFrame()
        .getByRole("heading", { name: heading }),
    ).toBeVisible();
    await expect(
      page.getByRole("figure", { name: "Plain text" }),
    ).toContainText(heading.toUpperCase());
  }
  // The green brand's primary fills the notification's button.
  const button = page
    .locator("iframe")
    .contentFrame()
    .getByRole("link", { name: "Open the comment" });
  await expect(button).toHaveCSS("background-color", "rgb(4, 120, 87)");
  await page
    .getByRole("group", { name: "Width" })
    .getByRole("button", { name: "Desktop, 600px" })
    .click();
  await expect(page.locator("iframe")).toHaveCSS("width", "600px");
  await expect(page).toHaveURL(/email=notification/);
  await expect(page).toHaveURL(/width=desktop/);
  expect(errors).toEqual([]);
});

// #299
test("the email preview shows the welcome email, its links and plain text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const errors = await open(page, "page=email&email=welcome");
  await expect(page.getByLabel("Template", { exact: true })).toHaveValue(
    "welcome",
  );
  const email = page
    .frameLocator('iframe[title="Welcome email, HTML"]')
    .locator("body");
  await expect(
    email.getByRole("heading", { name: "Welcome to Hive", level: 1 }),
  ).toBeVisible();
  const links = email.getByRole("link");
  // The button, its URL and at least one more link, all in the text too.
  await expect(links.nth(2)).toBeVisible();
  const text = page.getByRole("figure", { name: "Plain text" });
  await expect(text).toContainText("WELCOME TO HIVE");
  for (const link of await links.all())
    await expect(text).toContainText((await link.getAttribute("href")) ?? "");
  await accessibility(page);
  await overflow(page);
  expect(errors).toEqual([]);
});

// #295: mail clients get no hover styles, so only this web preview shows the
// theme's primaryHover. Links keep their colour.
test("the email preview shows a button's hover and pressed colour", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const errors = await open(
    page,
    "page=email&email=magic-link&email-brand=blue&width=desktop",
  );
  const email = page.locator("iframe").contentFrame();
  const button = email.getByRole("link", { name: "Sign in to Hive" });
  await expect(button).toHaveCSS("background-color", "rgb(29, 78, 216)");
  const link = email.getByRole("link", { name: /^https:/ });
  await link.hover();
  await expect(link).toHaveCSS("color", "rgb(29, 78, 216)");
  await expect(link).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  // The blue brand sets no primaryHover, so it derives as in tokens.css.
  const hover = `rgb(${channels(mixOklab("#1d4ed8", "#000000", 85)).join(", ")})`;
  await button.hover();
  await expect(button).toHaveCSS("background-color", hover);
  // Pressed, and not released: that would open the link.
  await page.mouse.down();
  await expect(button).toHaveCSS("background-color", hover);
  expect(errors).toEqual([]);
});

// #300
test("the email preview shows the billing email, its due date and plain text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const errors = await open(page, "page=email&email=billing");
  await expect(page.getByLabel("Template", { exact: true })).toHaveValue(
    "billing",
  );
  const email = page
    .frameLocator('iframe[title="Billing email, HTML"]')
    .locator("body");
  await expect(
    email.getByRole("heading", { name: "Your Hive invoice", level: 1 }),
  ).toBeVisible();
  await expect(email.getByText(/^Payment due by /)).toBeVisible();
  const pay = email.getByRole("link", { name: "Pay now" });
  await expect(pay).toBeVisible();
  const text = page.getByRole("figure", { name: "Plain text" });
  await expect(text).toContainText("YOUR HIVE INVOICE");
  await expect(text).toContainText("Payment due by ");
  await expect(text).toContainText((await pay.getAttribute("href")) ?? "");
  await accessibility(page);
  await overflow(page);
  expect(errors).toEqual([]);
});

test("the email preview is in the playground navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Component catalogue" });
  await nav.getByRole("link", { name: "Email preview" }).click();
  await expect(page).toHaveURL(/page=email/);
  await expect(
    page.getByRole("heading", { name: "Email preview", level: 1 }),
  ).toBeVisible();
});
