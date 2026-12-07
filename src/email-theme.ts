/* Email theme. Email clients cannot read Mortar's stylesheet: Gmail drops CSS
   variables and Outlook for Windows renders with Word. So an email takes its
   colours and fonts as literal values, resolved here from a brand the way
   tokens.css resolves it for the light appearance: omitted values keep
   Mortar's defaults or derive from primary, and derived colours
   (color-mix(in oklab, …)) are computed in JS. tests/email.test.mjs checks
   the defaults against tokens.css. */

import {
  isBrandFont,
  type BrandAppearanceTokens,
  type BrandDefinition,
} from "./brand.js";
import { hex, mix, parseColour } from "./colour.js";

/**
 * An app's named email colours. The email components use these names, so an
 * app's values live in one place: the palette it gives `emailTheme`.
 */
export interface EmailPalette {
  /** The button's fill. */
  primary: string;
  /** The button's hover and pressed fill, in web previews only: mail clients get no hover styles. */
  primaryHover: string;
  /** The button's label. */
  onPrimary: string;
  /** Links, which are always underlined. */
  link: string;
  heading: string;
  text: string;
  /** Details and the footer. It needs 4.5:1 on both `surface` and `background`. */
  mutedText: string;
  /** The card's border and the lines between rows and sections. */
  border: string;
  /** The page behind the card, and the fill of codes and callouts. */
  background: string;
  /** The message card. */
  surface: string;
  /** Decoration only, such as a bar or a logo mark. Never text. */
  accent: string;
}

/** Literal colours (#rrggbb) and font stacks for an email. */
export interface EmailTheme extends EmailPalette {
  /** The brand's paper, which `selected` is mixed with. */
  paper: string;
  /** Recessed areas such as a one-time code; the same as `background`. */
  sunken: string;
  /** The same as `border`. */
  line: string;
  /** The same as `text`. */
  ink: string;
  /** Supporting text such as cost lines; the palette's `text` when it sets one. */
  secondary: string;
  /** The same as `mutedText`. */
  muted: string;
  onAccent: string;
  /** A tint of primary on the paper, for highlighted rows and callouts. */
  selected: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
  /** Body font stack, ending in fonts every email client has. */
  font: string;
  /** Heading font stack; the body stack unless the brand sets one. */
  fontHeading: string;
  mono: string;
}

/* The light defaults in tokens.css. */
const DEFAULTS = {
  paper: "#ffffff",
  surface: "#ffffff",
  sunken: "#f5f5f7",
  line: "#e5e5ea",
  ink: "#000000",
  secondary: "#3a3a3c",
  muted: "#6e6e73",
  primary: "#000000",
  onPrimary: "#ffffff",
  success: "#1f7a36",
  warning: "#945700",
  danger: "#c70014",
  info: "#0060c7",
};
/* The neutral brand's tuned tint and hover (no brand at all). */
const NEUTRAL_SELECTED = "#f2f2f4";
const NEUTRAL_HOVER = "#29292c";

/* Mortar's system stack, plus the fonts Windows and Android mail apps have. */
const SANS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", Times, serif';
const MONO = '"SF Mono", Menlo, Consolas, "Courier New", monospace';
const GENERIC: Record<string, string> = {
  "sans-serif": SANS,
  "system-ui": SANS,
  "ui-sans-serif": SANS,
  serif: SERIF,
  "ui-serif": SERIF,
  monospace: MONO,
  "ui-monospace": MONO,
};

/**
 * A brand font list for email: `var()` entries (which email cannot resolve)
 * and generic families are dropped, and a stack every client has is
 * appended, serif or monospace when the brand's generic family is one.
 */
function fontStack(value: string | undefined, key: string): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  if (!isBrandFont(text))
    throw new Error(
      `Invalid Mortar brand font for fonts.${key}: "${text}". Use family names, quoted names and generic families separated by commas, e.g. "Inter", sans-serif.`,
    );
  let fallback = SANS;
  const names = text
    .split(",")
    .map((name) => name.trim())
    .filter((name) => {
      if (/^var\(/i.test(name)) return false;
      const generic = GENERIC[name.toLowerCase()];
      if (generic) fallback = generic;
      return !generic;
    });
  return [...names, fallback].join(", ");
}

function colour(value: string | undefined, key: string): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  try {
    return hex(parseColour(text));
  } catch {
    throw new Error(
      `Mortar email colours must be literal and opaque, for ${key}: "${text}". Use a hex value, white, black, or rgb(), hsl(), oklab() or oklch().`,
    );
  }
}

/**
 * The email theme for a brand, in its light appearance: emails render light,
 * since most clients ignore or override a dark one. Without a brand, Mortar's
 * neutral defaults. Brand colours must be literal (`var()`, `color-mix()`
 * and `light-dark()` need a browser) and opaque; the accent gradient is not
 * used, as most clients cannot paint one, so accents use the flat `accent`.
 *
 * `palette` sets the email's named colours directly, and wins over the brand.
 * What it omits keeps the brand's value or the default.
 */
export function emailTheme(
  brand?: BrandDefinition,
  palette: Partial<EmailPalette> = {},
): EmailTheme {
  const light = brand?.light ?? {};
  const fromBrand = (key: keyof BrandAppearanceTokens) =>
    colour(light[key], `light.${key}`);
  const fromPalette = (key: keyof EmailPalette) =>
    colour(palette[key], `palette.${key}`);
  const paper = fromBrand("paper") ?? DEFAULTS.paper;
  const ownPrimary = fromPalette("primary") ?? fromBrand("primary");
  const primary = ownPrimary ?? DEFAULTS.primary;
  const onPrimary =
    fromPalette("onPrimary") ?? fromBrand("onPrimary") ?? DEFAULTS.onPrimary;
  const ownText = fromPalette("text");
  const text = ownText ?? DEFAULTS.ink;
  const mutedText = fromPalette("mutedText") ?? DEFAULTS.muted;
  const border = fromPalette("border") ?? DEFAULTS.line;
  const background =
    fromPalette("background") ?? fromBrand("sunken") ?? DEFAULTS.sunken;
  const font = fontStack(brand?.fonts?.body, "body") ?? SANS;
  // A brand, or a palette with its own primary, gets derived tints.
  const branded = brand !== undefined || ownPrimary !== undefined;
  return {
    ...DEFAULTS,
    primary,
    primaryHover:
      fromPalette("primaryHover") ??
      fromBrand("primaryHover") ??
      (branded ? mix(primary, DEFAULTS.ink, 85) : NEUTRAL_HOVER),
    onPrimary,
    link: fromPalette("link") ?? fromBrand("link") ?? primary,
    heading: fromPalette("heading") ?? text,
    text,
    mutedText,
    border,
    background,
    surface: fromPalette("surface") ?? fromBrand("surface") ?? DEFAULTS.surface,
    accent: fromPalette("accent") ?? fromBrand("accent") ?? primary,
    onAccent: fromBrand("onAccent") ?? onPrimary,
    paper,
    sunken: background,
    line: border,
    ink: text,
    secondary: ownText ?? DEFAULTS.secondary,
    muted: mutedText,
    selected:
      fromBrand("selected") ??
      (branded ? mix(primary, paper, 8) : NEUTRAL_SELECTED),
    font,
    fontHeading: fontStack(brand?.fonts?.heading, "heading") ?? font,
    mono: MONO,
  };
}
