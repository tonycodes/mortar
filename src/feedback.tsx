import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DialogPanel, DialogTitle, Description } from "@headlessui/react";
import { Button, Input, type LinkAction, type Tone } from "./primitives.js";
import { KitLink } from "./navigation.js";
import { Check, Close } from "./icons.js";
import {
  DialogFrame,
  componentRoot,
  cx,
  focusAway,
  type OverlayPortal,
} from "./internal.js";

export interface ToastAction {
  label: string;
  onSelect: () => void;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: Tone;
  action?: ToastAction;
  /** A second action shown after the first, e.g. Decline next to Accept. */
  secondaryAction?: ToastAction;
  /** Avatar or icon shown instead of the tone icon, e.g. who replied. */
  leading?: ReactNode;
  /**
   * Milliseconds before Toaster dismisses the toast: 5000 by default, and no
   * limit for a danger toast. Infinity keeps any toast until it is dismissed.
   */
  duration?: number;
}

const glyph: Record<Tone, ReactNode> = {
  neutral: "i",
  info: "i",
  success: <Check />,
  warning: "!",
  danger: "!",
};

export function Toast({
  title,
  description,
  tone = "neutral",
  action,
  onDismiss,
  leading,
  secondaryAction,
  className,
}: Omit<ToastItem, "id" | "duration"> & {
  /** Shows a dismiss button. Focus then moves to the next control, never to the page body. */
  onDismiss?: () => void;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={root}
      {...componentRoot("Toast")}
      className={cx("m-toast", className)}
      data-tone={tone === "neutral" ? undefined : tone}
    >
      {leading ? (
        <span className="m-toast-leading">{leading}</span>
      ) : (
        <span className="m-toast-icon" aria-hidden="true">
          {glyph[tone]}
        </span>
      )}
      <div>
        <strong>{title}</strong>
        {description && <p>{description}</p>}
      </div>
      <div className="m-actions">
        {action && (
          <Button variant="ghost" onClick={action.onSelect}>
            {action.label}
          </Button>
        )}
        {secondaryAction && (
          <Button variant="ghost" onClick={secondaryAction.onSelect}>
            {secondaryAction.label}
          </Button>
        )}
        {onDismiss && (
          <Button
            variant="ghost"
            icon={<Close />}
            iconOnly
            onClick={() => {
              onDismiss();
              focusAway(root.current);
            }}
          >
            {`Dismiss ${title}`}
          </Button>
        )}
      </div>
    </div>
  );
}

/** A toast as rendered: current, or leaving after the consumer removed it. */
type ShownToast = { item: ToastItem; leaving: boolean };

/**
 * The toasts to render: the consumer's items, plus toasts they removed that
 * are still easing out, each kept where it was.
 */
function withLeaving(
  items: ToastItem[],
  previous: ShownToast[],
  gone: ReadonlySet<string>,
): ShownToast[] {
  const current = new Set(items.map((item) => item.id));
  const shown: ShownToast[] = items.map((item) => ({ item, leaving: false }));
  previous.forEach((entry, index) => {
    const { id } = entry.item;
    if (current.has(id) || gone.has(id)) return;
    // After the nearest earlier toast that is still shown, else first.
    let at = 0;
    for (let i = index - 1; i >= 0; i--) {
      const before = shown.findIndex((s) => s.item.id === previous[i].item.id);
      if (before !== -1) {
        at = before + 1;
        break;
      }
    }
    shown.splice(at, 0, { item: entry.item, leaving: true });
  });
  return shown;
}

/** True once the element has no CSS transition still running. */
const settled = (el: Element) =>
  !(el.getAnimations?.() ?? []).some(
    (a) =>
      typeof CSSTransition !== "undefined" &&
      a instanceof CSSTransition &&
      a.playState !== "finished",
  );

const spoken = (items: ToastItem[]) =>
  items
    .map((item) => [item.title, item.description].filter(Boolean).join(". "))
    .join(". ");

const TOAST_DURATION = 5000;
const MAX_TOASTS = 5;
/** setTimeout fires at once for a longer delay, so it counts as no limit. */
const MAX_DELAY = 2 ** 31 - 1;

/** The newest toasts, always including the one that holds focus. */
function capped(items: ToastItem[], focused: string | undefined) {
  const newest = items.slice(-MAX_TOASTS);
  const held = items.slice(0, -MAX_TOASTS).find((item) => item.id === focused);
  return held ? [held, ...newest.slice(1)] : newest;
}

type Countdown = {
  duration: number;
  left: number;
  since: number;
  timer?: ReturnType<typeof setTimeout>;
  expired?: boolean;
};

/**
 * Calls `onExpire` once for each item whose duration runs out. Countdowns
 * belong to ids, so new item objects do not restart them; a new duration does.
 * Pausing keeps the time each one has left.
 */
function useCountdowns(
  items: ToastItem[],
  paused: boolean,
  onExpire: (id: string) => void,
) {
  const countdowns = useRef(new Map<string, Countdown>());
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });
  useEffect(() => {
    const running = countdowns.current;
    const current = new Set(items.map((item) => item.id));
    running.forEach((countdown, id) => {
      if (current.has(id)) return;
      clearTimeout(countdown.timer);
      running.delete(id);
    });
    for (const { id, tone, duration: set } of items) {
      const duration = set ?? (tone === "danger" ? Infinity : TOAST_DURATION);
      let countdown = running.get(id);
      if (countdown?.duration !== duration) {
        clearTimeout(countdown?.timer);
        countdown = { duration, left: duration, since: 0 };
        running.set(id, countdown);
      }
      const entry = countdown;
      if (paused && entry.timer !== undefined) {
        clearTimeout(entry.timer);
        entry.timer = undefined;
        entry.left -= Date.now() - entry.since;
      } else if (
        !paused &&
        entry.timer === undefined &&
        !entry.expired &&
        entry.left <= MAX_DELAY
      ) {
        entry.since = Date.now();
        entry.timer = setTimeout(() => {
          entry.timer = undefined;
          entry.expired = true;
          expire.current(id);
        }, entry.left);
      }
    }
  }, [items, paused]);
  useEffect(() => {
    const running = countdowns.current;
    return () => {
      running.forEach((countdown) => clearTimeout(countdown.timer));
      running.clear();
    };
  }, []);
}

/**
 * Controlled toast region. The consumer owns the queue; Toaster calls
 * `onDismiss` when a toast is dismissed or its `duration` runs out, which
 * hover and keyboard focus pause. It shows the five newest toasts and holds
 * older ones back, still counting down. New toasts are announced once, through
 * two persistent live regions: danger assertively, every other tone politely.
 */
export function Toaster({
  items,
  onDismiss,
  label = "Notifications",
  id,
  className,
}: {
  items: ToastItem[];
  onDismiss: (id: string) => void;
  label?: string;
  id?: string;
  className?: string;
}) {
  const region = useRef<HTMLElement>(null);
  const seen = useRef<Set<string> | null>(null);
  // Removed toasts ease out before they unmount. `gone` holds the ids whose
  // exit has finished; `shown` is what the last render drew.
  const [gone, setGone] = useState<ReadonlySet<string>>(() => new Set());
  const shown = useRef<ShownToast[]>([]);
  const [hovered, setHovered] = useState(false);
  // The toast that holds focus, and whether that focus came from the keyboard.
  const [focus, setFocus] = useState<{ id: string; visible: boolean }>();
  const rendered = withLeaving(capped(items, focus?.id), shown.current, gone);
  const finish = (id: string) =>
    setGone((previous) => new Set(previous).add(id));
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useLayoutEffect(() => {
    shown.current = rendered;
    // A finished exit is no longer drawn, so it can be forgotten: a toast
    // that comes back with the same id then shows and leaves again.
    if (gone.size) setGone(new Set());
    const list = region.current?.querySelector(":scope > ol");
    rendered.forEach((entry, index) => {
      const { id } = entry.item;
      if (!entry.leaving) return;
      // With no transition (reduced motion, or no CSS) it goes before the
      // browser paints it; otherwise on transitionend, or after a fallback.
      const li = list?.children[index];
      if (!li || settled(li)) finish(id);
      else if (!timers.current.has(id))
        timers.current.set(
          id,
          setTimeout(() => {
            timers.current.delete(id);
            finish(id);
          }, 1000),
        );
    });
  });
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);
  // No leave or blur event comes from an element that was removed, so check
  // again when the list changes.
  useEffect(() => {
    const section = region.current;
    if (!section) return;
    const { activeElement } = section.getRootNode() as Document | ShadowRoot;
    if (hovered && !section.matches(":hover")) setHovered(false);
    if (
      focus &&
      (!section.contains(activeElement) ||
        !items.some((item) => item.id === focus.id))
    )
      setFocus(undefined);
  }, [items, rendered.length]);
  const dismiss = (id: string) => {
    const section = region.current;
    const index = shown.current.findIndex((entry) => entry.item.id === id);
    const toast = section?.querySelector(":scope > ol")?.children[index];
    // A no-op unless the toast holds focus.
    if (toast)
      focusAway(toast as HTMLElement, { scope: section, fallback: section });
    onDismiss(id);
  };
  useCountdowns(items, hovered || !!focus?.visible, dismiss);
  const [announcement, setAnnouncement] = useState({
    polite: "",
    assertive: "",
    count: 0,
  });
  useEffect(() => {
    const known = seen.current;
    seen.current = new Set(items.map((item) => item.id));
    // Toasts present on mount are content, not news.
    if (!known) return;
    const fresh = items.filter((item) => !known.has(item.id));
    if (!fresh.length) return;
    const urgent = fresh.filter((item) => item.tone === "danger");
    const calm = fresh.filter((item) => item.tone !== "danger");
    setAnnouncement((previous) => ({
      polite: calm.length ? spoken(calm) : "",
      assertive: urgent.length ? spoken(urgent) : "",
      count: previous.count + 1,
    }));
  }, [items]);
  return (
    <section
      ref={region}
      id={id}
      {...componentRoot("Toaster")}
      className={cx("m-toaster", className)}
      aria-label={label}
      tabIndex={-1}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <ol>
        {rendered.map(({ item: { id, duration: _, ...item }, leaving }) => (
          <li
            key={id}
            data-closed={leaving || undefined}
            inert={leaving || undefined}
            aria-hidden={leaving || undefined}
            onFocus={(event) =>
              setFocus({ id, visible: event.target.matches(":focus-visible") })
            }
            onBlur={(event) => {
              // Moving within a toast, or switching window, keeps its focus.
              const root = event.currentTarget.getRootNode() as Document;
              if (
                !event.currentTarget.contains(event.relatedTarget) &&
                root.activeElement !== event.target
              )
                setFocus(undefined);
            }}
            onTransitionEnd={(event) => {
              if (leaving && event.target === event.currentTarget) {
                clearTimeout(timers.current.get(id));
                timers.current.delete(id);
                finish(id);
              }
            }}
          >
            <Toast {...item} onDismiss={() => dismiss(id)} />
          </li>
        ))}
      </ol>
      {/* A new span per announcement, so a repeated message is read again. */}
      <div className="m-sr-only" role="status">
        {announcement.polite && (
          <span key={announcement.count}>{announcement.polite}</span>
        )}
      </div>
      <div className="m-sr-only" role="alert">
        {announcement.assertive && (
          <span key={announcement.count}>{announcement.assertive}</span>
        )}
      </div>
    </section>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  confirmationText,
  loading = false,
  tone = "danger",
  className,
  portal = "document",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** When set, the user must type this value before confirming. */
  confirmationText?: string;
  /** Busy confirming: the confirm button keeps focus but ignores activation. */
  loading?: boolean;
  /** "danger" (default) for a destructive action; "default" for a primary one. */
  tone?: "default" | "danger";
  /** On the dialog panel. */
  className?: string;
  /**
   * document (default) portals over the page. contained keeps the overlay
   * inside the nearest ThemeProvider scope="container" host.
   */
  portal?: OverlayPortal;
}) {
  const titleId = useId();
  const contained = portal === "contained";
  const panelClass = cx("m-dialog-panel", "m-confirm", className);
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (!open) setTyped("");
  }, [open]);
  const ready = !confirmationText || typed === confirmationText;
  const danger = tone === "danger";
  const form = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !loading) onConfirm();
      }}
    >
      <div className="m-confirm-body">
        {contained ? (
          <h2 id={titleId}>{title}</h2>
        ) : (
          <DialogTitle>{title}</DialogTitle>
        )}
        {contained ? (
          <div>{description}</div>
        ) : (
          <Description as="div">{description}</Description>
        )}
        {confirmationText && (
          <Input
            label={`Type ${confirmationText} to confirm`}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        )}
      </div>
      <div className="m-confirm-actions">
        <Button variant="secondary" onClick={onClose}>
          {cancelLabel}
        </Button>
        <Button
          type="submit"
          variant={danger ? "danger" : "primary"}
          data-solid={danger || undefined}
          disabled={!ready}
          loading={loading}
        >
          {confirmLabel}
        </Button>
      </div>
    </form>
  );
  return (
    <DialogFrame
      open={open}
      onClose={onClose}
      component="ConfirmDialog"
      portal={portal}
      labelledBy={contained ? titleId : undefined}
    >
      <div className="m-dialog-position">
        {contained ? (
          <div
            className={panelClass}
            onClick={(event) => event.stopPropagation()}
          >
            {form}
          </div>
        ) : (
          <DialogPanel transition className={panelClass}>
            {form}
          </DialogPanel>
        )}
      </div>
    </DialogFrame>
  );
}

export function SaveBar({
  open,
  message = "You have unsaved changes.",
  saveLabel = "Save changes",
  discardLabel = "Discard",
  onSave,
  onDiscard,
  loading = false,
  id,
  className,
}: {
  /** Shows the bar. Its message is announced each time it opens. */
  open: boolean;
  message?: string;
  saveLabel?: string;
  discardLabel?: string;
  onSave: () => void;
  onDiscard: () => void;
  /** Busy saving: Save keeps focus but ignores activation; Discard is disabled. */
  loading?: boolean;
  id?: string;
  className?: string;
}) {
  const messageId = useId();
  return (
    <>
      {/* Always rendered, so the message is announced when the bar opens. */}
      <span
        {...componentRoot("SaveBar")}
        id={messageId}
        role="status"
        className="m-sr-only"
      >
        {open ? message : ""}
      </span>
      {open && (
        <div
          id={id}
          className={cx("m-save-bar", className)}
          role="region"
          aria-labelledby={messageId}
        >
          <span aria-hidden="true">{message}</span>
          <div className="m-actions">
            <Button variant="secondary" onClick={onDiscard} disabled={loading}>
              {discardLabel}
            </Button>
            <Button onClick={onSave} loading={loading}>
              {saveLabel}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

export interface LauncherBarProps {
  /** Accessible name of the bar's region, e.g. "Order online". */
  label: string;
  /** Status line, e.g. "Open until 10pm" or "2 items · £18.50". Announced when it changes. */
  title: ReactNode;
  /** Second line under the title, e.g. the venue's name. Hidden while the bar is narrower than 480px. */
  description?: ReactNode;
  /** Decorative icon or logo before the text. */
  icon?: ReactNode;
  /** Buttons at the end, e.g. the one that opens a SlideOver. */
  actions?: ReactNode;
  /** Surface: default, or inverse for the opposite appearance. */
  tone?: "default" | "inverse";
  /**
   * fixed (default) pins the bar to the bottom of the viewport, clear of the
   * device's home indicator. static leaves it in the page flow, e.g. at the
   * bottom of a panel.
   */
  position?: "fixed" | "static";
  id?: string;
  className?: string;
}

/**
 * A bar along the bottom edge that stays on screen while something is closed
 * or in progress: a status line and the actions that open it, such as an
 * embedded ordering widget's "View basket". Reserve space for it at the end
 * of the page so it never covers content.
 */
export function LauncherBar({
  label,
  title,
  description,
  icon,
  actions,
  tone = "default",
  position = "fixed",
  id,
  className,
}: LauncherBarProps) {
  return (
    <section
      id={id}
      {...componentRoot("LauncherBar")}
      className={cx("m-launcher-bar", className)}
      aria-label={label}
      data-tone={tone === "default" ? undefined : tone}
      data-position={position === "fixed" ? undefined : position}
    >
      {icon && (
        <span className="m-launcher-bar-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {/* Stays mounted and changes content, so each status is read once. */}
      <div className="m-launcher-bar-text" role="status">
        <strong>{title}</strong>
        {description && <span>{description}</span>}
      </div>
      {actions && <div className="m-actions">{actions}</div>}
    </section>
  );
}

/** Site-wide announcement bar with an optional link and dismiss button. */
export function Banner({
  children,
  action,
  onDismiss,
  label = "Announcement",
  dismissLabel = "Dismiss announcement",
  tone = "inverse",
  variant = "bar",
  placement = "inline",
  id,
  className,
}: {
  /** Phrasing content only (text, links, emphasis). Rendered inside a `<p>`. */
  children: ReactNode;
  action?: LinkAction;
  onDismiss?: () => void;
  label?: string;
  dismissLabel?: string;
  /** "inverse" (default) flips the colours; "default" uses the page surface; "accent" paints the brand's accent fill (its accent gradient when it defines one) with on-accent text. */
  tone?: "default" | "inverse" | "accent";
  /** bar: an edge-to-edge strip. floating: an inset, rounded panel with a shadow. */
  variant?: "bar" | "floating";
  /** inline: in the page flow. bottom: fixed to the bottom of the viewport, always with a dismiss button so it never covers content for good. */
  placement?: "inline" | "bottom";
  id?: string;
  className?: string;
}) {
  const root = useRef<HTMLElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const fixed = placement === "bottom";
  // A fixed banner hides itself when dismissed, even if the page keeps it mounted.
  if (dismissed) return null;
  const dismiss =
    onDismiss || fixed
      ? () => {
          onDismiss?.();
          focusAway(root.current);
          if (fixed) setDismissed(true);
        }
      : undefined;
  return (
    <section
      ref={root}
      id={id}
      className={cx("m-banner", className)}
      aria-label={label}
      data-tone={tone === "default" ? undefined : tone}
      data-variant={variant === "bar" ? undefined : variant}
      data-placement={fixed ? "bottom" : undefined}
      {...componentRoot("Banner")}
    >
      <p>
        {children}
        {action && (
          <>
            {" "}
            <KitLink href={action.href}>
              {action.label}
              <span aria-hidden="true"> →</span>
            </KitLink>
          </>
        )}
      </p>
      {dismiss && (
        <button type="button" aria-label={dismissLabel} onClick={dismiss}>
          <Close />
        </button>
      )}
    </section>
  );
}
