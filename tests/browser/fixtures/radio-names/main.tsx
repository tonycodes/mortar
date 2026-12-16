import { useState } from "react";
import { createRoot } from "react-dom/client";
import { RadioGroup } from "../../../../src/index.js";
import "../../../../playground/styles.css";

// Cards whose values differ from their labels, for
// tests/browser/radio-names.spec.mjs.
function Fixture() {
  const [type, setType] = useState("article");
  const [fallback, setFallback] = useState("article");
  return (
    <main style={{ maxWidth: 640, padding: 24 }}>
      <RadioGroup
        label="Page type"
        name="type"
        value={type}
        onChange={setType}
        options={[
          {
            value: "article",
            label: "Article",
            description: "A page of text.",
          },
          {
            value: "openapi",
            label: "API reference",
            badge: "New",
            description: "Endpoints and schemas.",
            meta: "Best for developers",
          },
          { value: "none", label: "Blank" },
        ]}
      />
      <RadioGroup
        label="Fallback type"
        name="fallback"
        value={fallback}
        onChange={setFallback}
        options={[
          {
            value: "article",
            label: "Article",
            description: "Used when nothing else fits.",
          },
        ]}
      />
      <output aria-label="Form value">{type}</output>
    </main>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("missing fixture root");
createRoot(root).render(
  <div data-mortar="">
    <Fixture />
  </div>,
);
