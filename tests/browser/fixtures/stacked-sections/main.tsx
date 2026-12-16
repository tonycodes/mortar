import { createRoot } from "react-dom/client";
import { StackedShell } from "../../../../src/index.js";
import "../../../../playground/styles.css";

// A StackedShell with as many sections and tabs as the address asks for, for
// tests/browser/stacked-sections.spec.mjs.
const query = new URLSearchParams(location.search);
const links = (kind: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({
    label: `${kind} ${i + 1}`,
    href: `#${kind.toLowerCase()}-${i + 1}`,
    current: i === 0,
  }));
const sections = Number(query.get("sections"));
const tabs = Number(query.get("tabs"));

const root = document.getElementById("root");
if (!root) throw new Error("missing fixture root");
createRoot(root).render(
  <div data-mortar="">
    <StackedShell
      brand="Docs"
      navigation={[]}
      sections={
        sections
          ? {
              label: "Sections",
              items: links("Section", sections),
              variant:
                query.get("variant") === "segmented" ? "segmented" : "pills",
            }
          : undefined
      }
      tabs={tabs ? { label: "Pages", items: links("Page", tabs) } : undefined}
    >
      <p>Body</p>
    </StackedShell>
  </div>,
);
