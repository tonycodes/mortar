import { useRef, type CSSProperties } from "react";
import { componentRoot, cx, useDomId, usePlayback } from "./internal.js";

/** A point in the drawing, in the illustration's viewBox units. */
export interface NetworkNode {
  id: string;
  x: number;
  y: number;
  /** Short text drawn under the node. */
  label?: string;
  /** accent: the brand's accent fill, to pick out a node. */
  tone?: "default" | "accent";
}
/** A straight connection between two node ids. */
export interface NetworkConnection {
  from: string;
  to: string;
  /** Whether a signal travels from `from` to `to`. Default true. */
  signal?: boolean;
  /** Seconds for this signal to cross; defaults to the illustration's duration. */
  duration?: number;
  /** Seconds before this signal starts; defaults to an even stagger. */
  delay?: number;
}

const NODE_RADIUS = 8;
const SIGNAL_RADIUS = 4;

/**
 * A lightweight network drawing: nodes and connections supplied as data, with
 * optional signals travelling along the connections. Decorative unless it has
 * a label. The animation is illustrative: it never represents live activity.
 */
export function NetworkIllustration({
  nodes,
  connections,
  width = 480,
  height = 320,
  label,
  description,
  motion = "auto",
  duration = 3,
  paused,
  onPausedChange,
  id,
  className,
}: {
  nodes: NetworkNode[];
  connections: NetworkConnection[];
  /** Width of the viewBox; the drawing scales to its container. */
  width?: number;
  /** Height of the viewBox. */
  height?: number;
  /** Makes the drawing informative: an image with this accessible name. Omitted, it is decorative and hidden from assistive technology. */
  label?: string;
  /** With a label, a longer description of what the drawing shows. */
  description?: string;
  /** auto: signals travel where connections carry one, with a pause control. static: the same drawing without motion. */
  motion?: "auto" | "static";
  /** Seconds for a signal to cross a connection. */
  duration?: number;
  /** Whether the user has paused the animation; pass with onPausedChange to control it or share it between illustrations. */
  paused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  id?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useDomId("m-network-title");
  const descId = useDomId("m-network-desc");
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const links = connections.flatMap((connection) => {
    const from = byId.get(connection.from);
    const to = byId.get(connection.to);
    return from && to ? [{ ...connection, a: from, b: to }] : [];
  });
  const carriers = links.filter((link) => link.signal !== false);
  const animated = motion === "auto" && carriers.length > 0;
  const { reason, reduced, userPaused, toggle } = usePlayback(ref, {
    paused,
    onPausedChange,
    enabled: animated,
  });
  const informative = Boolean(label);
  return (
    <div
      ref={ref}
      id={id}
      className={cx("m-network", className)}
      {...componentRoot("NetworkIllustration")}
      data-motion={motion === "static" ? "static" : undefined}
      data-paused={animated ? (reason ?? undefined) : undefined}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        {...(informative
          ? {
              role: "img",
              "aria-labelledby": titleId,
              "aria-describedby": description ? descId : undefined,
            }
          : { "aria-hidden": true, focusable: false })}
      >
        {informative && <title id={titleId}>{label}</title>}
        {informative && description && <desc id={descId}>{description}</desc>}
        {links.map((link, index) => (
          <line
            key={`${link.from}:${link.to}:${index}`}
            className="m-network-link"
            x1={link.a.x}
            y1={link.a.y}
            x2={link.b.x}
            y2={link.b.y}
          />
        ))}
        {animated &&
          !reduced &&
          carriers.map((link, index) => {
            const time = link.duration ?? duration;
            const delay = link.delay ?? -((index * time) / carriers.length);
            return (
              <circle
                key={`${link.from}:${link.to}:${index}`}
                className="m-network-signal"
                r={SIGNAL_RADIUS}
                style={
                  {
                    "--m-signal-from": `${link.a.x}px ${link.a.y}px`,
                    "--m-signal-to": `${link.b.x}px ${link.b.y}px`,
                    animationDuration: `${time}s`,
                    animationDelay: delay ? `${delay}s` : undefined,
                  } as CSSProperties
                }
              />
            );
          })}
        {nodes.map((node) => (
          <circle
            key={node.id}
            className="m-network-node"
            cx={node.x}
            cy={node.y}
            r={NODE_RADIUS}
            data-tone={node.tone === "accent" ? "accent" : undefined}
          />
        ))}
        {nodes.map(
          (node) =>
            node.label && (
              <text
                key={node.id}
                className="m-network-label"
                x={node.x}
                y={node.y + NODE_RADIUS + 16}
                textAnchor="middle"
              >
                {node.label}
              </text>
            ),
        )}
      </svg>
      {animated && !reduced && (
        <button type="button" className="m-network-toggle" onClick={toggle}>
          {userPaused ? "Play animation" : "Pause animation"}
        </button>
      )}
    </div>
  );
}

export type BackgroundPatternShape = "hexagon" | "grid" | "dots";
export type BackgroundPatternFade = "none" | "start" | "end" | "center";

export interface BackgroundPatternProps {
  /** default "hexagon" */
  shape?: BackgroundPatternShape;
  /** neutral: the strong line colour, faint. brand: the link colour. default "neutral" */
  tone?: "neutral" | "brand";
  /**
   * Where the pattern fades out. start / end: towards the inline start or end
   * (towards the top on narrow screens, where content stacks); center: clear
   * behind centred content such as an auth panel. default "none"
   */
  fade?: BackgroundPatternFade;
  /** The root element's id. */
  id?: string;
  /** Layout only. */
  className?: string;
}

const PATTERN_TILES: Record<
  BackgroundPatternShape,
  { width: number; height: number; path: string }
> = {
  hexagon: {
    width: 108,
    height: 124,
    path: "M18 0H54L72 31 54 62H18L0 31Z M72 31H108L126 62 108 93H72L54 62Z M18 62H54L72 93 54 124H18L0 93Z",
  },
  grid: { width: 40, height: 40, path: "M40 0H0V40" },
  dots: {
    width: 24,
    height: 24,
    path: "M12 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z",
  },
};

/**
 * A decorative, repeating line pattern that fills its positioned container,
 * coloured from tokens. Pass it to a Hero or AuthLayout `decoration`; it is
 * always hidden from assistive technology.
 */
export function BackgroundPattern({
  shape = "hexagon",
  tone = "neutral",
  fade = "none",
  id,
  className,
}: BackgroundPatternProps) {
  const patternId = useDomId("m-pattern-");
  const tile = PATTERN_TILES[shape];
  return (
    <div
      id={id}
      className={cx("m-pattern", className)}
      {...componentRoot("BackgroundPattern")}
      data-shape={shape}
      data-tone={tone}
      data-fade={fade === "none" ? undefined : fade}
      aria-hidden="true"
    >
      <svg width="100%" height="100%" focusable="false">
        <defs>
          <pattern
            id={patternId}
            width={tile.width}
            height={tile.height}
            patternUnits="userSpaceOnUse"
          >
            <path d={tile.path} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}
