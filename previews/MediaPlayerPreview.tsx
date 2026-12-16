import * as UI from "../src/index.js";

// Small files served with the playground, so the preview asks no other site.
// Try it with a YouTube, Vimeo or Loom link for an embed.
export default function Preview() {
  // The Code view shows this expression (playground/examples.mjs).
  const example = (
    <UI.Stack gap="lg">
      <UI.MediaPlayer
        variant="listen"
        src="media/listen.wav"
        label="Listen to this page"
        meta="4 sec"
        tracks={[{ src: "media/listen.vtt", label: "English", language: "en" }]}
        transcript={<p>Welcome to the docs. First, open the dashboard.</p>}
      />
      <UI.MediaPlayer
        src="media/tour.webm"
        label="A project's deployments"
        tracks={[{ src: "media/tour.vtt", label: "English", language: "en" }]}
        caption="Every deployment of a project, newest first."
      />
      <UI.MediaPlayer
        src="https://github.com/tonycodes/mortar"
        label="Mortar on GitHub"
      />
    </UI.Stack>
  );
  return example;
}
