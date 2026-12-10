import { useState } from "react";
import * as UI from "../src/index.js";

/**
 * The agent board from #321: work that agents, developers and the business
 * share, in four columns, with Done collapsed. Then a stacked board and one
 * on the inverse surface. tests/browser/kanban.spec.mjs relies on this data.
 */
export default function Preview() {
  const [doneCollapsed, setDoneCollapsed] = useState(true);
  const [status, setStatus] = useState("");
  const open = (title: string) => () => setStatus(`Opened ${title}`);

  const columns: UI.KanbanColumn[] = [
    {
      id: "ready",
      title: "Ready to claim",
      description: "Gates met, nobody on it yet",
      items: [
        {
          id: "gd-61",
          title: "Add search to GitDocs",
          eyebrow: "GD-61 · GitDocs",
          description: "Index headings and code blocks",
          badges: [{ label: "Gates 2/3", tone: "info" }],
          meta: "Opened by Ray · 09:12",
          actions: (
            <UI.Button
              size="sm"
              variant="secondary"
              onClick={() => setStatus("Claimed GD-61")}
            >
              Claim
            </UI.Button>
          ),
          onSelect: open("Add search to GitDocs"),
        },
        {
          id: "gd-62",
          title: "Fix table export",
          eyebrow: "GD-62 · Mortar",
          href: "#gd-62",
          // href wins: this is ignored and the title is a link.
          onSelect: open("Fix table export"),
        },
      ],
    },
    {
      id: "doing",
      title: "In progress",
      items: [
        {
          id: "gd-58",
          title:
            "Migrate every legacy billing export to the new invoice pipeline without downtime for existing customers",
          eyebrow: "GD-58 · Billing",
          badges: [
            { label: "Blocked · Business", tone: "danger" },
            { label: "Gates 2/3", tone: "info" },
            { label: "Needs review", tone: "warning" },
            { label: "Security", tone: "danger" },
            { label: "Customer facing" },
            { label: "Tests passing", tone: "success" },
          ],
          meta: "Ana · moved 10:40",
          onSelect: open("Migrate every legacy billing export"),
        },
        {
          id: "gd-59",
          title: "Write release notes",
          eyebrow: "GD-59 · Docs",
          meta: "Agent 3 · moved 11:05",
          onSelect: open("Write release notes"),
        },
      ],
    },
    { id: "blocked", title: "Blocked", items: [] },
    {
      id: "done",
      title: "Done",
      collapsed: doneCollapsed,
      collapsedSummary: "3 delivered",
      onToggleCollapsed: () => setDoneCollapsed((value) => !value),
      items: [
        {
          id: "gd-50",
          title: "Ship onboarding",
          onSelect: open("Ship onboarding"),
        },
        {
          id: "gd-51",
          title: "Ship billing",
          onSelect: open("Ship billing"),
        },
        { id: "gd-52", title: "Ship search", onSelect: open("Ship search") },
      ],
    },
  ];

  const small: UI.KanbanColumn[] = [
    {
      id: "todo",
      title: "To do",
      items: [{ id: "t1", title: "Draft the brief", href: "#t1" }],
    },
    {
      id: "review",
      title: "Review",
      items: [
        {
          id: "t2",
          title: "Check the copy",
          badges: [{ label: "Waiting", tone: "warning" }],
        },
      ],
    },
  ];

  // The Code view shows this expression (playground/examples.mjs).
  const example = (
    <UI.Stack>
      <UI.Kanban label="Agent board" columns={columns} />
      <p role="status">{status}</p>
      <UI.Kanban label="Stacked board" layout="stack" columns={small} />
      <UI.Section title="On the inverse surface" tone="inverse">
        <UI.Kanban label="Inverse board" columns={small} headingLevel={3} />
      </UI.Section>
    </UI.Stack>
  );
  return example;
}
