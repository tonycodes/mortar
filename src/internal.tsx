// Shared building blocks for the kit's components. Internal: nothing here is
// exported from the package entry, so these can change without a release note.
import {
  Fragment,
  createContext,
  createElement,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type RefObject,
  type ReactNode,
  cloneElement,
  isValidElement,
} from "react";
import { createPortal } from "react-dom";
import {
  CloseButton,
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
  Popover,
  PopoverButton,
  PopoverPanel,
} from "@headlessui/react";
import { KitLink, type ItemGroup, type LinkItem } from "./navigation.js";
import { ChevronDown, Close } from "./icons.js";
import { ActionLink, Button, type LinkAction } from "./primitives.js";
import { headingTag, type HeadingLevel } from "./heading.js";

/**
 * Names a catalogue component on its root: spread it on the outermost element
 * the component renders, `<nav {...componentRoot("Pagination")}>`. A dialog
 * marks its dialog root (portalled), and a component that renders sibling
 * elements marks the first one it always renders. Pass `root = false` when
 * this element is not the outermost one for the current props, e.g. a wrapper
 * then takes the name. The attribute is a hook for tests and consumers, not
 * for styling; the only selector on it is the internal Prose boundary.
 */
export function componentRoot(name: string, root = true) {
  return { "data-m-component": root ? name : undefined };
}

const ComponentRootContext = createContext<
  { name: string; of: string } | undefined
>(undefined);
/**
 * Renders `children`, one `of` component, as the root of the component `name`:
 * that root then carries `name` (SearchDialog renders a CommandPalette). Only
 * an `of` component that reads `useComponentName` takes the name, so keep the
 * same kind of component out of its slots.
 */
export function AsComponentRoot({
  name,
  of,
  children,
}: {
  name: string;
  of: string;
  children: ReactNode;
}) {
  return (
    <ComponentRootContext.Provider value={{ name, of }}>
      {children}
    </ComponentRootContext.Provider>
  );
}
/**
 * The root name of a component that another can render as its root: `name`,
 * or the outer component's name inside its `AsComponentRoot`.
 */
export function useComponentName(name: string) {
  const outer = useContext(ComponentRootContext);
  return outer?.of === name ? outer.name : name;
}

/** Joins the truthy class names with single spaces. */
export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export interface IntroProps {
  eyebrow?: string;
  /** Omit to render no heading. */
  title?: string;
  /** A phrase in `title` to emphasise; its first occurrence renders as `<em>`. */
  emphasis?: string;
  description?: string;
  /** Id for the heading, e.g. the target of the section's aria-labelledby. */
  id?: string;
  headingLevel?: HeadingLevel;
  /** Class on the description paragraph; `null` leaves it unstyled. */
  descriptionClassName?: string | null;
}
/**
 * The eyebrow, heading and description that open a section, as three child
 * slots. Spread them (`{...introSlots(props)}`) when consumer content follows
 * in the same parent: React derives useId values from each child's position,
 * so keeping the slots flat keeps the ids of that content unchanged.
 */
export function introSlots({
  eyebrow,
  title,
  emphasis,
  description,
  id,
  headingLevel = 2,
  descriptionClassName = "m-section-description",
}: IntroProps): ReactNode[] {
  const Heading = headingTag(headingLevel);
  return [
    eyebrow && <p className="m-eyebrow">{eyebrow}</p>,
    title !== undefined && (
      <Heading id={id}>{emphasise(title, emphasis)}</Heading>
    ),
    description && (
      <p className={descriptionClassName ?? undefined}>{description}</p>
    ),
  ];
}
/** `title` with the first occurrence of `phrase` in `<em>`; unchanged when absent. */
function emphasise(title: string, phrase?: string): ReactNode {
  const at = phrase ? title.indexOf(phrase) : -1;
  if (!phrase || at < 0) return title;
  return (
    <>
      {title.slice(0, at)}
      <em className="m-emphasis">{phrase}</em>
      {title.slice(at + phrase.length)}
    </>
  );
}
/** The section intro as one element, for parents where nothing user-supplied follows it. */
export function SectionIntro(props: IntroProps) {
  return <>{...introSlots(props)}</>;
}

/** A row of link actions: the first primary, the rest secondary. */
export function ActionLinks({ actions }: { actions: LinkAction[] }) {
  return (
    <div className="m-actions">
      {actions.map((action, i) => (
        <ActionLink
          key={`${action.label}:${action.href}:${i}`}
          {...action}
          variant={i === 0 ? "primary" : "secondary"}
        />
      ))}
    </div>
  );
}

export interface Term {
  term: ReactNode;
  details: ReactNode;
  /** React key; defaults to the term. */
  key?: string;
  /** Extra content after the details, e.g. a second dd. */
  after?: ReactNode;
  /** Attributes for the term's wrapping div. */
  attributes?: HTMLAttributes<HTMLDivElement> &
    Record<`data-${string}`, unknown>;
}
/** A description list whose terms each sit in a div with their details. */
export function TermList({
  items,
  children,
  ...props
}: HTMLAttributes<HTMLDListElement> &
  Record<`data-${string}`, unknown> & {
    items: Term[];
    /** Content after the terms, e.g. a total row. */
    children?: ReactNode;
  }) {
  // createElement keeps each element's child count the same as the hand-written
  // lists this replaced (no empty `after` or `children` slot), so useId values
  // inside the details do not move.
  const rows = items.map((item) =>
    createElement(
      "div",
      { key: item.key ?? String(item.term), ...item.attributes },
      <dt>{item.term}</dt>,
      <dd>{item.details}</dd>,
      ...("after" in item ? [item.after] : []),
    ),
  );
  return createElement(
    "dl",
    props,
    rows,
    ...(children === undefined ? [] : [children]),
  );
}

/**
 * Icon, label and count inside a navigation link or tab. `prefix` picks the
 * class family (`m-nav-*` or `m-tab-*`). A count shows whenever it is defined.
 */
export function LinkContent({
  prefix,
  label,
  icon,
  count,
  countTone,
  marker = false,
  labelled = false,
}: {
  prefix: "nav" | "tab";
  label: ReactNode;
  icon?: ReactNode;
  count?: number | string;
  countTone?: "accent" | "danger";
  /** Show the dot marker when there is no icon (sidebar links). */
  marker?: boolean;
  /** Wrap the label in its own element (the sidebar's icon rail shows it beside the link). */
  labelled?: boolean;
}) {
  const glyph = (
    <span className={`m-${prefix}-icon`} aria-hidden="true">
      {icon}
    </span>
  );
  // createElement keeps a fixed child count, so useId values inside a
  // consumer's icon stay put.
  return createElement(
    Fragment,
    null,
    marker ? (
      icon ? (
        glyph
      ) : (
        <span className="m-nav-marker" aria-hidden="true" />
      )
    ) : (
      icon && glyph
    ),
    labelled ? <span className={`m-${prefix}-label`}>{label}</span> : label,
    count !== undefined && (
      <span className={`m-${prefix}-count`} data-tone={countTone}>
        {count}
      </span>
    ),
  );
}

/** A generated id that is safe in CSS selectors and URL fragments. */
export function useDomId(prefix: string) {
  return prefix + useId().replace(/[^a-zA-Z0-9-]/g, "");
}

/** Why an animation is not running; null while it plays. */
export type PauseReason = "user" | "motion" | "hidden" | "offscreen" | null;
/**
 * Shared pause and resume for decorative motion. It plays only while the
 * user has not paused it, reduced motion is not requested, the document is
 * visible and `ref` is on screen. The user's pause is kept apart from the
 * automatic reasons, so returning to the page never overrides it. `paused`
 * and `onPausedChange` make the user's choice controlled, for example one
 * state shared by several animations. Every listener is removed on unmount.
 */
export function usePlayback(
  ref: RefObject<Element | null>,
  {
    paused,
    onPausedChange,
    enabled = true,
  }: {
    paused?: boolean;
    onPausedChange?: (paused: boolean) => void;
    enabled?: boolean;
  },
) {
  const [ownPaused, setOwnPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const userPaused = paused ?? ownPaused;
  useEffect(() => {
    if (!enabled) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMedia = () => setReduced(media.matches);
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    onMedia();
    onVisibility();
    media.addEventListener("change", onMedia);
    document.addEventListener("visibilitychange", onVisibility);
    const observer =
      ref.current && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) =>
            setOffscreen(!entry.isIntersecting),
          )
        : null;
    if (observer && ref.current) observer.observe(ref.current);
    return () => {
      media.removeEventListener("change", onMedia);
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
    };
  }, [enabled, ref]);
  const reason: PauseReason = userPaused
    ? "user"
    : reduced
      ? "motion"
      : hidden
        ? "hidden"
        : offscreen
          ? "offscreen"
          : null;
  const toggle = () => {
    const next = !userPaused;
    if (paused === undefined) setOwnPaused(next);
    onPausedChange?.(next);
  };
  return { reason, reduced, userPaused, toggle };
}

/**
 * Next index for arrow, Home and End keys in a horizontal set (wrapping), or
 * null for any other key.
 */
export function rovingIndex(key: string, index: number, count: number) {
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

/** Colour swatch whose label is announced in place of the colour. */
export function Swatch({ color, label }: { color?: string; label: ReactNode }) {
  return (
    <>
      <span
        className="m-swatch"
        aria-hidden="true"
        style={{ background: color }}
      />
      <span className="m-sr-only">{label}</span>
    </>
  );
}

/** Ids and describedby wiring for a labelled field with a hint or error message. */
export function useField({
  id,
  hint,
  error,
  describedBy,
}: {
  id?: string;
  hint?: string;
  error?: string;
  /** The consumer's own aria-describedby, kept before the message id. */
  describedBy?: string;
}) {
  const generated = useId();
  const fieldId = id || generated;
  const messageId = fieldId + "-message";
  return {
    fieldId,
    messageId,
    describedBy:
      [describedBy, (error || hint) && messageId].filter(Boolean).join(" ") ||
      undefined,
  };
}

/** The hint or error under a field; the error wins and is styled as one. */
export function FieldMessage({
  id,
  hint,
  error,
}: {
  id: string;
  hint?: string;
  error?: string;
}) {
  return error || hint ? (
    <p id={id} className={error ? "m-error" : ""}>
      {error || hint}
    </p>
  ) : null;
}

/**
 * Where an overlay portals. `document` (default) uses Headless UI's body
 * portal. `contained` keeps the overlay inside the nearest container-scoped
 * ThemeProvider's overlay host so an embedded widget does not cover the page.
 */
export type OverlayPortal = "document" | "contained";

/**
 * The overlay host of the nearest container-scoped ThemeProvider.
 * Undefined outside one; `{ host: null }` while the host node is mounting.
 * Default is undefined (like ThemeScopeContext) so document-portal dialogs do
 * not depend on ThemeProvider in the catalogue.
 */
export const ContainedPortalContext = createContext<
  { host: HTMLElement | null } | undefined
>(undefined);

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Dialog root portalled into a container ThemeProvider's overlay host.
 * Bounds, backdrop and focus stay inside the widget; the host page outside it
 * stays usable. Escape closes; Tab cycles within the dialog.
 */
function ContainedDialogFrame({
  open,
  onClose,
  component,
  labelledBy,
  describedBy,
  children,
}: {
  open: boolean;
  onClose: () => void;
  component?: string;
  labelledBy?: string;
  describedBy?: string;
  children: ReactNode;
}) {
  const portal = useContext(ContainedPortalContext);
  if (!portal)
    throw new Error(
      'portal="contained" requires a ThemeProvider with scope="container".',
    );
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // Stays mounted after `open` goes false until it has eased out: the root is
  // marked data-closed and data-leave and made inert meanwhile.
  const [shown, setShown] = useState(open);
  const [leaving, setLeaving] = useState(false);
  if (open && !shown) setShown(true);
  if (open && leaving) setLeaving(false);
  if (!open && shown && !leaving) setLeaving(true);
  useEffect(() => {
    if (!leaving) return;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setShown(false);
      setLeaving(false);
    };
    const root = dialogRef.current;
    // Reading the style starts the leave transitions, so they can be awaited.
    if (root) getComputedStyle(root.lastElementChild ?? root).opacity;
    const transitions = (root?.getAnimations?.({ subtree: true }) ?? []).filter(
      (animation) =>
        typeof CSSTransition !== "undefined" &&
        animation instanceof CSSTransition &&
        ["opacity", "translate", "scale", "transform"].includes(
          animation.transitionProperty,
        ),
    );
    if (!transitions.length) finish();
    else
      Promise.all(
        transitions.map((animation) => animation.finished.catch(() => {})),
      ).then(finish);
    // A transition that never ends must not keep the dialog mounted.
    const timer = setTimeout(finish, 1000);
    return () => {
      done = true;
      clearTimeout(timer);
    };
  }, [leaving]);

  // The rest of the container (its content, and any contained dialog under
  // this one) leaves the accessibility tree while this dialog is open. The
  // page outside the container stays as it is: an embedded widget's dialog is
  // modal only within the widget. Live regions, such as toasts, stay exposed:
  // an element holding one is not hidden whole, only its other branches.
  useEffect(() => {
    if (!open) return;
    const root = dialogRef.current;
    const container = portal.host?.parentElement;
    if (!root || !container) return;
    const hidden: Element[] = [];
    const live = "[aria-live], [role=status], [role=alert], [role=log]";
    const hide = (element: Element) => {
      if (
        ["LINK", "STYLE", "SCRIPT"].includes(element.tagName) ||
        element.hasAttribute("aria-hidden") ||
        element.matches(live)
      )
        return;
      if (element.querySelector(live)) {
        for (const child of element.children) hide(child);
        return;
      }
      element.setAttribute("aria-hidden", "true");
      hidden.push(element);
    };
    for (
      let node: Element = root;
      node !== container && node.parentElement;
      node = node.parentElement
    )
      for (const sibling of node.parentElement.children)
        if (sibling !== node) hide(sibling);
    return () => {
      for (const element of hidden) element.removeAttribute("aria-hidden");
    };
  }, [open, portal.host]);

  useEffect(() => {
    if (!open) return;
    const root = dialogRef.current;
    if (!root) return;
    // Inside a shadow root document.activeElement is the shadow host, so
    // read focus from the dialog's own root.
    const active = () =>
      (root.getRootNode() as Document | ShadowRoot).activeElement;
    const previouslyFocused = active() as HTMLElement | null;
    const focusables = () =>
      [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null || el === active(),
      );
    const initial = focusables()[0] ?? root;
    initial.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      // With one contained dialog open over another (a ConfirmDialog over a
      // SlideOver), only the top one answers the keyboard; one easing out
      // does not count.
      const stack = [...(root.parentElement?.children ?? [])].filter(
        (dialog) => !dialog.hasAttribute("data-leave"),
      );
      if (stack[stack.length - 1] !== root) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && active() === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active() === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!shown || !portal.host) return null;
  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      tabIndex={-1}
      className="m-dialog"
      data-portal="contained"
      data-closed={leaving ? "" : undefined}
      data-leave={leaving ? "" : undefined}
      inert={leaving || undefined}
      {...componentRoot(component ?? "", component !== undefined)}
    >
      <div
        className="m-backdrop"
        aria-hidden="true"
        onClick={() => {
          if (!leaving) onCloseRef.current();
        }}
      />
      {children}
    </div>,
    portal.host,
  );
}

/**
 * Headless dialog root with the shared backdrop. It transitions: the backdrop
 * fades, and every DialogPanel inside passes `transition` so it eases in and
 * stays mounted until it has eased out (tokens in tokens.css; instant under
 * reduced motion).
 */
export function DialogFrame({
  open,
  onClose,
  component,
  portal = "document",
  labelledBy,
  describedBy,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** The catalogue component this dialog is the root of, if any. */
  component?: string;
  /** document (default) portals to the body; contained stays in the widget host. */
  portal?: OverlayPortal;
  /** Accessible name for contained portals (document mode uses DialogTitle). */
  labelledBy?: string;
  /** Accessible description for contained portals (document mode uses Description). */
  describedBy?: string;
  children: ReactNode;
}) {
  if (portal === "contained")
    return (
      <ContainedDialogFrame
        open={open}
        onClose={onClose}
        component={component}
        labelledBy={labelledBy}
        describedBy={describedBy}
      >
        {children}
      </ContainedDialogFrame>
    );
  return (
    <Dialog
      open={open}
      onClose={onClose}
      transition
      className="m-dialog"
      {...componentRoot(component ?? "", component !== undefined)}
    >
      <ThemeScope>
        <DialogBackdrop transition className="m-backdrop" />
        {children}
      </ThemeScope>
    </Dialog>
  );
}

/** Narrow-screen navigation drawer used by AppShell and DocsShell. */
export function MobileNavDialog({
  open,
  onClose,
  title,
  closeLabel = "Close navigation",
  portal = "document",
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Accessible name of the close button, which shows only its icon. */
  closeLabel?: string;
  /** On the panel, so a shell can style its own drawer (DocsShell: m-docs-drawer). */
  className?: string;
  /** contained keeps the drawer inside the nearest ThemeProvider scope="container". */
  portal?: OverlayPortal;
  children: ReactNode;
}) {
  const titleId = useId();
  const contained = portal === "contained";
  const heading = (
    <div className="m-dialog-heading">
      {contained ? (
        <h2 id={titleId}>{title}</h2>
      ) : (
        <DialogTitle>{title}</DialogTitle>
      )}
      <Button
        variant="ghost"
        className="m-drawer-close"
        icon={<Close />}
        iconOnly
        onClick={onClose}
      >
        {closeLabel}
      </Button>
    </div>
  );
  return (
    <DialogFrame
      open={open}
      onClose={onClose}
      portal={portal}
      labelledBy={contained ? titleId : undefined}
    >
      {contained ? (
        <div className={cx("m-mobile-sidebar", className)}>
          {heading}
          {children}
        </div>
      ) : (
        <DialogPanel transition className={cx("m-mobile-sidebar", className)}>
          {heading}
          {children}
        </DialogPanel>
      )}
    </DialogFrame>
  );
}

/** `introSlots` with the shared `m-section-title` class on the heading. */
export function titledIntroSlots(props: IntroProps): ReactNode[] {
  return classedIntroSlots(props, "m-section-title");
}
/** `data-tone` for a section surface tone; the default tone sets no attribute. */
export function sectionTone(tone?: "default" | "muted" | "inverse" | "accent") {
  return tone && tone !== "default" ? tone : undefined;
}

/** `SectionIntro` with the `m-section-title` heading class. */
export function TitledIntro(props: IntroProps) {
  return <>{...titledIntroSlots(props)}</>;
}

/** A navigation link with optional sub-pages (NavigationItem's shape). */
export interface NavTreeItem {
  /** Names the item in openItems; defaults to its href. */
  id?: string;
  label: string;
  href: string;
  current?: boolean;
  icon?: ReactNode;
  count?: number | string;
  countTone?: "accent" | "danger";
  children?: NavTreeItem[];
}
/** Which disclosures of a navigation tree are open (Sidebar, AppShell, DocsShell). */
export interface NavOpenProps {
  /**
   * The open items (controlled): exactly these parents show their pages. Each
   * is an item's `id`, or its href, or, for a parent without a page (href ""
   * or "#"), its labels joined with "/", such as "Team/People". Pair with
   * onOpenItemsChange.
   */
  openItems?: string[];
  /**
   * The items open at the start when `openItems` is not set. By default the
   * first level is open. The current page's parents open either way.
   */
  defaultOpenItems?: string[];
  /**
   * Called with the open items when a parent is opened or closed and, when
   * `openItems` is set, when the current page's parents need opening.
   */
  onOpenItemsChange?: (items: string[]) => void;
  /**
   * Remembers what people open and close in this browser, under this
   * localStorage key. Not with `openItems`.
   */
  rememberOpenItems?: string;
}
/** The open state of one navigation tree, shared by every copy of it on the page. */
export interface NavTree {
  isOpen: (key: string, depth: number) => boolean;
  toggle: (key: string) => void;
}
/** A parent whose href is empty or "#" has no page of its own. */
const hasPage = (item: NavTreeItem) => !!item.href && item.href !== "#";
/** The item's name in openItems; `path` is its parents' labels, each with a "/". */
const navKey = (item: NavTreeItem, path: string) =>
  item.id ?? (hasPage(item) ? item.href : path + item.label);
/** Whether the item or a page under it is the current one. */
export const holdsCurrent = (item: NavTreeItem): boolean =>
  !!item.current || !!item.children?.some(holdsCurrent);

/** Reads remembered open items; anything else under the key counts as none. */
function readOpenItems(key: string): Record<string, boolean> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(([, open]) => typeof open === "boolean"),
    );
  } catch {
    // Not JSON, or storage is blocked.
    return {};
  }
}

/**
 * Remembers one choice beside the others. A parent opened for the current page
 * is not a choice, so it is not saved: what people closed stays closed.
 */
function rememberOpenItem(key: string, item: string, open: boolean) {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ ...readOpenItems(key), [item]: open }),
    );
  } catch {
    // Storage is blocked or full: the choice lasts until the page closes.
  }
}

/**
 * The open state of a navigation tree. Parents on the first level start open,
 * or those in defaultOpenItems. Every parent of the current page opens on the
 * first render and whenever the current page moves, at any depth; people can
 * close it again, and what they open or close stays that way.
 */
export function useNavTree(
  items: NavTreeItem[],
  {
    openItems,
    defaultOpenItems,
    onOpenItemsChange,
    rememberOpenItems,
  }: NavOpenProps,
): NavTree {
  const parents: { key: string; depth: number }[] = [];
  /** The current page's parents, and itself when it has pages under it. */
  const trail: string[] = [];
  let current = "";
  const walk = (list: NavTreeItem[], depth: number, path: string) => {
    for (const item of list) {
      const key = navKey(item, path);
      if (item.current) current += `${key}\n`;
      if (!item.children?.length) continue;
      parents.push({ key, depth });
      if (holdsCurrent(item)) trail.push(key);
      walk(item.children, depth + 1, `${path}${item.label}/`);
    }
  };
  walk(items, 0, "");
  const opened = (keys: string[]) =>
    Object.fromEntries(keys.map((key) => [key, true]));
  // Only what differs from the default, so parents added later get it too.
  const [chosen, setChosen] = useState<Record<string, boolean>>(() =>
    opened(trail),
  );
  const [shownFor, setShownFor] = useState(current);
  if (current !== shownFor) {
    setShownFor(current);
    setChosen({ ...chosen, ...opened(trail) });
  }
  const controlled = openItems !== undefined;
  const storageKey = controlled ? undefined : rememberOpenItems;
  // Before the first paint, so remembered items don't open and close in view.
  useLayoutEffect(() => {
    if (!storageKey) return;
    const remembered = readOpenItems(storageKey);
    setChosen((now) => ({ ...now, ...remembered, ...opened(trail) }));
    // Only when the key changes: the trail is the one on that render.
  }, [storageKey]);
  useEffect(() => {
    if (!openItems) return;
    const missing = trail.filter((key) => !openItems.includes(key));
    if (missing.length) onOpenItemsChange?.([...openItems, ...missing]);
    // Only when the current page moves, so the app can close them again.
  }, [current]);
  const isOpen = (key: string, depth: number) =>
    openItems
      ? openItems.includes(key)
      : (chosen[key] ??
        (defaultOpenItems ? defaultOpenItems.includes(key) : depth === 0));
  return {
    isOpen,
    toggle(key) {
      const now = openItems ?? [
        ...new Set(
          parents
            .filter((parent) => isOpen(parent.key, parent.depth))
            .map((parent) => parent.key),
        ),
      ];
      const open = now.includes(key);
      if (!controlled) setChosen({ ...chosen, [key]: !open });
      if (storageKey) rememberOpenItem(storageKey, key, !open);
      onOpenItemsChange?.(
        open ? now.filter((name) => name !== key) : [...now, key],
      );
    },
  };
}

/**
 * Navigation links with icon and count. An item with children is a
 * disclosure: its title links to its page, with a button beside it that shows
 * or hides the pages under it. Without a page of its own, its title is the
 * button.
 */
export function NavTreeLinks({
  items,
  tree,
  marker = false,
  onNavigate,
  labelled = false,
  depth = 0,
  path = "",
}: {
  items: NavTreeItem[];
  tree: NavTree;
  /** Show the dot marker when an item has no icon (sidebar links). */
  marker?: boolean;
  onNavigate?: () => void;
  /** Wrap each label in its own element (the sidebar's icon rail). */
  labelled?: boolean;
  depth?: number;
  /** The parents' labels, each followed by "/". */
  path?: string;
}) {
  const childrenId = useDomId("m-nav-children-");
  const content = (item: NavTreeItem) => (
    <LinkContent
      prefix="nav"
      marker={marker}
      icon={item.icon}
      label={item.label}
      count={item.count}
      countTone={item.countTone}
      labelled={labelled}
    />
  );
  const link = (item: NavTreeItem, key?: string) => (
    <KitLink
      key={key}
      href={item.href}
      // One page is current: a parent also flagged, as by prefix matching,
      // gives way to the page inside it.
      aria-current={
        item.current && !item.children?.some(holdsCurrent) ? "page" : undefined
      }
      onClick={onNavigate}
    >
      {content(item)}
    </KitLink>
  );
  return (
    <>
      {items.map((item, index) => {
        const key = `${item.label}:${item.href}:${index}`;
        if (!item.children?.length) return link(item, key);
        const name = navKey(item, path);
        const open = tree.isOpen(name, depth);
        const disclosure = {
          "aria-expanded": open,
          "aria-controls": `${childrenId}-${index}`,
          onClick: () => tree.toggle(name),
        };
        return (
          <div
            key={key}
            className="m-nav-group"
            data-holds-current={item.children.some(holdsCurrent) || undefined}
          >
            {hasPage(item) ? (
              <div className="m-nav-group-head">
                {link(item)}
                <button
                  type="button"
                  className="m-nav-toggle"
                  {...disclosure}
                  aria-label={`${item.label} pages`}
                >
                  <ChevronDown />
                </button>
              </div>
            ) : (
              <button type="button" className="m-nav-parent" {...disclosure}>
                {content(item)}
                <ChevronDown />
              </button>
            )}
            <div
              id={`${childrenId}-${index}`}
              className="m-nav-children"
              hidden={!open}
            >
              <NavTreeLinks
                items={item.children}
                tree={tree}
                marker={marker}
                onNavigate={onNavigate}
                depth={depth + 1}
                path={`${path}${item.label}/`}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}
/**
 * Labelled groups of navigation links. Group labels are not headings, so the
 * page's own h1 stays first in the heading outline.
 */
export function NavGroups({
  groups,
  tree,
  marker,
  onNavigate,
  labelled,
  collapsible = false,
  collapsed = [],
  onToggle,
}: {
  groups: ItemGroup<NavTreeItem>[];
  tree: NavTree;
  marker?: boolean;
  onNavigate?: () => void;
  /** Wrap each label in its own element (the sidebar's icon rail). */
  labelled?: boolean;
  /** Titles become buttons that show or hide their group's links. */
  collapsible?: boolean;
  /** Labels of the groups whose links are hidden. */
  collapsed?: readonly string[];
  onToggle?: (label: string) => void;
}) {
  const groupId = useDomId("m-nav-group-");
  return (
    <>
      {groups.map((group, index) => {
        const titleId = `${groupId}-${index}`;
        const links = (
          <NavTreeLinks
            items={group.items}
            tree={tree}
            marker={marker}
            onNavigate={onNavigate}
            labelled={labelled}
          />
        );
        if (!collapsible)
          return (
            <div key={group.label} role="group" aria-labelledby={titleId}>
              <p id={titleId} className="m-nav-group-title">
                {group.label}
              </p>
              {links}
            </div>
          );
        const open = !collapsed.includes(group.label);
        return (
          <div
            key={group.label}
            role="group"
            aria-labelledby={titleId}
            data-collapsed={open ? undefined : ""}
          >
            <button
              type="button"
              id={titleId}
              className="m-nav-group-title"
              aria-expanded={open}
              aria-controls={`${titleId}-links`}
              onClick={() => onToggle?.(group.label)}
            >
              {group.label}
              <ChevronDown />
            </button>
            <div
              id={`${titleId}-links`}
              className="m-nav-group-links"
              hidden={!open}
            >
              {links}
            </div>
          </div>
        );
      })}
    </>
  );
}

/**
 * The hint or error under a field. Unlike FieldMessage, the error is its own
 * role="alert" element, so it is announced when it appears.
 */
export function FieldFeedback({
  id,
  hint,
  error,
}: {
  id: string;
  hint?: string;
  error?: string;
}) {
  if (error)
    return (
      <p key="error" id={id} className="m-error" role="alert">
        {error}
      </p>
    );
  return hint ? (
    <p key="hint" id={id}>
      {hint}
    </p>
  ) : null;
}

/** Decorative required marker after a field label; the control itself is marked required. */
export function RequiredMark() {
  return (
    <span className="m-required" aria-hidden="true">
      *
    </span>
  );
}

const TABBABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
/**
 * Call before `element` is removed. If focus is inside it, move focus to the
 * next tabbable element after it (within `scope`, default the document), else
 * the previous one, else `fallback`, so focus never drops to the body.
 */
export function focusAway(
  element: HTMLElement | null,
  {
    scope,
    fallback,
  }: { scope?: HTMLElement | null; fallback?: HTMLElement | null } = {},
) {
  if (!element) return;
  const document = element.ownerDocument;
  if (!element.contains(document.activeElement)) return;
  const candidates = [
    ...(scope ?? document.body).querySelectorAll<HTMLElement>(TABBABLE),
  ].filter(
    (el) =>
      !element.contains(el) &&
      !el.closest("[hidden], [inert]") &&
      el.getClientRects().length > 0,
  );
  const following = (el: HTMLElement) =>
    element.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING;
  // Nearest first: following elements, then preceding ones from the closest.
  // Some candidates have boxes but cannot take focus (content of a closed
  // <details>), so keep trying until one does.
  const ordered = [
    ...candidates.filter(following),
    ...candidates.filter((el) => !following(el)).reverse(),
  ];
  for (const el of fallback ? [...ordered, fallback] : ordered) {
    el.focus();
    if (document.activeElement === el) return;
  }
}

/**
 * The data-mortar-* attributes of the nearest container-scoped ThemeProvider.
 * Optional (undefined outside one), so it does not make dialogs depend on it.
 */
export const ThemeScopeContext = createContext<
  Record<string, string> | undefined
>(undefined);
/**
 * Re-applies a container-scoped theme to content rendered outside its wrapper
 * (document-portal dialogs land on the body). Contained portals render inside
 * the wrapper and do not need this. The wrapper is display: contents, so it
 * carries the tokens without adding a box.
 */
export function ThemeScope({ children }: { children: ReactNode }) {
  const attributes = useContext(ThemeScopeContext);
  if (!attributes) return <>{children}</>;
  return (
    <div {...attributes} className="m-theme-scope">
      {children}
    </div>
  );
}

/**
 * introSlots with a class on the heading, so a title keeps its styles at any
 * `headingLevel` instead of only as an h2.
 */
export function classedIntroSlots(
  props: IntroProps,
  titleClassName: string,
): ReactNode[] {
  const [eyebrow, heading, description] = introSlots(props);
  return [
    eyebrow,
    isValidElement<{ className?: string }>(heading)
      ? cloneElement(heading, { className: titleClassName })
      : heading,
    description,
  ];
}

/**
 * Call before a consumer callback that removes `element` (e.g. a chip's
 * remove button). Once the removal has rendered, if focus fell to the body,
 * it moves to the nearest focusable element that took the removed one's place,
 * or the one before it, searching up through the ancestors that remain.
 */
export function focusAfterRemoval(element: HTMLElement) {
  const trail: [HTMLElement, number][] = [];
  for (let node: HTMLElement | null = element; node?.parentElement;) {
    const parent: HTMLElement = node.parentElement;
    trail.push([parent, [...parent.children].indexOf(node)]);
    node = parent;
  }
  setTimeout(() => {
    const active = element.ownerDocument.activeElement;
    if (
      element.isConnected ||
      (active && active !== element.ownerDocument.body)
    )
      return;
    for (const [parent, index] of trail) {
      if (!parent.isConnected) continue;
      const siblings = [...parent.children] as HTMLElement[];
      const candidates = [
        ...siblings.slice(index),
        ...siblings.slice(0, index).reverse(),
      ];
      for (const candidate of candidates) {
        const target = candidate.matches(TABBABLE)
          ? candidate
          : candidate.querySelector<HTMLElement>(TABBABLE);
        if (target) return target.focus();
      }
    }
  });
}

/** An item in a flyout panel; `current` marks the page you are on. */
export type FlyoutItem = Pick<
  LinkItem,
  "label" | "href" | "description" | "icon" | "current"
> & {
  /**
   * Items sharing a section are listed under its heading, and the sections
   * sit side by side, such as a More menu with a column per area.
   */
  section?: string;
};
/**
 * A labelled group of links in a header that opens an anchored panel
 * (MarketingHeader and Navbar). The group is marked current when one of its
 * items is the current page.
 */
export function Flyout({
  label,
  items,
  footer = [],
  layout = "list",
  compact = false,
  onNavigate,
}: {
  label: string;
  items: FlyoutItem[];
  footer?: LinkAction[];
  layout?: "list" | "columns" | "full";
  /** An application menu (Navbar): a narrow panel of plain rows, not tiles. */
  compact?: boolean;
  onNavigate: () => void;
}) {
  const dataLayout = layout === "list" ? undefined : layout;
  const current = items.some((item) => item.current);
  const headingId = useDomId("m-flyout-heading-");
  // Consecutive items with the same section form one column.
  const sections: { section?: string; items: FlyoutItem[] }[] = [];
  for (const item of items) {
    const last = sections[sections.length - 1];
    if (last && last.section === item.section) last.items.push(item);
    else sections.push({ section: item.section, items: [item] });
  }
  const entry = (item: FlyoutItem, index: number) => (
    <li key={`${item.label}:${item.href}:${index}`}>
      <CloseButton
        as={KitLink}
        href={item.href}
        aria-current={item.current ? "page" : undefined}
        onClick={onNavigate}
      >
        {item.icon && (
          <span className="m-flyout-icon" aria-hidden="true">
            {item.icon}
          </span>
        )}
        <span className="m-flyout-text">
          <strong>{item.label}</strong>
          {item.description && <span>{item.description}</span>}
        </span>
      </CloseButton>
    </li>
  );
  return (
    <Popover
      className="m-flyout"
      data-current={current || undefined}
      data-layout={dataLayout}
    >
      <PopoverButton className="m-flyout-trigger">
        {label}
        <ChevronDown />
      </PopoverButton>
      {/* Anchored panels render in a portal, so headers inside clipped containers never cut them off. */}
      <PopoverPanel
        anchor={compact ? "bottom start" : "bottom"}
        transition
        className="m-flyout-panel"
        data-layout={dataLayout}
        data-compact={compact || undefined}
      >
        {sections.some((group) => group.section) ? (
          <div className="m-flyout-sections">
            {sections.map((group, index) => (
              <div
                key={`${group.section}:${index}`}
                className="m-flyout-section"
                role="group"
                aria-labelledby={
                  group.section ? `${headingId}-${index}` : undefined
                }
              >
                {group.section && (
                  <p id={`${headingId}-${index}`} className="m-flyout-heading">
                    {group.section}
                  </p>
                )}
                <ul>{group.items.map(entry)}</ul>
              </div>
            ))}
          </div>
        ) : (
          <ul>{items.map(entry)}</ul>
        )}
        {footer.length > 0 && (
          <div className="m-flyout-footer">
            {footer.map((link, index) => (
              <CloseButton
                as={KitLink}
                key={`${link.label}:${link.href}:${index}`}
                href={link.href}
                onClick={onNavigate}
              >
                {link.label}
              </CloseButton>
            ))}
          </div>
        )}
      </PopoverPanel>
    </Popover>
  );
}
