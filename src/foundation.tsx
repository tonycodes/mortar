import { NavigationContext, type Navigate } from "./navigation.js";
import { SegmentedControl } from "./inspection.js";
import {
  AsComponentRoot,
  ContainedPortalContext,
  ThemeScopeContext,
  componentRoot,
  type OverlayPortal,
} from "./internal.js";
import { Portal } from "@headlessui/react";
import {
  HEADING_STYLES,
  SHAPES,
  SURFACES,
  TYPE_SCALES,
  brandOption,
  brandToCss,
  type BrandDefinition,
  type Shape,
  type Surface,
  type HeadingStyle,
  type TypeScale,
} from "./brand.js";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type { OverlayPortal, Shape, Surface, HeadingStyle, TypeScale };

export type Appearance = "light" | "dark" | "system";
/**
 * A built-in brand, or the name of one declared in CSS
 * (`[data-mortar-brand="name"]`) or through ThemeProvider's `brandTokens`.
 */
export type Brand = "neutral" | "green" | (string & {});
export type Density = "compact" | "comfortable" | "spacious";
type Theme = {
  appearance: Appearance;
  setAppearance: (value: Appearance) => void;
  brand: Brand;
  density: Density;
  shape: Shape;
  surface: Surface;
  headings: HeadingStyle;
  scale: TypeScale;
};
const ThemeContext = createContext<Theme | null>(null);
export interface ThemeProviderProps {
  children: ReactNode;
  initialAppearance?: Appearance;
  appearance?: Appearance;
  onAppearanceChange?: (value: Appearance) => void;
  /** Connect the application router once for every kit link. A nested provider without it keeps the outer router. */
  navigate?: Navigate;
  brand?: Brand;
  /**
   * Defines `brand` at runtime from data instead of CSS, e.g. a tenant's
   * colours. Rendered as a `<style>` beside the provider's content (and
   * server-rendered); overlays opened inside the provider share it.
   * Omitted values derive from `primary`.
   */
  brandTokens?: BrandDefinition;
  density?: Density;
  /**
   * Corner shape: `square`, `crisp`, `soft` (default), `round` or `pill`. Defaults to
   * `brandTokens.shape`. Written as `data-mortar-shape`.
   */
  shape?: Shape;
  /**
   * How content cards stand off the page: `bordered` (default), `raised` or
   * `flat`. Defaults to `brandTokens.surface`. Written as
   * `data-mortar-surface`.
   */
  surface?: Surface;
  /**
   * Title weight and display tracking: `default`, `light` or `bold`. Defaults
   * to `brandTokens.headings`. Written as `data-mortar-headings`.
   */
  headings?: HeadingStyle;
  /**
   * Display title size: `small`, `default` or `large`. Defaults to
   * `brandTokens.scale`. Written as `data-mortar-scale`.
   */
  scale?: TypeScale;
  /**
   * document writes the root element. container paints a wrapper and leaves
   * the document unchanged; menus, listboxes and dialogs opened inside it keep
   * its theme. Container scope also mounts an overlay host so Modal,
   * ConfirmDialog and SlideOver can use portal="contained" and stay inside
   * the wrapper.
   */
  scope?: "document" | "container";
  /**
   * Container scope only: where menus, listboxes, popovers and navigation
   * flyouts open. document (default) puts them in an element at the end of
   * the body that carries the theme, so a clipped container never cuts them
   * off. contained puts them in the container's overlay host, for an app
   * whose Mortar styles only apply inside the container.
   */
  portal?: OverlayPortal;
  /** On the container wrapper (container scope only). */
  className?: string;
}
const DARK = "(prefers-color-scheme: dark)";
function subscribeToScheme(update: () => void) {
  const media = window.matchMedia(DARK);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}
/**
 * The system colour scheme. The server snapshot is light, and React hydrates
 * with it before switching to the real value, so markup always matches.
 */
function useSystemDark() {
  return useSyncExternalStore(
    subscribeToScheme,
    () => window.matchMedia(DARK).matches,
    () => false,
  );
}
/**
 * A body-level element that receives the container's overlays (menus,
 * listboxes, popovers) so they keep its theme without being clipped by it.
 */
function usePortalHost(enabled: boolean, attributes: Record<string, string>) {
  // Created during the first client render so portals can target it at once.
  const [target] = useState(() => ({
    current:
      typeof document === "undefined" ? null : document.createElement("div"),
  }));
  const host = target.current;
  useLayoutEffect(() => {
    if (!host || !enabled) return;
    host.className = "m-theme-scope";
    for (const [key, value] of Object.entries(attributes))
      host.setAttribute(key, value);
  });
  // Headless UI attaches the host when an overlay opens; remove it with us.
  useEffect(() => () => host?.remove(), [host]);
  return target;
}
/** One provider per application. Selection never requires a hosted account. */
export function ThemeProvider({
  children,
  initialAppearance = "system",
  appearance: controlledAppearance,
  onAppearanceChange,
  navigate,
  brand = "neutral",
  brandTokens,
  density = "comfortable",
  shape: shapeProp,
  surface: surfaceProp,
  headings: headingsProp,
  scale: scaleProp,
  scope = "document",
  portal = "document",
  className,
}: ThemeProviderProps) {
  // Validated like brand colours: a value from tenant data that isn't a
  // preset throws instead of silently falling back.
  const shape = brandOption(
    "shape",
    shapeProp ?? brandTokens?.shape,
    SHAPES,
    "soft",
  );
  const surface = brandOption(
    "surface",
    surfaceProp ?? brandTokens?.surface,
    SURFACES,
    "bordered",
  );
  const headings = brandOption(
    "headings",
    headingsProp ?? brandTokens?.headings,
    HEADING_STYLES,
    "default",
  );
  const scale = brandOption(
    "scale",
    scaleProp ?? brandTokens?.scale,
    TYPE_SCALES,
    "default",
  );
  const [localAppearance, setLocalAppearance] =
    useState<Appearance>(initialAppearance);
  const appearance = controlledAppearance ?? localAppearance;
  const setAppearance = (value: Appearance) => {
    setLocalAppearance(value);
    onAppearanceChange?.(value);
  };
  const systemDark = useSystemDark();
  const outerNavigate = useContext(NavigationContext);
  const resolvedAppearance = (
    appearance === "system" ? (systemDark ? "dark" : "light") : appearance
  ) as "light" | "dark";
  const attributes = {
    "data-mortar": "",
    "data-mortar-brand": brand,
    "data-mortar-density": density,
    "data-mortar-shape": shape,
    "data-mortar-surface": surface,
    "data-mortar-headings": headings,
    "data-mortar-scale": scale,
    "data-mortar-appearance": resolvedAppearance,
  };
  const host = usePortalHost(scope === "container", attributes);
  const [overlayHost, setOverlayHost] = useState<HTMLElement | null>(null);
  const containedPortal = useMemo(() => ({ host: overlayHost }), [overlayHost]);
  // Headless UI reads a group target as a ref. Overlays open after mount, so
  // the host is in place by then.
  const overlayTarget = useMemo(
    () => ({ current: overlayHost }),
    [overlayHost],
  );
  useEffect(() => {
    if (scope !== "document") return;
    const element = document.documentElement;
    const attributes = {
      "data-mortar": "",
      "data-mortar-brand": brand,
      "data-mortar-density": density,
      "data-mortar-shape": shape,
      "data-mortar-surface": surface,
      "data-mortar-headings": headings,
      "data-mortar-scale": scale,
    };
    const previous = Object.keys(attributes).map(
      (key) => [key, element.getAttribute(key)] as const,
    );
    for (const [key, value] of Object.entries(attributes))
      element.setAttribute(key, value);
    return () => {
      for (const [key, value] of previous)
        value === null
          ? element.removeAttribute(key)
          : element.setAttribute(key, value);
    };
  }, [brand, density, shape, surface, headings, scale, scope]);
  useEffect(() => {
    if (scope !== "document") return;
    const element = document.documentElement;
    const previous = element.getAttribute("data-mortar-appearance");
    element.setAttribute("data-mortar-appearance", resolvedAppearance);
    return () => {
      previous === null
        ? element.removeAttribute("data-mortar-appearance")
        : element.setAttribute("data-mortar-appearance", previous);
    };
  }, [resolvedAppearance, scope]);
  const brandCss = brandTokens ? brandToCss(brand, brandTokens) : undefined;
  const theme = (
    <NavigationContext.Provider value={navigate ?? outerNavigate}>
      {brandCss && (
        // An ordinary element, not a hoisted resource: React updates its
        // content when the tokens change and removes it on unmount, and it
        // is server-rendered. The rule keys on the brand attribute, so
        // portalled overlays match it wherever they render.
        <style data-mortar-brand-style={brand}>{brandCss}</style>
      )}
      <ThemeContext.Provider
        value={{
          appearance,
          setAppearance,
          brand,
          density,
          shape,
          surface,
          headings,
          scale,
        }}
      >
        {children}
      </ThemeContext.Provider>
    </NavigationContext.Provider>
  );
  if (scope === "container")
    return (
      <div
        {...componentRoot("ThemeProvider")}
        {...attributes}
        className={className}
      >
        <ThemeScopeContext.Provider value={attributes}>
          <ContainedPortalContext.Provider value={containedPortal}>
            <Portal.Group
              target={portal === "contained" ? overlayTarget : host}
            >
              {theme}
            </Portal.Group>
            {/* Headless UI removes a portal target once its last portal
                closes, and the next portal appends it to <body>, outside
                this container and its theme. A permanent child keeps the
                host from emptying, so it stays here. */}
            <div ref={setOverlayHost} className="m-overlay-host">
              <span hidden />
            </div>
          </ContainedPortalContext.Provider>
        </ThemeScopeContext.Provider>
      </div>
    );
  return theme;
}
export function useOptionalTheme() {
  return useContext(ThemeContext);
}
export function AppearanceControl({
  value,
  onChange,
  className,
}: {
  value?: Appearance;
  onChange?: (value: Appearance) => void;
  className?: string;
} = {}) {
  const controlled = value !== undefined || onChange !== undefined;
  if ((value === undefined) !== (onChange === undefined))
    throw new Error(
      "AppearanceControl requires both value and onChange, or neither.",
    );
  const context = useContext(ThemeContext);
  if (!controlled && !context)
    throw new Error("AppearanceControl requires ThemeProvider");
  const appearance = controlled ? value : context!.appearance;
  const select = (next: Appearance) => {
    if (controlled) onChange?.(next);
    else context!.setAppearance(next);
  };
  return (
    <AsComponentRoot name="AppearanceControl" of="SegmentedControl">
      <SegmentedControl
        label="Appearance"
        value={appearance!}
        className={className}
        options={(["light", "dark", "system"] as const).map((option) => ({
          value: option,
          label: option[0].toUpperCase() + option.slice(1),
        }))}
        onChange={(next) => select(next as Appearance)}
      />
    </AsComponentRoot>
  );
}
