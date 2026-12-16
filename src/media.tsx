import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { KitLink } from "./navigation.js";
import { Speaker } from "./icons.js";
import { componentRoot, cx } from "./internal.js";

/** What a link plays in: the browser's own player, or a provider's frame. */
export type MediaSource =
  | { kind: "video" | "audio"; src: string }
  | {
      kind: "embed";
      provider: "youtube" | "vimeo" | "loom";
      /** The address for the frame: youtube-nocookie.com, Vimeo with dnt=1, or Loom's embed. */
      src: string;
      /** A YouTube Short: taller than it is wide. */
      portrait?: boolean;
    };

const VIDEO_FILE = /\.(?:mp4|m4v|webm|mov|ogv)$/i;
const AUDIO_FILE = /\.(?:mp3|m4a|aac|wav|ogg|oga|opus|flac|weba)$/i;
/** Stands in for the page's own address, which a server render does not have. */
const OWN_SITE = "https://own-site.invalid";

/** Seconds in "90", "90s" or "1h2m3s"; 0 when it is none of those. */
function seconds(time: string | null | undefined): number {
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(time ?? "");
  if (!match) return 0;
  const [, h = 0, m = 0, s = 0] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/** The link's start time: ?t=, ?start= or #t=. */
function startTime(url: URL): number {
  return seconds(
    url.searchParams.get("t") ??
      url.searchParams.get("start") ??
      /^#t=(.*)$/.exec(url.hash)?.[1],
  );
}

function youtube(url: URL): MediaSource | null {
  const [, first, second] = url.pathname.split("/");
  const id =
    url.hostname === "youtu.be"
      ? first
      : first === "watch"
        ? url.searchParams.get("v")
        : ["embed", "shorts", "live", "v"].includes(first ?? "")
          ? second
          : null;
  // "videoseries" is the address of a playlist, not a video.
  if (!id || !/^[\w-]{11}$/.test(id) || id === "videoseries") return null;
  const start = startTime(url);
  return {
    kind: "embed",
    provider: "youtube",
    src: `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ""}`,
    ...(first === "shorts" && { portrait: true }),
  };
}

function vimeo(url: URL): MediaSource | null {
  const match =
    /^\/(?:(?:channels\/[^/]+|groups\/[^/]+\/videos|(?:showcase|album)\/\d+\/video|video)\/)?(\d+)(?:\/([0-9a-f]+))?\/?$/.exec(
      url.pathname,
    );
  if (!match) return null;
  // An unlisted video plays only with its hash.
  const hash = match[2] ?? url.searchParams.get("h");
  const start = startTime(url);
  return {
    kind: "embed",
    provider: "vimeo",
    src: `https://player.vimeo.com/video/${match[1]}?${
      hash && /^[0-9a-f]+$/.test(hash) ? `h=${hash}&` : ""
    }dnt=1${start ? `#t=${start}s` : ""}`,
  };
}

function loom(url: URL): MediaSource | null {
  const id = /^\/(?:share|embed)\/(?:[^/]*-)?([0-9a-f]{32})\/?$/.exec(
    url.pathname,
  )?.[1];
  return id
    ? {
        kind: "embed",
        provider: "loom",
        src: `https://www.loom.com/embed/${id}`,
      }
    : null;
}

const PROVIDERS: Record<string, (url: URL) => MediaSource | null> = {
  "youtube.com": youtube,
  "m.youtube.com": youtube,
  "music.youtube.com": youtube,
  "youtube-nocookie.com": youtube,
  "youtu.be": youtube,
  "vimeo.com": vimeo,
  "player.vimeo.com": vimeo,
  "loom.com": loom,
};

/**
 * What a link plays in, or null when it is not media: a page on another site,
 * or an address that is not https or a path on your own site. Pass `kind` for
 * a file whose address has no extension, such as a signed link.
 */
export function mediaSource(
  link: string,
  kind?: "video" | "audio",
): MediaSource | null {
  let url: URL;
  try {
    url = new URL(link, OWN_SITE);
  } catch {
    return null;
  }
  const absolute = /^https:\/\//i.test(link);
  if (
    !link ||
    url.protocol !== "https:" ||
    (!absolute && url.origin !== OWN_SITE)
  )
    return null;
  const provider = PROVIDERS[url.hostname.replace(/^www\./, "")];
  if (provider) return provider(url);
  const type =
    kind ??
    (VIDEO_FILE.test(url.pathname)
      ? "video"
      : AUDIO_FILE.test(url.pathname)
        ? "audio"
        : null);
  return type && { kind: type, src: link };
}

/** A caption or subtitle file (WebVTT) for a MediaPlayer. */
export interface MediaTrack {
  src: string;
  /** Its name in the player's menu, such as English. */
  label: string;
  /** Its language code, such as en. */
  language: string;
  /** captions (default) include sounds; subtitles are the words alone. */
  kind?: "captions" | "subtitles";
}
export interface MediaPlayerProps {
  /**
   * A video or audio file (https, or a path on your own site), or a link to a
   * YouTube, Vimeo or Loom video. Any other link shows as a link.
   */
  src: string;
  /** What it is, such as its title: the player's accessible name. */
  label: string;
  /** Says what a file is when its address has no extension. */
  kind?: "video" | "audio";
  /** Captions and subtitles for a file; the first is on. Audio shows the first under the player. */
  tracks?: MediaTrack[];
  /** The words of the recording, shown on request under the player. */
  transcript?: ReactNode;
  /** The transcript's heading (default "Transcript"). */
  transcriptLabel?: string;
  /** Audio: plain (default) is the player alone; listen puts it in a bar with its label, such as "Listen to this page". */
  variant?: "plain" | "listen";
  /** A short detail beside the label of variant="listen", such as its length. */
  meta?: string;
  /** The picture a video file shows before it plays. */
  poster?: string;
  /** Text under the player. */
  caption?: ReactNode;
  /** For a file with tracks on another host, which must allow your site (CORS). */
  crossOrigin?: "anonymous" | "use-credentials";
  id?: string;
  className?: string;
}

/**
 * A video or audio player. Files play in the browser's own player, with
 * captions and a transcript; YouTube, Vimeo and Loom links play in a
 * sandboxed frame that does not autoplay.
 */
export function MediaPlayer({
  src,
  label,
  kind,
  tracks = [],
  transcript,
  transcriptLabel = "Transcript",
  variant = "plain",
  meta,
  poster,
  caption,
  crossOrigin,
  id,
  className,
}: MediaPlayerProps) {
  const source = mediaSource(src, kind);
  const listen = variant === "listen" && source?.kind === "audio";
  return (
    <figure
      {...componentRoot("MediaPlayer")}
      id={id}
      className={cx("m-media", className)}
      data-kind={source?.kind ?? "link"}
      data-variant={listen ? "listen" : undefined}
    >
      {!source ? (
        <MediaLink src={src} label={label} />
      ) : source.kind === "embed" ? (
        <iframe
          src={source.src}
          title={label}
          data-portrait={source.portrait || undefined}
          loading="lazy"
          // The player's own origin, not the page's: it cannot reach the page,
          // open windows or move the page elsewhere.
          sandbox="allow-scripts allow-same-origin allow-presentation"
          allow="fullscreen; picture-in-picture; encrypted-media"
          // YouTube refuses to play without a referrer; only the site is sent.
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <NativePlayer
          key={source.src}
          kind={source.kind}
          src={source.src}
          label={label}
          tracks={tracks}
          poster={poster}
          crossOrigin={crossOrigin}
          bar={
            listen && (
              <div className="m-media-bar">
                <span className="m-media-icon" aria-hidden="true">
                  <Speaker />
                </span>
                <span>
                  <strong>{label}</strong> {meta && <span>{meta}</span>}
                </span>
              </div>
            )
          }
        />
      )}
      {transcript && (
        <details className="m-media-transcript">
          <summary>{transcriptLabel}</summary>
          <div className="m-media-words">{transcript}</div>
        </details>
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** A link that is not media, or plain text when its address is not a web page. */
function MediaLink({ src, label }: { src: string; label: string }) {
  return /^(?:https?:\/\/|\/(?![/\\]))/i.test(src) ? (
    <KitLink className="m-media-link" href={src}>
      {label}
    </KitLink>
  ) : (
    <span className="m-media-link">{label}</span>
  );
}

function NativePlayer({
  kind,
  src,
  label,
  tracks,
  poster,
  crossOrigin,
  bar,
}: Pick<MediaPlayerProps, "src" | "label" | "poster" | "crossOrigin"> & {
  kind: "video" | "audio";
  tracks: MediaTrack[];
  bar?: ReactNode;
}) {
  const player = useRef<HTMLMediaElement>(null);
  const [failed, setFailed] = useState(false);
  const [cue, setCue] = useState("");
  // The file may have failed before React was listening for it.
  useEffect(() => {
    if (player.current?.error) setFailed(true);
  }, []);
  // Browsers draw captions over a video and nowhere for audio, so audio shows
  // its first track's words under the player.
  const captions = kind === "audio" ? tracks[0]?.src : undefined;
  useEffect(() => {
    const track = captions && player.current?.textTracks[0];
    if (!track) return;
    track.mode = "hidden";
    const show = () =>
      setCue(
        [...(track.activeCues ?? [])]
          .map((active) => (active as VTTCue).getCueAsHTML().textContent)
          .join(" "),
      );
    track.addEventListener("cuechange", show);
    return () => track.removeEventListener("cuechange", show);
  }, [captions]);
  const attributes = {
    src,
    crossOrigin,
    controls: true,
    preload: "metadata",
    "aria-label": label,
    hidden: failed,
    onError: () => setFailed(true),
    children: tracks.map((track, index) => (
      <track
        key={track.src}
        kind={track.kind ?? "captions"}
        src={track.src}
        srcLang={track.language}
        label={track.label}
        default={index === 0}
      />
    )),
  } as const;
  return (
    <>
      {bar}
      {kind === "video" ? (
        <video
          {...attributes}
          ref={player as RefObject<HTMLVideoElement>}
          poster={poster}
          playsInline
        />
      ) : (
        <audio {...attributes} ref={player as RefObject<HTMLAudioElement>} />
      )}
      {captions && <p className="m-media-cue">{cue}</p>}
      {/* Always mounted, so the message is announced when it appears. */}
      <p className="m-media-error" role="status">
        {failed && (
          <>
            This {kind} can't be played here.{" "}
            <KitLink href={src}>Open {label}</KitLink>
          </>
        )}
      </p>
    </>
  );
}
