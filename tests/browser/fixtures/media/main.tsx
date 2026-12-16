import { createRoot } from "react-dom/client";
import { MediaPlayer } from "../../../../src/index.js";
import "../../../../playground/styles.css";

// Players for tests/browser/media.spec.mjs, which answers every request the
// embeds and the missing file make, so nothing leaves the machine.
function Fixture() {
  switch (new URLSearchParams(location.search).get("case")) {
    case "embeds":
      return (
        <>
          <MediaPlayer
            src="https://youtu.be/dQw4w9WgXcQ?t=30"
            label="YouTube tour"
          />
          <MediaPlayer src="https://vimeo.com/76979871" label="Vimeo tour" />
          <MediaPlayer
            src="https://www.loom.com/share/0281766fa2d04bb788eaf19e65135184"
            label="Loom tour"
          />
          <MediaPlayer
            src="https://www.youtube.com/shorts/dQw4w9WgXcQ"
            label="Short"
          />
        </>
      );
    case "missing":
      return (
        <MediaPlayer
          src="https://media.example/gone.mp4"
          label="A video that is gone"
        />
      );
    default:
      return (
        <MediaPlayer
          src="/listen.wav"
          label="Listen to this page"
          meta="2 sec"
          variant="listen"
          tracks={[{ src: "/listen.vtt", label: "English", language: "en" }]}
          transcript={<p>Welcome to the docs.</p>}
        />
      );
  }
}

const root = document.getElementById("root");
if (!root) throw new Error("missing fixture root");
createRoot(root).render(
  <main data-mortar="" style={{ padding: 16 }}>
    <h1>Media</h1>
    <Fixture />
  </main>,
);
