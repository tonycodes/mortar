import { Timeline } from "../src/index.js";

export default function Preview() {
  return (
    <Timeline
      title="Q2 Delivery Milestones"
      columns={["Apr", "May", "Jun"]}
      items={[
        {
          id: "m1",
          group: "Business Goals",
          label: "Self-serve onboarding",
          start: 5,
          span: 45,
          progress: 80,
          target: "May 12",
          tone: "success",
        },
        {
          id: "m2",
          group: "Engineering Goals",
          label: "Multi-tenant OAuth2 migration",
          start: 28,
          span: 52,
          progress: 55,
          target: "Jun 04",
          tone: "info",
        },
      ]}
    />
  );
}
