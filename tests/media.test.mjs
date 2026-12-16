// #346: which player a link gets, safe embed addresses, and the player's
// markup. Playing, captions and failed files are in
// tests/browser/media.spec.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { html, h, MediaPlayer } from "./support/render.mjs";
import { mediaSource } from "../dist/media.js";

const ID = "dQw4w9WgXcQ";
const LOOM = "0281766fa2d04bb788eaf19e65135184";
const embed = (url) => mediaSource(url)?.src;

test("every kind of YouTube link plays from the no-cookie host", () => {
  const player = `https://www.youtube-nocookie.com/embed/${ID}`;
  for (const url of [
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?app=desktop&v=${ID}&list=PL123`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}?si=tracking`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1`,
    `https://www.youtube.com/live/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
  ])
    assert.equal(embed(url), player, url);
  assert.deepEqual(mediaSource(`https://youtube.com/shorts/${ID}`), {
    kind: "embed",
    provider: "youtube",
    src: player,
    portrait: true,
  });
});

test("a YouTube link keeps its start time", () => {
  for (const [query, seconds] of [
    ["t=90", 90],
    ["t=90s", 90],
    ["t=1m30s", 90],
    ["t=1h2m3s", 3723],
    ["start=45", 45],
  ])
    assert.equal(
      embed(`https://youtu.be/${ID}?${query}`),
      `https://www.youtube-nocookie.com/embed/${ID}?start=${seconds}`,
      query,
    );
  assert.match(embed(`https://youtube.com/watch?v=${ID}#t=20`), /\?start=20$/);
  for (const query of ["t=", "t=0", "t=abc", "t=1m<script>"])
    assert.doesNotMatch(embed(`https://youtu.be/${ID}?${query}`), /\?/, query);
});

test("Vimeo links ask not to track, and keep an unlisted video's hash", () => {
  const player = "https://player.vimeo.com/video/76979871";
  for (const url of [
    "https://vimeo.com/76979871",
    "https://www.vimeo.com/76979871/",
    "https://player.vimeo.com/video/76979871",
    "https://vimeo.com/channels/staffpicks/76979871",
    "https://vimeo.com/groups/motion/videos/76979871",
    "https://vimeo.com/showcase/123/video/76979871",
  ])
    assert.equal(embed(url), `${player}?dnt=1`, url);
  for (const url of [
    "https://vimeo.com/76979871/8272103f6e",
    "https://player.vimeo.com/video/76979871?h=8272103f6e",
    "https://vimeo.com/76979871?h=8272103f6e",
  ])
    assert.equal(embed(url), `${player}?h=8272103f6e&dnt=1`, url);
  assert.equal(
    embed("https://vimeo.com/76979871#t=1m5s"),
    `${player}?dnt=1#t=65s`,
  );
});

test("Loom links play in Loom's embed", () => {
  for (const url of [
    `https://www.loom.com/share/${LOOM}`,
    `https://loom.com/share/${LOOM}?sid=abc`,
    `https://www.loom.com/share/My-demo-${LOOM}`,
    `https://www.loom.com/embed/${LOOM}`,
  ])
    assert.equal(embed(url), `https://www.loom.com/embed/${LOOM}`, url);
});

test("media files play natively, by extension or as the kind given", () => {
  for (const [url, kind] of [
    ["https://cdn.example.com/a.mp4", "video"],
    ["https://cdn.example.com/a.WEBM?sig=1#t=10", "video"],
    ["https://cdn.example.com/a.mp3", "audio"],
    ["https://cdn.example.com/a.m4a?x=.mp4", "audio"],
    ["/media/tour.mp4", "video"],
    ["media/intro.ogg", "audio"],
  ])
    assert.deepEqual(mediaSource(url), { kind, src: url }, url);
  const signed = "https://cdn.example.com/file/123?signature=abc";
  assert.equal(mediaSource(signed), null);
  assert.deepEqual(mediaSource(signed, "audio"), {
    kind: "audio",
    src: signed,
  });
});

test("other links, and anything that is not https, are not media", () => {
  for (const url of [
    "https://github.com/tonycodes/mortar",
    "https://www.figma.com/file/abc/Design",
    "https://codepen.io/a/pen/abc",
    "https://www.youtube.com/@channel",
    "https://www.youtube.com/playlist?list=PL123",
    "https://www.youtube.com/embed/videoseries?list=PL123",
    "https://www.youtube.com/watch?v=too-short",
    "https://vimeo.com/about",
    "https://www.loom.com/pricing",
    `https://youtube.com.evil.example/watch?v=${ID}`,
    `https://notyoutube.com/watch?v=${ID}`,
    `https://youtube.com@evil.example/watch?v=${ID}`,
    "https://example.com/mp4",
    "",
    "https://",
  ])
    assert.equal(mediaSource(url), null, url);
  for (const url of [
    "http://cdn.example.com/a.mp4",
    `http://youtu.be/${ID}`,
    "javascript:alert(1)//a.mp4",
    "data:video/mp4;base64,AAAA.mp4",
    "ftp://example.com/a.mp4",
    "//cdn.example.com/a.mp4",
  ]) {
    assert.equal(mediaSource(url), null, url);
    assert.equal(mediaSource(url, "video"), null, url);
  }
});

test("an embed is sandboxed, named, lazy and does not autoplay", () => {
  const markup = html(MediaPlayer, {
    src: `https://youtu.be/${ID}`,
    label: "Deploy in two minutes",
  });
  assert.match(
    markup,
    /^<figure data-m-component="MediaPlayer" class="m-media" data-kind="embed">/,
  );
  const frame = markup.match(/<iframe[^>]*>/)[0];
  assert.match(frame, /title="Deploy in two minutes"/);
  assert.match(
    frame,
    /sandbox="allow-scripts allow-same-origin allow-presentation"/,
  );
  assert.match(frame, /loading="lazy"/);
  // YouTube refuses to play without a referrer; the page's path stays private.
  assert.match(frame, /referrerPolicy="strict-origin-when-cross-origin"/i);
  assert.match(
    frame,
    /allow="fullscreen; picture-in-picture; encrypted-media"/,
  );
  assert.doesNotMatch(frame, /autoplay/);
});

test("a video has its name, poster, captions and transcript", () => {
  const markup = html(MediaPlayer, {
    src: "https://cdn.example.com/a.mp4",
    label: "Deploy in two minutes",
    poster: "/a.jpg",
    crossOrigin: "anonymous",
    tracks: [
      { src: "/a.en.vtt", label: "English", language: "en" },
      {
        src: "/a.fr.vtt",
        label: "Français",
        language: "fr",
        kind: "subtitles",
      },
    ],
    caption: "Recorded on version 3.",
    transcript: h("p", null, "First, open the dashboard."),
  });
  const video = markup.match(/<video[^>]*>/)[0];
  assert.match(video, /aria-label="Deploy in two minutes"/);
  assert.match(video, /controls=""/);
  assert.match(video, /preload="metadata"/);
  assert.match(video, /poster="\/a\.jpg"/);
  assert.match(video, /crossorigin="anonymous"/i);
  assert.doesNotMatch(video, /autoplay/i);
  assert.match(
    markup,
    /<track kind="captions" src="\/a\.en\.vtt" srcLang="en" label="English" default=""\/>/i,
  );
  assert.match(
    markup,
    /<track kind="subtitles" src="\/a\.fr\.vtt" srcLang="fr" label="Français"\/>/i,
  );
  assert.match(markup, /<figcaption>Recorded on version 3\.<\/figcaption>/);
  assert.match(
    markup,
    /<details class="m-media-transcript"><summary>Transcript<\/summary><div[^>]*><p>First, open the dashboard\.<\/p><\/div><\/details>/,
  );
});

test('variant="listen" shows the name and a detail beside an audio player', () => {
  const markup = html(MediaPlayer, {
    src: "/media/page.mp3",
    label: "Listen to this page",
    meta: "6 min",
    variant: "listen",
  });
  assert.match(markup, /data-kind="audio" data-variant="listen"/);
  assert.match(
    markup,
    /<strong>Listen to this page<\/strong> <span>6 min<\/span>/,
  );
  assert.match(markup, /<audio[^>]*aria-label="Listen to this page"[^>]*>/);
  // Plain audio has no bar, and a video ignores the variant.
  assert.doesNotMatch(
    html(MediaPlayer, { src: "/a.mp3", label: "A" }),
    /data-variant|<strong>/,
  );
  assert.doesNotMatch(
    html(MediaPlayer, { src: "/a.mp4", label: "A", variant: "listen" }),
    /data-variant|<strong>/,
  );
});

test("a link that is not media is a link, never a player", () => {
  const markup = html(MediaPlayer, {
    src: "https://github.com/tonycodes/mortar",
    label: "Mortar on GitHub",
    transcript: "Words",
  });
  assert.match(
    markup,
    /<a class="m-media-link" href="https:\/\/github\.com\/tonycodes\/mortar">Mortar on GitHub<\/a>/,
  );
  assert.match(markup, /data-kind="link"/);
  assert.doesNotMatch(markup, /<video|<audio|<iframe/);
  // An address that is not a web page is not linked either.
  const unsafe = html(MediaPlayer, {
    src: "javascript:alert(1)//a.mp4",
    label: "Nope",
  });
  assert.doesNotMatch(unsafe, /href|javascript/);
  assert.match(unsafe, /<span class="m-media-link">Nope<\/span>/);
});
