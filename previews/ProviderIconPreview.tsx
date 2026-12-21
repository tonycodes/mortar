import { ProviderIcon } from "../src/index.js";

export default function Preview() {
  return (
    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
      <ProviderIcon provider="github" size={20} />
      <ProviderIcon provider="google" size={20} />
      <ProviderIcon provider="apple" size={20} />
      <ProviderIcon provider="bitbucket" size={20} />
    </div>
  );
}
