// Motion: overlays ease in and out and controls ease between states, from the
// shared duration tokens, and everything is still under reduced motion.
// Browser behaviour is in tests/browser/motion.spec.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import {
  customProperties,
  declaration,
  readSource,
  section,
  styleFiles,
} from "./support/css.mjs";

const files = await styleFiles();
const sources = Object.fromEntries(
  await Promise.all(files.map(async (f) => [f, await readSource(f)])),
);
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
/** Every innermost `selector { body }` rule, comments removed. */
const rules = (css) =>
  [...stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: m[1].trim().replace(/\s+/g, " "),
    body: m[2],
  }));
const all = Object.values(sources).map(stripComments).join("\n");
const tokens = sources["src/tokens.css"];
const DURATIONS = ["--m-duration-fast", "--m-duration", "--m-duration-slow"];
// SlideOver's entrance: a panel crossing the screen needs a little longer.
const PANEL = "--m-duration-panel";

/** The body of the first top-level `@media (prefers-reduced-motion: reduce)`. */
function reducedBlock(css) {
  const at = css.indexOf("@media (prefers-reduced-motion: reduce)");
  assert.ok(at >= 0, "missing a reduced-motion block");
  let depth = 0;
  for (let i = css.indexOf("{", at); i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) return css.slice(at, i + 1);
  }
  return "";
}

test("motion tokens are short, and zero under reduced motion", () => {
  const root = customProperties(
    tokens.slice(
      tokens.indexOf("/* 3. Scales"),
      tokens.indexOf("@media", tokens.indexOf("/* 3. Scales")),
    ),
  );
  for (const token of DURATIONS) {
    const ms = Number.parseFloat(root[token.slice(2)]);
    assert.ok(ms >= 100 && ms <= 200, `${token} is ${root[token.slice(2)]}`);
  }
  const panel = Number.parseFloat(root[PANEL.slice(2)]);
  assert.ok(panel > 200 && panel <= 300, `${PANEL} is ${root[PANEL.slice(2)]}`);
  for (const ease of ["m-ease", "m-ease-enter", "m-ease-leave"])
    assert.match(root[ease] ?? "", /^cubic-bezier\(/, `--${ease} is declared`);
  const reduced = customProperties(reducedBlock(tokens));
  for (const token of [...DURATIONS, PANEL])
    assert.equal(reduced[token.slice(2)], "0ms", `${token} under reduce`);
});

test("every transition reads the duration tokens and animates paint only", () => {
  const layout =
    /\b(all|width|height|inset|top|left|right|bottom|margin|padding)\b/;
  let seen = 0;
  for (const [file, css] of Object.entries(sources))
    for (const { selector, body } of rules(css)) {
      for (const property of ["transition", "transition-duration"]) {
        const value = declaration(body, property);
        if (!value || /^none/.test(value)) continue;
        seen++;
        assert.match(
          value,
          /var\(--m-duration(-fast|-slow|-panel)?\)/,
          `${file}: ${selector} hard-codes ${property}: ${value}`,
        );
        // A zero step (such as visibility 0s) is not a motion duration.
        assert.doesNotMatch(
          value.replace(/(?<![\d.])0m?s\b/g, ""),
          /\d+m?s\b/,
          `${file}: ${selector} hard-codes a duration`,
        );
      }
      for (const property of ["transition", "transition-property"]) {
        const value = declaration(body, property);
        // The Carousel's current-slide dot grows inside a fixed-size hit
        // area, so its width moves nothing else.
        if (selector === ".m-carousel-pickers button::before") continue;
        if (value)
          assert.doesNotMatch(
            value,
            layout,
            `${file}: ${selector} animates layout (${value})`,
          );
      }
    }
  assert.ok(seen > 10, `only ${seen} transitions found`);
});

test("overlays have an entering and leaving state", () => {
  // data-closed is Headless UI's hidden end of a transition; the Toaster sets
  // it on a toast that is leaving.
  for (const overlay of [
    ".m-backdrop",
    ".m-dialog-panel",
    ".m-slide-over",
    ".m-mobile-sidebar",
    ".m-marketing-panel",
    ".m-palette",
    ".m-menu",
    ".m-choice-options",
    ".m-flyout-panel",
    ".m-data-grid-columns-panel",
    ".m-popover",
    ".m-toaster li",
  ]) {
    const closed = rules(all).filter(
      ({ selector }) =>
        selector.includes(overlay) && selector.includes("[data-closed]"),
    );
    assert.ok(closed.length, `${overlay} has no [data-closed] rule`);
    const hidden = closed.some(
      ({ body }) =>
        declaration(body, "opacity") === "0" || declaration(body, "translate"),
    );
    assert.ok(hidden, `${overlay}[data-closed] neither fades nor moves`);
    const moving = rules(all).some(
      ({ selector, body }) =>
        selector.includes(overlay) &&
        !selector.includes("[data-") &&
        /var\(--m-duration/.test(declaration(body, "transition")),
    );
    assert.ok(moving, `${overlay} has no transition`);
  }
  // Toasts also ease in, from @starting-style.
  assert.match(
    stripComments(sources["src/overlays.css"]),
    /@starting-style\s*\{\s*\.m-toaster li\s*\{[^}]*opacity:\s*0/,
  );
});

test("closed states apply only when motion is allowed", () => {
  // Headless UI sets data-closed for a frame even when nothing transitions,
  // so under reduced motion a closed state must not move or hide an overlay.
  // (A leaving toast is removed before paint instead.)
  for (const [file, css] of Object.entries(sources)) {
    const text = stripComments(css);
    for (const match of text.matchAll(/[^{};]*\[data-closed\][^{]*\{/g)) {
      if (match[0].includes("m-toaster li")) continue;
      const before = text.slice(0, match.index);
      const open = before.lastIndexOf(
        "@media (prefers-reduced-motion: no-preference)",
      );
      assert.ok(open >= 0, `${file}: ${match[0].trim()} is not motion-only`);
      // Still inside that block: braces opened since then are not all closed.
      const between = before.slice(open);
      const depth =
        (between.match(/\{/g) ?? []).length -
        (between.match(/\}/g) ?? []).length;
      assert.ok(depth >= 1, `${file}: ${match[0].trim()} is not motion-only`);
    }
  }
});

test("controls ease colour, background, border and shadow, never the focus ring", () => {
  const css = section(sources["src/foundation.css"], "Motion: control states");
  assert.ok(css, "missing the Motion: control states section");
  for (const control of [
    ".m-button",
    ".m-input-group",
    ".m-field select",
    ".m-field textarea",
    ".m-choice-control",
    "input.m-switch",
    ".m-radio-card",
    '.m-tabs [role="tab"]',
    ".m-tab-nav a",
    ".m-segmented button",
    ".m-pagination-pages button",
    ".m-chip",
    ".m-sidebar nav a",
    ".m-navbar > nav a",
  ])
    assert.ok(css.includes(control), `${control} does not transition`);
  const property = declaration(css, "transition-property");
  for (const name of [
    "color",
    "background-color",
    "border-color",
    "box-shadow",
  ])
    assert.match(property, new RegExp(`(^|[ ,])${name}([ ,]|$)`));
  assert.doesNotMatch(property, /outline/);
  assert.equal(
    declaration(css, "transition-duration"),
    "var(--m-duration-fast)",
  );
});

test("the shared reduced-motion rule removes every Mortar transition", () => {
  const css = section(
    sources["src/foundation.css"],
    "Accessibility: reduced motion and forced colours",
  );
  const reduced = reducedBlock(css);
  assert.match(reduced, /\[class\^="m-"\]/);
  assert.match(reduced, /\[class\*=" m-"\]\) \*,/);
  assert.equal(declaration(reduced, "transition"), "none !important");
  assert.equal(declaration(reduced, "animation"), "none !important");
});

test("overlay components opt into Headless UI transitions", async () => {
  // Every component source, so a new overlay cannot be missed.
  const names = (await readdir(new URL("../src/", import.meta.url))).filter(
    (name) => name.endsWith(".tsx"),
  );
  const tsx = Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [
        `src/${name}`,
        await readSource(`src/${name}`),
      ]),
    ),
  );
  assert.ok(tsx["src/datepicker.tsx"] && tsx["src/floating.tsx"]);
  for (const [file, source] of Object.entries(tsx)) {
    // Every opening tag of a Headless overlay part passes `transition`,
    // except the palette's always-visible static results.
    for (const match of source.matchAll(
      /<(Dialog|DialogBackdrop|DialogPanel|MenuItems|ListboxOptions|ComboboxOptions|PopoverPanel)\b([^>]*)>/g,
    )) {
      if (/\bstatic\b/.test(match[2])) continue;
      assert.match(
        match[2],
        /\btransition\b/,
        `${file}: <${match[1]}> has no transition`,
      );
    }
  }
  // The shared backdrop is a transitioning DialogBackdrop.
  assert.match(
    tsx["src/internal.tsx"],
    /<DialogBackdrop transition className="m-backdrop" \/>/,
  );
});
