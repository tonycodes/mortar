import { createRoot } from "react-dom/client";
import { DocsShell, OnThisPage, StackedShell } from "../../../../src/index.js";
import "../../../../playground/styles.css";

// A page of headings, for tests/browser/on-this-page.spec.mjs. The last two
// sections are short, so their headings never reach the top of the screen.
const sections = [
  { id: "install", label: "Install", height: 900 },
  { id: "configure", label: "Configure", height: 900 },
  { id: "tokens", label: "Tokens", level: 3 as const, height: 900 },
  { id: "deploy", label: "Deploy", height: 120 },
  { id: "help", label: "Help", height: 120 },
];
const items = sections.map(({ id, label, level }) => ({ id, label, level }));
const page = (
  <>
    <h1>Guide</h1>
    {sections.map(({ id, label, level = 2, height }) => {
      const Heading = `h${level}` as "h2" | "h3";
      return (
        <section key={id} style={{ height }}>
          <Heading id={id}>{label}</Heading>
        </section>
      );
    })}
  </>
);

function Fixture() {
  switch (new URLSearchParams(location.search).get("case")) {
    case "docs":
      return (
        <DocsShell
          brand="Docs"
          navigation={[{ label: "Guides", items: [] }]}
          aside={<OnThisPage items={items} />}
        >
          {page}
        </DocsShell>
      );
    case "pane":
      // The page scrolls inside a pane, not with the window.
      return (
        <main style={{ display: "flex", height: 500 }}>
          <div
            data-testid="pane"
            tabIndex={0}
            style={{ flex: 1, overflowY: "auto" }}
          >
            {page}
          </div>
          <OnThisPage items={items} />
        </main>
      );
    case "short":
      return (
        <main>
          <OnThisPage items={items.slice(0, 3)} />
          {items.slice(0, 3).map(({ id, label }) => (
            <h2 key={id} id={id}>
              {label}
            </h2>
          ))}
        </main>
      );
    default:
      return (
        <StackedShell
          brand="Docs"
          navigation={[]}
          aside={<OnThisPage items={items} />}
        >
          {page}
        </StackedShell>
      );
  }
}

const root = document.getElementById("root");
if (!root) throw new Error("missing fixture root");
createRoot(root).render(
  <div data-mortar="">
    <Fixture />
  </div>,
);
