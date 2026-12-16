import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  PageTree,
  type PageTreeItem,
  type PageTreeMove,
} from "../../../../src/index.js";
import "../../../../playground/styles.css";

// An app that keeps the tree, for tests/browser/page-tree.spec.mjs.
const start: PageTreeItem[] = [
  { id: "home", label: "Home", href: "#home", current: true },
  {
    id: "guides",
    label: "Guides",
    children: [
      { id: "install", label: "Install", href: "#install" },
      { id: "deploy", label: "Deploy", href: "#deploy" },
    ],
  },
  {
    id: "api",
    label: "API",
    href: "#api",
    children: [{ id: "auth", label: "Auth", href: "#auth" }],
  },
  { id: "faq", label: "FAQ", href: "#faq" },
];

/** The tree without one item, which it hands over. */
function take(items: PageTreeItem[], id: string, taken: PageTreeItem[]) {
  return items.flatMap((item): PageTreeItem[] => {
    if (item.id === id) {
      taken.push(item);
      return [];
    }
    return item.children
      ? [{ ...item, children: take(item.children, id, taken) }]
      : [item];
  });
}
function put(
  items: PageTreeItem[],
  parentId: string | null,
  index: number,
  added: PageTreeItem,
): PageTreeItem[] {
  if (parentId === null) return items.toSpliced(index, 0, added);
  return items.map((item) =>
    item.id === parentId
      ? { ...item, children: (item.children ?? []).toSpliced(index, 0, added) }
      : item.children
        ? { ...item, children: put(item.children, parentId, index, added) }
        : item,
  );
}
const edit = (
  items: PageTreeItem[],
  id: string,
  change: (item: PageTreeItem) => PageTreeItem,
): PageTreeItem[] =>
  items.map((item) => {
    const next = item.id === id ? change(item) : item;
    return next.children
      ? { ...next, children: edit(next.children, id, change) }
      : next;
  });
const outline = (items: PageTreeItem[]): string =>
  items
    .map(
      ({ label, children }) =>
        label + (children?.length ? `(${outline(children)})` : ""),
    )
    .join(" ");

const query = new URLSearchParams(location.search);

function Fixture() {
  const [items, setItems] = useState(start);
  const [log, setLog] = useState<string[]>([]);
  const note = (...entry: unknown[]) =>
    setLog((all) => [...all, entry.map((e) => JSON.stringify(e)).join(" ")]);
  const onMove = (move: PageTreeMove) => {
    note("move", move);
    if (query.has("refuse")) return;
    const apply = () =>
      setItems((all) => {
        const taken: PageTreeItem[] = [];
        const rest = take(all, move.id, taken);
        return taken[0] ? put(rest, move.parentId, move.index, taken[0]) : all;
      });
    if (query.has("slow")) setTimeout(apply, 300);
    else apply();
  };
  return (
    <main
      dir={query.has("rtl") ? "rtl" : undefined}
      style={{ width: 320, padding: 24 }}
    >
      <PageTree
        label="Pages"
        items={items}
        onMove={onMove}
        onRename={(id, label) => {
          note("rename", id, label);
          setItems((all) => edit(all, id, (item) => ({ ...item, label })));
        }}
        onAdd={(parentId) => {
          note("add", parentId);
          setItems((all) =>
            put(all, parentId, 99, {
              id: "new",
              label: "Untitled",
              href: "#new",
            }),
          );
        }}
        onDelete={(id) => {
          note("delete", id);
          setItems((all) => take(all, id, []));
        }}
        actions={(item) => [
          { label: "Duplicate", onSelect: () => note("duplicate", item.id) },
        ]}
      />
      <button onClick={() => setItems((all) => take(all, "home", []))}>
        Remove Home
      </button>
      <output aria-label="Outline">{outline(items)}</output>
      <output aria-label="Log">{log.join("\n")}</output>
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
