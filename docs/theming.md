# Theming

Mortar's look comes from tokens in [`src/tokens.css`](../src/tokens.css), in three layers:

1. **Brand contract.** A brand declares `--m-brand-l-*` (light), `--m-brand-d-*` (dark) and the brand fonts (`--m-brand-font`, `--m-brand-font-heading`, `--m-brand-font-emphasis`, `--m-brand-font-emphasis-style`), and nothing else. Every value is optional.
2. **Appearance.** Light and dark resolve the contract into the live tokens (`--m-primary`, `--m-link`, …) and into the `--m-inv-*` tokens that inverse sections use. So dark mode and `tone="inverse"` never need brand-specific CSS.
3. **Scales.** Type, space, radius, sizing, density and stacking. These are appearance-independent.

Components only read the live `--m-*` tokens. Never style components directly; change tokens.

## Choosing a brand, appearance, density and look

```tsx
<ThemeProvider brand="green" initialAppearance="system" density="compact">
  <App />
</ThemeProvider>
```

ThemeProvider writes `data-mortar-brand`, `data-mortar-appearance`, `data-mortar-density`, `data-mortar-shape`, `data-mortar-surface`, `data-mortar-headings` and `data-mortar-scale` on the document root, or on a wrapper with `scope="container"`. Menus, listboxes and dialogs opened inside a container keep its theme. A container also mounts an overlay host: Modal, ConfirmDialog and SlideOver `portal="contained"` render into that host so the backdrop and panel stay inside the wrapper (for embedded widgets) instead of covering the host page. The default `portal="document"` still uses the page-level dialog portal.

## Adding a brand

### In CSS

A brand is one rule. This is enough; everything else derives from it:

```css
[data-mortar-brand="acme"] {
  --m-brand-l-primary: #1d4ed8;
  --m-brand-l-on-primary: #ffffff;
  --m-brand-d-primary: #93c5fd;
  --m-brand-d-on-primary: #0b1f4d;
}
```

```tsx
<ThemeProvider brand="acme">…</ThemeProvider>
```

The full contract, for each of `l` (light) and `d` (dark):

| Token                               | Default when omitted                                |
| ----------------------------------- | --------------------------------------------------- |
| `--m-brand-*-primary`               | Neutral (black in light, white in dark)             |
| `--m-brand-*-primary-hover`         | `primary` mixed 85% with ink                        |
| `--m-brand-*-primary-active`        | `primary` mixed 72% with ink                        |
| `--m-brand-*-on-primary`            | Neutral (white in light, black in dark)             |
| `--m-brand-*-accent` / `-on-accent` | `primary` / `on-primary`                            |
| `--m-brand-*-focus`                 | `primary`                                           |
| `--m-brand-*-link`                  | `primary` in light, ink in dark                     |
| `--m-brand-*-selected`              | `primary` tinted into the page (8% light, 10% dark) |
| `--m-brand-*-paper`                 | `#ffffff` in light, `#000000` in dark               |
| `--m-brand-*-surface`               | `#ffffff` in light, `#0e0e10` in dark               |
| `--m-brand-*-sunken`                | `#f5f5f7` in light, `#1c1c1e` in dark               |
| `--m-brand-*-ink`                   | `#000000` in light, `#f5f5f7` in dark               |
| `--m-brand-*-secondary`             | `#3a3a3c` in light, `#c7c7cc` in dark               |
| `--m-brand-*-muted`                 | `#6e6e73` in light, `#98989d` in dark               |
| `--m-brand-*-line`                  | `#e5e5ea` in light, `#29292c` in dark               |
| `--m-brand-*-line-strong`           | `#8b8b90` in light, `#727278` in dark               |
| `--m-brand-*-accent-gradient`       | None: accent fills are the flat `accent`            |

And once for both appearances:

| Token                           | Default when omitted                   |
| ------------------------------- | -------------------------------------- |
| `--m-brand-font`                | `--m-font` (the system stack)          |
| `--m-brand-font-heading`        | `--m-font-heading`, else the body font |
| `--m-brand-font-emphasis`       | The heading's font                     |
| `--m-brand-font-emphasis-style` | `normal` (upright)                     |

Hover and active mix towards **ink** (darker in light, lighter in dark), so text on them keeps at least the contrast it has on `primary`. Check `on-primary` against `primary` yourself (4.5:1 or more); Mortar's own brands are tested in `tests/tone-contrast.test.mjs`.

A brand never inherits values from an outer brand: every `[data-mortar-brand]` starts from an empty contract.

### Surfaces

`paper` is the page, `surface` is cards, panels and raised controls, and `sunken` is wells, muted bands and hover fills. Inverse bands use the other appearance's surfaces: a brand with a navy dark page (`--m-brand-d-paper: #0b1f3a`) gets navy inverse bands on light pages too. Without a brand surface, an inverse band on a light page keeps `#000000` / `#1c1c1e` / `#1c1c1e`, and on a dark page `#f5f5f7` / `#ffffff` / `#ffffff`. `selected` is tinted into the brand's page.

Status colours stay Mortar's, and so do text and line colours unless the brand sets them, so a tinted surface is the brand's contrast responsibility. Muted text and danger are the lowest text, and strong lines (control borders, 3:1) the lowest overall: on a navy dark page, `#0b1f3a` (paper), `#0d2341` (surface) and `#0f2848` (sunken) keep every text and status colour at 4.5:1 and strong lines at 3:1, but a lighter sunken such as `#143156` drops strong lines to 2.7:1, and `#16365f` drops muted text to 4.2:1. The brand builder's contrast table checks text, secondary and muted text, links and strong lines on all three surfaces.

### Text and lines

A tinted page usually wants tinted text: cool greys on a warm cream or slate page read as a mismatch. `ink` (body text and headings), `secondary` (descriptions, navigation and footer links), `muted` (hints, captions and metadata), `line` (hairline dividers) and `lineStrong` (control borders) are optional brand tokens. Every component reads them through `--m-ink`, `--m-secondary`, `--m-muted`, `--m-line` and `--m-line-strong`, so MarketingHeader navigation, Footer links and body text follow the brand with no CSS of their own. Inverse bands use the other appearance's values, as with surfaces. Hover and active primary states mix towards the brand's ink.

```ts
const brand = {
  dark: {
    paper: "#1b2128",
    surface: "#1f262e",
    sunken: "#232a31",
    ink: "#f7efdf", // cream
    secondary: "#e3dccd",
    muted: "#c1beb7",
  },
};
```

Each text colour needs 4.5:1 on paper, surface and sunken, and `lineStrong` 3:1; `line` is decorative. Status colours still don't change, so keep the sunken surface where success, warning and danger text pass too. On a cream page (`#f9f5ed`), a sunken of `#efe8db` drops Mortar's success text to 4.4:1 and its strong lines to 2.8:1, while `#f2ece1` with a darker `lineStrong` such as `#80766b` passes. `tests/tone-contrast.test.mjs` checks a warm brand like this, and the brand builder checks yours.

### Accent gradients

`accentGradient` (`--m-brand-*-accent-gradient`) is an optional fill for components that opt in: Button and ActionLink `variant="accent"`, and `tone="accent"` on CallToAction, Hero and Banner. Everything else, including the derived hover, active and selected colours, keeps reading the flat `accent`, which should be a colour close to the gradient.

```css
[data-mortar-brand="sunset"] {
  --m-brand-l-accent: #c2410c;
  --m-brand-l-on-accent: #ffffff;
  --m-brand-l-accent-gradient: linear-gradient(90deg, #c2410c, #9a3412);
}
```

- The value is a `linear-gradient()`, `radial-gradient()` or `conic-gradient()`, or a `repeating-` form, with at least two colour stops. Angles, positions, percentages and keywords such as `to right` are allowed; `url()` and other images are not.
- The appearance exposes it as `--m-accent-fill`, an image. Without a gradient it is a flat gradient of `--m-accent`, so paint it as `background-image: var(--m-accent-fill)` over `background-color: var(--m-accent)`. It is not a colour and cannot be used where one is expected. Inverse bands use `--m-inv-accent-fill`, from the other appearance.
- Text on it is `on-accent`, which must reach 4.5:1 against **every** stop. `tests/tone-contrast.test.mjs` checks a sample gradient brand, and the brand builder checks yours stop by stop.
- In an accent band, copy and links use `on-accent`, primary actions invert (an `on-accent` button with accent text, the same pair) and secondary actions are outlined. Media and Hero previews keep the page's colours.

### Fonts

`fonts: { body, heading }` (`--m-brand-font`, `--m-brand-font-heading`) are font-family lists, the same in light and dark. They apply wherever the brand does, including a container-scoped ThemeProvider. Headings (`h1`–`h6` inside Mortar) and component titles use the heading font; without one they keep the body font. Mortar loads no font files: load them in your app (for example with `@font-face` or your framework's font loader) and name them here. An entry may be a bare `var(--name)`, as framework font loaders such as `next/font` hand out (`var(--font-inter), system-ui, sans-serif`); a `var()` with a fallback, `url()` and `local()` are rejected.

`fonts.emphasis` and `fonts.emphasisStyle` (`--m-brand-font-emphasis`, `--m-brand-font-emphasis-style`) style the emphasised phrase in a marketing heading: the `emphasis` prop on Hero, Section, HeaderSection, ContentSection, FeatureSection, ProcessSteps, ContactSection and CallToAction. `emphasis` is a font-family list like the others; `emphasisStyle` is `normal` or `italic`. Without them the phrase keeps the heading's font, upright, and is marked by the link colour alone. A serif italic accent, for example:

```ts
const brand = {
  light: { link: "#973e2b" },
  dark: { link: "#eea689" },
  fonts: { emphasis: '"Fraunces", Georgia, serif', emphasisStyle: "italic" },
};
// <Section title="You talk to me. I do the building." emphasis="I do the building." />
```

### Shape and surface

Colour and fonts alone leave every brand with the same silhouette. `shape` and `surface` change it. Each is a short list of presets, tested in light, dark and inverse sections, so any combination stays accessible:

| `shape`          | Corners                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| `soft` (default) | 2, 4, 8, 12 and 16px across the radius scale                                                              |
| `square`         | No rounding                                                                                               |
| `crisp`          | 1, 2, 4, 6 and 8px: half of `soft`, for tighter, more precise corners                                     |
| `round`          | 4, 8, 12, 20 and 28px: softer cards and panels                                                            |
| `pill`           | `round`, plus fully rounded buttons, fields, segmented controls, pill tabs and pagination (not textareas) |

| `surface`            | Content cards (Card, tables, lists, metric cards, pricing plans, testimonials, link cards …)                          |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `bordered` (default) | A line on the surface colour                                                                                          |
| `raised`             | The line plus a soft shadow                                                                                           |
| `flat`               | No line (it stays transparent, so forced-colours mode still outlines cards), filled with the recessed `sunken` colour |

Dialogs, menus, popovers and toasts keep their own floating style under every surface. Set both on the brand, or on ThemeProvider, whose props win:

```tsx
<ThemeProvider
  brand="acme"
  brandTokens={{ light: { primary: "#1d4ed8" }, shape: "pill", surface: "raised" }}
>
```

```tsx
<ThemeProvider brand="acme" shape="square" surface="flat">
```

Any other value throws, like an invalid colour. `brandToCss`, `brandToStyle` and `registerBrand` carry colours and fonts only, so with those set `shape` and `surface` on ThemeProvider (or the `data-mortar-shape` and `data-mortar-surface` attributes yourself). A nested ThemeProvider uses its own shape and surface, not its parent's.

Components read the shape through the radius scale and `--m-radius-control` (controls only, `pill`), and the surface through `--m-card-border`, `--m-card-fill` and `--m-card-shadow`. Don't set those on components; pick a preset.

### Headings and scale

Type changes a brand's voice as much as its fonts do. Two more presets set it:

| `headings` | Titles and headings                                                                            |
| ---------- | ---------------------------------------------------------------------------------------------- |
| `default`  | Each title's own weight (semibold, bold for API titles and prose headings) and tracking        |
| `light`    | Headings in medium and display titles in regular, with looser tracking (0.4× each title's own) |
| `bold`     | Headings and display titles in bold, with tighter tracking (1.25×)                             |

| `scale`   | Display titles: heroes, section, header, page, auth, API and not-found titles, and prices |
| --------- | ----------------------------------------------------------------------------------------- |
| `small`   | 0.85× each title's size                                                                   |
| `default` | Each title's own size                                                                     |
| `large`   | 1.15×                                                                                     |

Body text, labels and controls keep density's sizes, and small uppercase labels (navigation groups, menu headings) keep their weight. A light, large serif reads as editorial; bold with `square` reads as utilitarian:

```tsx
<ThemeProvider
  brand="atelier"
  brandTokens={{
    fonts: { heading: '"Fraunces", Georgia, serif' },
    headings: "light",
    scale: "large",
  }}
>
```

They are set and validated like `shape` and `surface`: on the brand or as ThemeProvider props, which win. Titles read `var(--m-weight-heading)` or `var(--m-weight-display)` with their own weight as the fallback, and multiply their size by `--m-scale-display` and their letter-spacing by `--m-tracking-scale`; with no preset they render exactly as before.

### At runtime, from data

For tenant-specific colours from a database or CMS, pass `brandTokens`:

```tsx
<ThemeProvider brand={tenant.slug} brandTokens={tenant.theme}>
```

```ts
tenant.theme = {
  light: { primary: "#1d4ed8", onPrimary: "#ffffff" },
  dark: { primary: "#93c5fd", onPrimary: "#0b1f4d" },
};
```

ThemeProvider renders the brand as an inline `<style>` element beside its content, so it needs a Content Security Policy that allows inline styles (see [Under a strict Content Security Policy](#under-a-strict-content-security-policy)). It is included in server-rendered HTML, so there is no unstyled flash; it updates when the tokens change and is removed with the provider. Overlays opened inside the provider share it, because the rule matches the brand attribute they carry. Brand names may contain only letters, digits and hyphens. Every value is checked, and anything else throws an error that names the key (such as `dark.accent`), so tenant data cannot inject CSS and a value of the wrong kind cannot fail silently:

- **Colours** are hex, a colour name (including `transparent` and `currentcolor`), or `rgb()`, `rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, `color()`, `color-mix()`, `light-dark()` or `var(--name)`. Arguments may nest those functions and `calc()`, `min()`, `max()` or `clamp()`. A gradient, `url()`, top-level `calc()`, `attr()` or `image-set()` is rejected.
- **`accentGradient`** is a gradient whose stops follow the colour rules (see [Accent gradients](#accent-gradients)).
- **Fonts** are family names, quoted names and generic families separated by commas, such as `"Inter", sans-serif`. Functions and `url()` are rejected.
- `;`, `{`, `}`, `<`, `>`, comments and, outside font names, quotes are always rejected.

`isBrandColour`, `isBrandGradient` and `isBrandFont` from `@tonycodes-ui/mortar/brand` run the same checks, for validating a form before you save a tenant's theme.

Outside ThemeProvider, `@tonycodes-ui/mortar/brand` has the same building blocks:

```ts
import {
  brandToCss,
  brandToStyle,
  registerBrand,
} from "@tonycodes-ui/mortar/brand";

brandToCss("acme", theme); // a CSS rule, e.g. for a build step
const dispose = registerBrand("acme", theme); // adds a <style>; reference-counted
brandToStyle(theme); // inline custom properties for one element
```

Inline custom properties apply only to that element's subtree. Menus and dialogs portal outside it, so prefer `brandTokens` or `registerBrand` for anything with overlays.

### Under a strict Content Security Policy

`brandTokens` and `registerBrand` add an inline `<style>` element. Under a policy of `style-src 'self'` without `'unsafe-inline'`, the browser blocks it. The page still renders and `data-mortar-brand` is still set, but no `--m-brand-*` property applies, so the brand silently falls back to Mortar's defaults. The console shows a `style-src` violation. A server-rendered `style` attribute, for example from `brandToStyle` on the server, is blocked in the same way (`style-src-attr`).

**For brands you know at build time, ship the brand as a stylesheet.** `brandToCss` returns the same rule `brandTokens` injects. Write it into your CSS at build time, import it after Mortar's styles, and give ThemeProvider the brand name only:

```ts
// scripts/brand-css.mjs, run before your build (for example in "prebuild")
import { writeFileSync } from "node:fs";
import { brandToCss } from "@tonycodes-ui/mortar/brand";
import { acme } from "../src/brand.js"; // a BrandDefinition

writeFileSync("src/brand.generated.css", `${brandToCss("acme", acme)}\n`);
```

```css
@import "@tonycodes-ui/mortar/styles.css";
@import "./brand.generated.css";
```

```tsx
<ThemeProvider brand="acme">…</ThemeProvider> {/* no brandTokens */}
```

A same-origin stylesheet satisfies `style-src 'self'`, and the rule is identical to the injected one, so overlays, inverse bands and container-scoped providers behave the same. `brandToCss` validates the definition exactly as `brandTokens` does, so a bad value fails the build instead of the page. To keep a checked-in stylesheet in step with the definition, compare them in a test: `expect(readFileSync("src/brand.generated.css", "utf8").trim()).toBe(brandToCss("acme", acme))`.

**For tenant brands loaded at runtime** (from a database or CMS), `brandTokens` needs the policy to allow the inline style:

- **`'unsafe-inline'` in `style-src`.** This is simplest, but it allows any inline style.
- **A hash of the exact rule** (`'sha256-…'`). This is brittle: any change to the palette changes the hash.
- **Serve each tenant's rule as a stylesheet instead**, for example from a route that returns `brandToCss(tenant.slug, tenant.theme)` as `text/css`, linked with `<link rel="stylesheet">`. Tenant data is validated by `brandToCss`, so it cannot inject other CSS.

Mortar's own styles and the no-JavaScript appearance fallback are ordinary stylesheet rules and need nothing beyond `style-src 'self'`.

### With the brand builder

The playground's [brand builder](https://mortar.tony.codes/playground/?page=brand) (`/playground/?page=brand`) designs a brand against this contract. Start from a preset, set the light and dark primary pairs, and open Advanced for the optional tokens, surfaces, accent gradient, text and lines; empty fields show the value they derive. Set heading and body fonts, and the shape, surface, headings and display size, below. Light and dark previews, each with an inverse band, an accent band, an accent button, a heading sample and overlays, update as you type, and a table checks contrast: 4.5:1 for text on primary, hover, active and accent, for links, text, secondary and muted text on page, surface and sunken, and for on-accent text on the accent fill (every gradient stop) at rest, hover and active; 3:1 for strong lines on page, surface and sunken, and for the focus ring. Copy the result as the CSS rule (from `brandToCss`) or as the `brandTokens` object. The brand is kept in the URL, so a link shares it. To see any playground page in another look, add `shape=`, `surface=`, `headings=` or `scale=` to its URL, for example `?recipe=pricing&shape=pill&surface=raised&headings=light&scale=large`.

## Marketing surfaces and illustrations

A branded landing page needs no CSS of its own. MarketingPage, MarketingHeader, Hero, Footer and NetworkIllustration read the same semantic tokens as every other component, so one brand, in CSS or from `brandTokens` at runtime, restyles all of them in both appearances. The [split landing template](../playground/template-pages.tsx) (`?recipe=split-landing`) is composed this way.

| Role                | Token                                                                  | Brand contract                                  | Used by                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Canvas and surfaces | `--m-paper`, `--m-surface`, `--m-sunken`                               | `paper`, `surface`, `sunken`                    | The page; illustration nodes and the pause control on `surface`                                                                      |
| Text                | `--m-ink`, `--m-secondary`, `--m-muted`                                | `ink`, `secondary`, `muted`                     | Titles; the hero description and illustration labels; the tagline, hero note and inline footer                                       |
| Borders             | `--m-line`, `--m-line-strong`                                          | `line`, `lineStrong`                            | Header and inline-footer rules and the tagline divider; illustration connections and node outlines on `line-strong`, which keeps 3:1 |
| Emphasis            | `--m-link`, `--m-brand-font-emphasis`, `--m-brand-font-emphasis-style` | `link`, `fonts.emphasis`, `fonts.emphasisStyle` | `emphasis` on Hero and the section components. On an accent band or a background hero it takes the band's text colour instead        |
| Accent              | `--m-accent`, `--m-accent-fill`                                        | `accent`, `accentGradient`                      | Accent nodes and travelling signals; `tone="accent"` on Hero, CallToAction and Banner; `variant="accent"` buttons                    |
| Focus               | `--m-focus`                                                            | `focus`                                         | Every link and button, including the illustration's pause control                                                                    |

Emphasis uses the brand's `link` colour because link is the brand's text-safe colour. Accent is a fill and may be too light or too dark to read as text. In the neutral brand, link is ink, so an emphasised phrase looks like the rest of the title and keeps only its `<em>` meaning. Set `link` to give it a colour.

Emphasis is the one role with its own brand fonts (`fonts.emphasis`, `fonts.emphasisStyle`; see [Fonts](#fonts)); every other role above reuses a token the kit already had. If your brand needs a role that is missing, raise it as an issue rather than styling around it.

### Your own SVG

Draw your own illustration with the same tokens so it follows the brand and appearance: `fill="var(--m-accent)"`, `stroke="var(--m-line-strong)"`, or Tailwind's `fill-accent` and `stroke-line` on your own elements. Give decorative SVG `aria-hidden="true"`, and give informative SVG `role="img"` and a `<title>`. Pause any motion under `prefers-reduced-motion`, and let people pause it.

### What you can extend

Supported extension points:

- **The brand contract.** CSS `--m-brand-*` values, or `brandTokens` and `ThemeProvider` (including `scope="container"` for one branded region).
- **Props and slots.** Logos stay your own assets, passed through `logo`. Also `controls`, `action`, `tagline`, Hero `children`, `images`, `background` and `note`, MarketingPage `header`, `footer` and children, and NetworkIllustration's `nodes` and `connections`.
- **`className` for layout only.** Margins, grid placement and a maximum width on a component's root.
- **The scales and Tailwind utilities** in your own markup (above and below).

Not supported, and flagged by `mortar audit` where it can see them:

- Selectors on `.m-*` classes or `[data-m-component]` (`css-override`)
- Tailwind arbitrary variants into the kit (`class-override`)
- Raw colours on Mortar components (`raw-colour`)
- Styling by state attributes such as `data-paused`, which are for tests and scripts

## Icons

Every product uses one icon library: [Lucide](https://lucide.dev) (`lucide-react`). It is an optional peer dependency, so Mortar never installs it for you, and the kit's own components don't import it:

```sh
npm install lucide-react
```

Icons go in a component's icon slot, never beside it in your own markup: Button and Dropdown `icon`, Input `leadingIcon` and `trailingIcon`, and the `icon` of an item in ButtonGroup, Dropdown, Tabs, TabNav, Sidebar and Navbar links, CommandPalette, MetricGroup, FeatureGrid, AttachmentList, PageHeading `meta`, ProviderButtons, Footer `social` and EmptyState. Pass the icon with no props:

```tsx
import { Plus, Search } from "lucide-react";

<Button icon={<Plus />}>New project</Button>
<Input label="Search" leadingIcon={<Search />} />
```

The slot does the rest:

- **Size.** The slot sets the icon's width and height from `--m-icon` (16px), or from its own size where the design needs a larger mark, such as FeatureGrid and EmptyState. Don't pass `size`, `width`, `height` or a sizing `className`; the slot overrides them.
- **Colour.** Lucide strokes with `currentColor`, so an icon takes its control's text colour in every tone, state and appearance. Don't pass `color`.
- **Accessibility.** Icons are decorative. The slot is `aria-hidden`, so the icon adds nothing to the accessible name, and the control's text or `label` names it. An `iconOnly` Button, ButtonGroup item or Dropdown still takes its label, which becomes the accessible name. An icon whose meaning isn't in nearby text needs that text, not an `aria-label` on the svg.

Lucide's default stroke width (2 on its 24px grid) reads slightly heavier than Mortar's internal glyphs at 16px. Keep one weight across the product. If a brand wants a lighter line, set it once at the root with Lucide's `LucideProvider` (lucide-react 1.1 and later), not per icon:

```tsx
import { LucideProvider } from "lucide-react";

<ThemeProvider brand="harbour">
  <LucideProvider strokeWidth={1.5}>
    <App />
  </LucideProvider>
</ThemeProvider>;
```

Don't mix icon sets: two libraries draw at different weights, corners and grids, and the product stops looking like one brand. `mortar audit` warns when an app imports more than one (`icon-libraries`). Mortar keeps a few glyphs of its own (chevrons, close, check and the like) inside its components; they are not exported and need no library.

## Appearance before JavaScript runs

Until ThemeProvider sets `data-mortar-appearance` (during server rendering, or with JavaScript off), Mortar follows the operating system's colour scheme, so dark-mode users don't see a light flash. To always start light, render `data-mortar-appearance="light"` on `<html>`.

## Embedding in a shadow root

An embedded widget can load Mortar inside an open shadow root so the host page's CSS cannot reach it and Mortar's cannot leak out. Put the built stylesheet in a `<style>` (or a constructed stylesheet) inside the shadow root, render into an element there, and wrap the widget in `ThemeProvider scope="container"`. `tests/browser/shadow-root.spec.mjs` runs this against a page with hostile `button`, `h2` and font rules and no Mortar CSS (fixture in `tests/browser/fixtures/shadow`).

What works:

- **Tokens and theme.** Brand, appearance, density, shape and surface resolve from the container's `data-mortar-*` attributes. The scales (spacing, radius, control height, z-index, motion) are declared on `:root, :host`, so they resolve inside a shadow root with no Mortar CSS on the page. No token is set on the page itself.
- **Isolation.** Page rules, including `!important` ones, do not restyle the widget, and the widget's rules do not restyle the page. Inherited properties (`color`, `font-family`) still cross the boundary, and Mortar sets its own on the container.
- **Contained overlays.** Modal, ConfirmDialog and SlideOver with `portal="contained"` render inside the shadow root, in the container's overlay host. Focus moves in, Tab and Shift+Tab stay inside, Escape closes and focus returns to the opener. A ConfirmDialog opened over a SlideOver takes the keyboard until it closes.
- **In-flow controls.** Button, Tabs (arrow keys included), QuantityStepper, MenuList, ShoppingCart and LauncherBar behave as they do in the document.

What does not work:

- **Body-portalled overlays.** Dropdown, Listbox, Combobox, Popover, the date pickers and any dialog left on the default `portal="document"` are rendered by Headless UI under `document.body`, outside the shadow root. They get the container's theme attributes but none of Mortar's styles, so they appear unstyled. Inside a shadow root, use `portal="contained"` for dialogs and avoid these menus, or also load the stylesheet on the page and accept that it is no longer isolated.
- **Fonts.** `@font-face` rules inside a shadow root are ignored by browsers. Declare brand fonts on the host page.
- **`rem` and viewport units.** `rem` follows the host page's root font size, which a third-party page may have changed. Mortar sizes in `px`; Tailwind utilities in your own widget code use `rem`.

Not yet checked: Accordion and CodeTabs arrow-key navigation and Toaster's focus hand-off look elements up from `document`, so expect them to need the same fix Tabs had. A closed (`mode: "closed"`) shadow root is untested.

A widget that is a bar when closed and a full-height sheet when open sizes the container itself: give the ThemeProvider a class that is `position: fixed; inset: auto 0 0` when closed and `inset: 0` when open, pad its bottom by `env(safe-area-inset-bottom)` while closed, put a `LauncherBar position="static"` inside it, and open a `SlideOver side="bottom" size="full" portal="contained"`. The fixture does exactly this.

## Scales

Override these on `:root` or on any container to retheme shape and rhythm:

- **Type:** `--m-font`, `--m-font-heading` (headings and component titles; unset by default, so they keep the body font), `--m-mono`, `--m-weight-regular|medium|semibold|bold`, `--m-tracking-display|heading|body|caps`, `--m-leading-display|heading|body`.
- **Space:** `--m-space-1|2|3|4|6|8|10|12` (4px to 48px).
- **Radius:** `--m-radius-xs|sm`, `--m-radius`, `--m-radius-lg|xl|full`.
- **Sizing and density:** `--m-control`, `--m-pad`, `--m-font-size`, `--m-row-pad`, `--m-icon`. `data-mortar-density="compact" | "spacious"` adjusts these.
- **Stacking:** `--m-z-sticky|overlay|popover|toast|skip`.
- **Safe area:** `--m-safe-top`, `--m-safe-right`, `--m-safe-bottom` and `--m-safe-left` are `env(safe-area-inset-*, 0px)`, so they are 0 when the viewport has no notch, home indicator or rounded corner. `.m-safe-area-t`, `.m-safe-area-r`, `.m-safe-area-b` and `.m-safe-area-l` pad that edge; `SafeArea` applies the same classes. `m-safe-area-standalone` pads the top only under `display-mode: standalone`, for a sticky header in an installed app. These tokens are not colours, so light and dark are unchanged, and they are not motion, so `prefers-reduced-motion` does not affect them. Add `viewport-fit=cover` to the viewport meta for a device to report the insets.
- **Motion:** `--m-duration-fast` (120ms: control states and overlays leaving), `--m-duration` (160ms: overlays entering), `--m-duration-slow` (200ms: the navigation drawer, and SlideOver leaving), `--m-duration-panel` (280ms: SlideOver entering) and `--m-ease`, with `--m-ease-enter` (a strong ease-out) and `--m-ease-leave` (an ease-in that speeds up as it goes) for SlideOver. All four durations are `0ms` under `prefers-reduced-motion: reduce`, and one shared rule also removes every Mortar transition and animation there.

What follows the scales, and what does not:

- **Weight:** every component font weight reads `--m-weight-*`.
- **Radius:** every component corner reads the radius scale: 2, 4, 8, 12, 16 and 999px corners read the matching `--m-radius-*` token, and in-between corners (5, 6, 7 and 10px, and CodeBlock and PreviewFrame) are fractions of `--m-radius`, so `shape` reshapes them too. Controls read `var(--m-radius-control, var(--m-radius))`. Circles (`50%`), the phone frame of MockWindow and chart marks stay fixed.
- **Tracking:** display titles and big numbers read `--m-tracking-display`, headings `--m-tracking-heading`, uppercase labels `--m-tracking-caps`, and text that resets to normal reads `--m-tracking-body`. Titles tuned to other values, such as the hero's `-0.045em` or section titles' `-0.035em`, stay fixed.
- **Leading:** display titles read `--m-leading-display`, testimonial quotes `--m-leading-heading`, and long-form text `--m-leading-body`. Other line heights stay fixed, including compact table and calendar text at 1.3, which does not follow `--m-leading-heading`.
- **Space:** component padding, gaps and margins do not read `--m-space-*` yet. Use the space scale in your own layouts.
- **Motion:** every transition reads the duration tokens. Controls (buttons, fields, select, Checkbox, Switch, tabs, SegmentedControl, pagination, chips and navigation links) ease colour, background, border and shadow; the focus ring stays instant. Overlays use Headless UI's `transition` states: Modal and ConfirmDialog fade the backdrop and fade and scale the panel, SlideOver and the mobile navigation slide from their edge, and Dropdown, Listbox and Combobox options, flyouts, Popover and CommandPalette fade with a small offset, and Tooltip fades. A toast slides up and fades in, and a dismissed one fades out before it is removed. Contained dialogs (`portal="contained"`) ease in, and on close stay mounted until they have eased out. SlideOver's `onAfterClose` says when its panel has gone, so a close that changes the route can wait for the slide-out. Set the four durations to `0ms` on `:root` to turn motion off everywhere (portalled overlays read them from `:root`, not from the container that opened them).

## Tailwind utilities

`@tonycodes-ui/mortar/styles.css` maps tokens into Tailwind's theme, so utilities follow a retheme:

- **Colours:** `paper`, `surface`, `sunken`, `ink`, `secondary`, `muted`, `line`, `primary`, `on-primary`, `accent`, `on-accent`, `focus`, `link`, `selected`, `success`, `warning`, `danger`, `info`. For example `bg-primary` or `text-muted`.
- **Radius:** `rounded-m-xs`, `rounded-m-sm`, `rounded-m`, `rounded-m-lg`, `rounded-m-xl`, `rounded-m-full`. Tailwind's own `rounded-sm/md/lg` keep their usual sizes.
- **Shadow:** `shadow-float`.
- **Tracking:** `tracking-display`, `tracking-heading`, `tracking-caps`.
- **Fonts:** `font-sans` (a brand's body font, else `--m-font`), `font-heading` (the brand's heading font, else `--m-font-heading`, else the body font) and `font-mono`.
- **Weights:** `font-medium`, `font-semibold` and `font-bold` follow `--m-weight-*`.
