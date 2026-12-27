import { AppSwitcher } from "../src/index.js";

const APPS = [
  {
    id: "docs",
    name: "Docs",
    domain: "docs.example.com",
    description: "Knowledge base & guides",
    href: "#docs",
    monogram: "Do",
    accent: "#0891b2",
  },
  {
    id: "tasks",
    name: "Tasks",
    domain: "tasks.example.com",
    description: "Projects & milestones",
    href: "#tasks",
    monogram: "Ta",
    accent: "#2563eb",
  },
  {
    id: "alerts",
    name: "Alerts",
    domain: "alerts.example.com",
    description: "Error tracking & telemetry",
    href: "#alerts",
    monogram: "Al",
    accent: "#d97706",
  },
];

export default function Preview() {
  return (
    <AppSwitcher
      apps={APPS}
      activeId="docs"
      heading="Product Suite"
      badge="PRO"
      onSelectCurrent={() => {}}
    />
  );
}
