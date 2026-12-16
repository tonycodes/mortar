// #350: the name and description a browser computes for RadioGroup cards.
import { test, expect } from "@playwright/test";
import { useFixtureServer } from "../support/fixture-server.mjs";

const base = useFixtureServer(test, "radio-names");

test("each card is announced by its visible label, and described by the rest", async ({
  page,
}) => {
  await page.goto(`${base()}/`);
  const group = page.getByRole("group", { name: "Page type" });
  const article = group.getByRole("radio", { name: "Article", exact: true });
  await expect(article).toHaveAccessibleName("Article");
  await expect(article).toHaveAccessibleDescription("A page of text.");
  await expect(article).toHaveAttribute("value", "article");
  const api = group.getByRole("radio", { name: "API reference", exact: true });
  await expect(api).toHaveAccessibleDescription(
    "New Endpoints and schemas. Best for developers",
  );
  // Only a label: nothing to describe.
  const blank = group.getByRole("radio", { name: "Blank", exact: true });
  await expect(blank).toHaveAccessibleDescription("");
  // Another group on the page with the same options keeps its own names.
  const second = page.getByRole("group", { name: "Fallback type" });
  await expect(
    second.getByRole("radio", { name: "Article", exact: true }),
  ).toHaveAccessibleDescription("Used when nothing else fits.");
});

test("a press anywhere on a card, or an arrow key, sends its value", async ({
  page,
}) => {
  await page.goto(`${base()}/`);
  const group = page.getByRole("group", { name: "Page type" });
  const value = page.getByLabel("Form value");
  await expect(value).toHaveText("article");
  await group.getByText("Endpoints and schemas.").click();
  await expect(value).toHaveText("openapi");
  await page.keyboard.press("ArrowDown");
  await expect(
    group.getByRole("radio", { name: "Blank", exact: true }),
  ).toBeChecked();
  await expect(value).toHaveText("none");
});
