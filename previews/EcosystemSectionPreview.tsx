import { EcosystemSection } from "../src/index.js";

export default function Preview() {
  return (
    <EcosystemSection
      eyebrow="THE PLATFORM"
      title="One cohesive suite for modern teams."
      description="Shared identity, delivery workflows, documentation, and observability across every app."
      activeId="docs"
      flow={[
        { id: "auth", label: "Identity", caption: "SSO & Org Access" },
        { id: "tasks", label: "Tasks", caption: "Milestones" },
        { id: "docs", label: "Docs", caption: "Knowledge Base" },
        { id: "alerts", label: "Alerts", caption: "Telemetry" },
      ]}
      items={[
        {
          id: "docs",
          name: "Docs",
          badge: "Knowledge",
          domain: "docs.example.com",
          role: "Structured team documentation",
          summary:
            "Synced with Git and readable by humans and automation alike.",
          monogram: "Do",
          accent: "#0891b2",
        },
        {
          id: "tasks",
          name: "Tasks",
          badge: "Delivery",
          domain: "tasks.example.com",
          role: "Milestones and decisions",
          summary:
            "Track goals, sign-offs, and engineering queues in one place.",
          href: "https://example.com/tasks",
          monogram: "Ta",
          accent: "#2563eb",
        },
        {
          id: "alerts",
          name: "Alerts",
          badge: "Telemetry",
          domain: "alerts.example.com",
          role: "Headless error tracking",
          summary:
            "Capture runtime incidents and route escalations automatically.",
          href: "https://example.com/alerts",
          monogram: "Al",
          accent: "#d97706",
        },
      ]}
      onActiveAction={() => {}}
    />
  );
}
