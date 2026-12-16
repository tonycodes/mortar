import { useState } from "react";
import * as UI from "../src/index.js";

const start: UI.PageTreeItem[] = [
  { id: "welcome", label: "Welcome", href: "#welcome" },
  {
    id: "guides",
    label: "Guides",
    children: [
      {
        id: "install",
        label: "Install the CLI",
        href: "#install",
        current: true,
        children: [
          { id: "install-mac", label: "On a Mac", href: "#install-mac" },
          { id: "install-linux", label: "On Linux", href: "#install-linux" },
        ],
      },
      {
        id: "deploy",
        label: "Deploy from a pull request and check the preview",
        href: "#deploy",
      },
    ],
  },
  {
    id: "reference",
    label: "Reference",
    children: [
      {
        id: "config",
        label: "Configuration",
        href: "#config",
        trailing: <UI.Badge tone="warning">Draft</UI.Badge>,
      },
    ],
  },
  { id: "changelog", label: "Changelog", href: "#changelog" },
];

// What an app does with each edit. Yours would save it as well.
const update = (
  items: UI.PageTreeItem[],
  change: (
    siblings: UI.PageTreeItem[],
    parentId: string | null,
  ) => UI.PageTreeItem[],
  parentId: string | null = null,
): UI.PageTreeItem[] =>
  change(items, parentId).map((item) => ({
    ...item,
    children: update(item.children ?? [], change, item.id),
  }));
const without = (items: UI.PageTreeItem[], id: string) =>
  update(items, (siblings) => siblings.filter((item) => item.id !== id));
function pick(
  items: UI.PageTreeItem[],
  id: string,
): UI.PageTreeItem | undefined {
  for (const item of items) {
    const match = item.id === id ? item : pick(item.children ?? [], id);
    if (match) return match;
  }
  return undefined;
}
const insert = (
  items: UI.PageTreeItem[],
  added: UI.PageTreeItem,
  parent: string | null,
  index: number,
) =>
  update(items, (siblings, parentId) =>
    parentId === parent && !siblings.includes(added)
      ? [...siblings.slice(0, index), added, ...siblings.slice(index)]
      : siblings,
  );

export default function Preview() {
  const [items, setItems] = useState(start);
  const [added, setAdded] = useState(0);
  // The Code view shows this expression (playground/examples.mjs).
  const example = (
    <UI.PageTree
      className="max-w-xs"
      label="Pages"
      items={items}
      onMove={({ id, parentId, index }) => {
        const moved = pick(items, id);
        if (moved) setItems(insert(without(items, id), moved, parentId, index));
      }}
      onRename={(id, label) =>
        setItems(
          update(items, (siblings) =>
            siblings.map((item) =>
              item.id === id ? { ...item, label } : item,
            ),
          ),
        )
      }
      onAdd={(parentId) => {
        const page = {
          id: `new-${added}`,
          label: "Untitled",
          href: `#new-${added}`,
        };
        setAdded(added + 1);
        setItems(insert(items, page, parentId, Infinity));
      }}
      onDelete={(id) => setItems(without(items, id))}
    />
  );
  return example;
}
