// #350: a RadioGroup card is named by its visible label alone. The rest of
// the card describes it, and the value is only the form value.
// The computed names are in tests/browser/radio-names.spec.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { html, RadioGroup } from "./support/render.mjs";

const group = (options, props) =>
  html(RadioGroup, {
    label: "Page type",
    name: "type",
    value: "article",
    onChange() {},
    options,
    ...props,
  });
/** The text of the elements an aria attribute of the first radio points at. */
const texts = (markup, attribute) =>
  (markup.match(new RegExp(`<input[^>]* ${attribute}="([^"]+)"`))?.[1] ?? "")
    .split(" ")
    .filter(Boolean)
    .map(
      (id) =>
        markup.match(
          new RegExp(`<(\\w+)[^>]* id="${id}"[^>]*>(.*?)</\\1>`),
        )?.[2],
    );

test("a described card is named by its label and described by the rest", () => {
  const markup = group([
    { value: "article", label: "Article", description: "A page of text." },
    { value: "api", label: "API reference", description: "Endpoints." },
  ]);
  assert.deepEqual(texts(markup, "aria-labelledby"), ["Article"]);
  assert.deepEqual(texts(markup, "aria-describedby"), ["A page of text."]);
  assert.match(markup, /<input[^>]* value="article"/);
  // Every id is used once.
  const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 4);
});

test("a card's tag, description and foot line describe it, in that order", () => {
  const markup = group(
    [
      {
        value: "article",
        label: "Article",
        badge: "Recommended",
        description: "A page of text.",
        meta: "Best for guides",
      },
    ],
    { layout: "grid" },
  );
  assert.deepEqual(texts(markup, "aria-labelledby"), ["Article"]);
  assert.deepEqual(texts(markup, "aria-describedby"), [
    "Recommended",
    "A page of text.",
    "Best for guides",
  ]);
});

test("a card that is only its label, or a swatch, needs no extra attributes", () => {
  for (const props of [{}, { layout: "grid" }, { layout: "swatches" }])
    assert.doesNotMatch(
      group([{ value: "article", label: "Article", swatch: "#123" }], props),
      /aria-labelledby|aria-describedby| id=/,
    );
});
