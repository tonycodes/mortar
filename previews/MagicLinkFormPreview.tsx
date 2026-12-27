import { MagicLinkForm } from "../src/index.js";

export default function Preview() {
  return (
    <MagicLinkForm
      onSubmit={async () => {
        /* preview no-op */
      }}
    />
  );
}
