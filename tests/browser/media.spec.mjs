// #346: MediaPlayer playing a file with captions and a transcript, its embeds,
// and a file that cannot be played.
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { useFixtureServer } from "../support/fixture-server.mjs";
import { accessibility, overflow } from "../support/preview.mjs";

const base = useFixtureServer(test, "media");
const media = (name) =>
  readFile(new URL(`../../playground/public/media/${name}`, import.meta.url));

test.beforeEach(async ({ page }) => {
  const origin = new URL(base()).origin;
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.fallback()
      : route.fulfill({ contentType: "text/html", body: "<p>Player</p>" }),
  );
  await page.route("**/listen.wav", async (route) =>
    route.fulfill({
      contentType: "audio/wav",
      body: await media("listen.wav"),
    }),
  );
  await page.route("**/listen.vtt", async (route) =>
    route.fulfill({ contentType: "text/vtt", body: await media("listen.vtt") }),
  );
});

test("audio shows its captions as it plays, and its transcript on request", async ({
  page,
}) => {
  await page.goto(`${base()}/`);
  const audio = page.locator("audio");
  await expect(audio).toHaveAccessibleName("Listen to this page");
  const cue = page.locator(".m-media-cue");
  await expect(cue).toBeHidden();
  await audio.evaluate((el) => {
    el.muted = true;
    return el.play();
  });
  await expect(cue).toHaveText("Welcome to the docs.");
  const words = page.locator(".m-media-transcript p");
  await expect(words).toBeHidden();
  await page.locator("summary", { hasText: "Transcript" }).focus();
  await page.keyboard.press("Enter");
  await expect(words).toBeVisible();
  await accessibility(page, "figure");
});

test("embeds are named frames on privacy-friendly hosts that fit the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(`${base()}/?case=embeds`);
  for (const [name, src] of [
    [
      "YouTube tour",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=30",
    ],
    ["Vimeo tour", "https://player.vimeo.com/video/76979871?dnt=1"],
    [
      "Loom tour",
      "https://www.loom.com/embed/0281766fa2d04bb788eaf19e65135184",
    ],
  ]) {
    const frame = page.locator(`iframe[title="${name}"]`);
    await expect(frame).toHaveAttribute("src", src);
    const box = await frame.boundingBox();
    expect(box.width / box.height).toBeCloseTo(16 / 9, 1);
  }
  const short = await page.locator('iframe[title="Short"]').boundingBox();
  expect(short.width / short.height).toBeCloseTo(9 / 16, 1);
  await overflow(page);
});

test("a file that cannot be played says so and links to it", async ({
  page,
}) => {
  await page.goto(`${base()}/?case=missing`);
  const status = page.getByRole("status");
  await expect(status).toContainText("can't be played here");
  await expect(
    status.getByRole("link", { name: "Open A video that is gone" }),
  ).toHaveAttribute("href", "https://media.example/gone.mp4");
  await expect(page.locator("video")).toBeHidden();
});
