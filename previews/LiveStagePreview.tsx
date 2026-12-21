import { LiveStage } from "../src/index.js";

export default function Preview() {
  return (
    <LiveStage
      title="Live Workflow"
      subtitle="api.example.com"
      intervalMs={0}
      stages={[
        {
          id: "ingest",
          label: "01 Ingest",
          badge: "200 OK",
          title: "POST /api/events",
          code: '{\n  "event": "deploy.completed",\n  "release": "v2.4.1"\n}',
          caption: "Events are validated and indexed immediately.",
        },
        {
          id: "notify",
          label: "02 Route",
          badge: "Active",
          title: "Escalation policy matched",
          code: "-> Routed to on-call channel\n-> Lease timer armed (30m)",
          caption: "Automated routing keeps incidents moving without noise.",
        },
      ]}
    />
  );
}
