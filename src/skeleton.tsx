import type { CSSProperties } from "react";
import { componentRoot, cx } from "./internal.js";

export function Skeleton({
  id,
  className,
  variant = "text",
  lines = 1,
  width,
  height,
  label = "Loading",
}: {
  id?: string;
  className?: string;
  /** text (default): lines of body text. block: a rectangle, such as a chart, image or panel. circle: an avatar or icon. */
  variant?: "text" | "block" | "circle";
  /** Number of text lines (variant text, default 1). With more than one, the last is shorter, like the end of a paragraph. */
  lines?: number;
  /** CSS width, such as "12rem" or "60%". Defaults to the full width (text and block) or 40px (circle). */
  width?: string;
  /** CSS height of a block or circle. Defaults to 120px (block) or the width (circle). */
  height?: string;
  /** Text read by screen readers in place of the shapes (default "Loading"). Pass "" for every skeleton but one in a group, so the label is read once. */
  label?: string;
}) {
  const size: CSSProperties = {
    inlineSize: width,
    blockSize: variant === "text" ? undefined : height,
  };
  return (
    <div
      id={id}
      className={cx("m-skeleton", className)}
      {...componentRoot("Skeleton")}
      data-variant={variant === "text" ? undefined : variant}
      style={size}
    >
      {label && <span className="m-sr-only">{label}</span>}
      {variant === "text" ? (
        Array.from({ length: Math.max(1, Math.floor(lines)) }, (_, i) => (
          <span key={i} className="m-skeleton-shape" aria-hidden="true" />
        ))
      ) : (
        <span className="m-skeleton-shape" aria-hidden="true" />
      )}
    </div>
  );
}
