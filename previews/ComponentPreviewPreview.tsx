import { Button, ComponentPreview } from "../src/index.js";

export default function ComponentPreviewPreview() {
  return (
    <ComponentPreview
      title="Button"
      description="Primary and secondary action controls."
      filename="ButtonExample.tsx"
      code={`import { Button } from "@tonycodes-ui/mortar";\n\n<Button variant="primary">Save changes</Button>`}
    >
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Button variant="primary">Save changes</Button>
        <Button variant="secondary">Cancel</Button>
      </div>
    </ComponentPreview>
  );
}
