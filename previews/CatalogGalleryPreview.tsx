import { Badge, Button, CatalogGallery } from "../src/index.js";

export default function Preview() {
  return (
    <CatalogGallery
      items={[
        {
          id: "button",
          title: "Button",
          description: "Primary, secondary and accent action triggers.",
          badges: ["Foundation"],
          href: "#button",
          preview: <Button>Continue</Button>,
        },
        {
          id: "badge",
          title: "Badge",
          description: "Compact status pills across five semantic tones.",
          badges: ["Foundation"],
          href: "#badge",
          preview: <Badge tone="success">Active</Badge>,
        },
        {
          id: "cards",
          title: "Surface Glass",
          description: "Frosted translucent surface tokens in light & dark.",
          badges: ["4 surfaces"],
          href: "#glass",
          preview: <Badge tone="info">Glass</Badge>,
        },
      ]}
    />
  );
}
