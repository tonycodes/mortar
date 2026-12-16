import * as UI from "../src/index.js";

const steps = [
  {
    id: "guide-install",
    title: "Install the CLI",
    text: "Install it once for your account. It updates itself.",
  },
  {
    id: "guide-configure",
    title: "Configure a project",
    text: "Run the setup command in the project's folder. It writes one file, which you commit.",
  },
  {
    id: "guide-token",
    title: "Set the token",
    level: 3 as const,
    text: "Create a token in your account settings and store it as a secret.",
  },
  {
    id: "guide-deploy",
    title: "Deploy",
    text: "Push to the main branch, or run the deploy command.",
  },
];

/** In an app, pass OnThisPage to StackedShell's or DocsShell's `aside`. */
export default function Preview() {
  // The Code view shows this expression (playground/examples.mjs).
  const example = (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_200px]">
      <UI.Stack gap="lg">
        {steps.map(({ id, title, level, text }) => (
          <UI.SectionHeading
            key={id}
            id={id}
            title={title}
            headingLevel={level ?? 2}
            description={text}
          />
        ))}
      </UI.Stack>
      <UI.OnThisPage
        items={[
          { id: "guide-install", label: "Install the CLI" },
          { id: "guide-configure", label: "Configure a project" },
          { id: "guide-token", label: "Set the token", level: 3 },
          { id: "guide-deploy", label: "Deploy" },
        ]}
        footer={<a href="#edit">Edit this page</a>}
      />
    </div>
  );
  return example;
}
