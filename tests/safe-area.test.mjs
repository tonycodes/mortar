// Foundation safe-area utilities: padding is the device inset, or 0 when
// the viewport has none. Marketing chrome reads the same tokens.
import test from "node:test";
import assert from "node:assert/strict";
import { html, UI } from "./support/render.mjs";
import {
  declaration,
  readSource,
  section,
  selectorBody,
} from "./support/css.mjs";

const EDGES = [
  ["top", "m-safe-top", "m-safe-area-t", "padding-top"],
  ["right", "m-safe-right", "m-safe-area-r", "padding-right"],
  ["bottom", "m-safe-bottom", "m-safe-area-b", "padding-bottom"],
  ["left", "m-safe-left", "m-safe-area-l", "padding-left"],
];

test("safe-area tokens are the device inset, falling back to 0", async () => {
  const tokens = await readSource("src/tokens.css");
  const root = selectorBody(tokens, ":root");
  for (const [edge, token] of EDGES)
    assert.equal(
      declaration(root, `--${token}`),
      `env(safe-area-inset-${edge}, 0px)`,
      token,
    );
  const at = tokens.indexOf("@media (prefers-reduced-motion: reduce)");
  const reduced = tokens.slice(
    at,
    tokens.indexOf("}", tokens.indexOf("{", at)) + 1,
  );
  assert.doesNotMatch(reduced, /--m-safe-/);
});

test("safe-area classes pad one edge through those tokens", async () => {
  const css = section(await readSource("src/foundation.css"), "Safe area");
  assert.ok(css, "Safe area section");
  for (const [, token, className, property] of EDGES)
    assert.equal(
      declaration(selectorBody(css, `.${className}`), property),
      `var(--${token}, 0px)`,
      className,
    );
  assert.match(css, /@media \(display-mode: standalone\)/);
  assert.equal(
    declaration(selectorBody(css, ".m-safe-area-standalone"), "padding-top"),
    "var(--m-safe-top, 0px)",
  );
  assert.match(css, /box-sizing:\s*border-box/);
  assert.doesNotMatch(css, /\b(transition|animation|color|background)\s*:/);
});

test("marketing chrome uses the safe-area token and does not call env()", async () => {
  const marketing = await readSource("src/marketing.css");
  assert.doesNotMatch(marketing, /safe-area-inset/);
  assert.equal(
    declaration(
      selectorBody(marketing, '.m-banner[data-placement="bottom"]'),
      "padding-bottom",
    ),
    "max(8px, var(--m-safe-bottom, 0px))",
  );
  assert.equal(
    declaration(
      selectorBody(
        marketing,
        '.m-banner[data-placement="bottom"][data-variant="floating"]',
      ),
      "bottom",
    ),
    "max(16px, var(--m-safe-bottom, 0px))",
  );
});

test("theming docs describe the utilities, the standalone header and viewport-fit", async () => {
  const theming = await readSource("docs/theming.md");
  assert.match(theming, /--m-safe-top/);
  assert.match(theming, /--m-safe-right/);
  assert.match(theming, /--m-safe-bottom/);
  assert.match(theming, /--m-safe-left/);
  assert.match(theming, /\.m-safe-area-t/);
  assert.match(theming, /m-safe-area-standalone/);
  assert.match(theming, /display-mode: standalone/);
  assert.match(theming, /viewport-fit=cover/);
});

test("SafeArea applies one class per edge, in a stable order", () => {
  assert.equal(typeof UI.SafeArea, "function");
  assert.equal(
    html(UI.SafeArea, null, "Hi"),
    '<div data-m-component="SafeArea" class="m-safe-area m-safe-area-t m-safe-area-r m-safe-area-b m-safe-area-l">Hi</div>',
  );
  assert.equal(
    html(
      UI.SafeArea,
      { edges: ["left", "top", "left"], className: "bar" },
      "x",
    ),
    '<div data-m-component="SafeArea" class="m-safe-area m-safe-area-t m-safe-area-l bar">x</div>',
  );
  assert.equal(
    html(UI.SafeArea, { edges: [] }, "x"),
    '<div data-m-component="SafeArea" class="m-safe-area">x</div>',
  );
  assert.doesNotMatch(
    html(UI.SafeArea, { edges: ["bottom"] }, "x"),
    /data-standalone|m-safe-area-standalone/,
  );
});

test("SafeArea standalone pads the top only in an installed app", () => {
  assert.equal(
    html(
      UI.SafeArea,
      { as: "header", edges: ["top"], standalone: true },
      "Title",
    ),
    '<header data-m-component="SafeArea" class="m-safe-area m-safe-area-t m-safe-area-standalone" data-standalone="true">Title</header>',
  );
  assert.equal(
    html(UI.SafeArea, { as: "footer", edges: [], standalone: true }, "App"),
    '<footer data-m-component="SafeArea" class="m-safe-area m-safe-area-standalone" data-standalone="true">App</footer>',
  );
});
