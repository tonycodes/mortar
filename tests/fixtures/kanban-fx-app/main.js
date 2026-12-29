// A consumer app that turns on Kanban's optional Three.js effects.
// tests/kanban-bundle.test.mjs builds it with and without `three` installed.
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { Kanban } from "@tonycodes-ui/mortar";
import { loadThreeKanbanFx } from "@tonycodes-ui/mortar/kanban-fx";

createRoot(document.getElementById("root")).render(
  createElement(Kanban, {
    label: "Deliveries",
    fx: "subtle",
    fxLoader: loadThreeKanbanFx,
    columns: [{ id: "ready", title: "Ready", items: [] }],
  }),
);
