import {
  Popover as HeadlessPopover,
  PopoverButton,
  PopoverPanel,
} from "@headlessui/react";
import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { ChevronDown } from "./icons.js";
import { componentRoot, cx } from "./internal.js";

/**
 * A short label shown beside a control on hover and keyboard focus, such as
 * the name of an icon-only button. It meets WCAG 1.4.13: the pointer can move
 * onto it, Escape dismisses it, and it stays until the pointer or focus
 * leaves. It describes the trigger (aria-describedby) unless the trigger's
 * accessible name already says the same thing.
 */
export function Tooltip({
  content,
  children,
  placement = "top",
  delay = 300,
  className,
}: {
  /** The tooltip text. Keep it short; never put the only copy of essential information here. */
  content: string;
  /** One focusable element, such as a Button or icon-only Button. */
  children: ReactElement<Record<string, unknown>>;
  /** Above (default) or below the trigger; it flips when there is no room. */
  placement?: "top" | "bottom";
  /** Milliseconds before a hover shows it. Keyboard focus shows it at once. */
  delay?: number;
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState(placement);
  const [shift, setShift] = useState(0);
  const dismissed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tip = useRef<HTMLSpanElement>(null);
  const clear = () => clearTimeout(timer.current);
  const show = useCallback(() => {
    if (!dismissed.current) setOpen(true);
  }, []);
  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setOpen(false);
  }, []);
  useEffect(() => clear, []);
  // Escape dismisses it from anywhere, focused or only hovered.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      dismissed.current = true;
      hide();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, hide]);
  // Keep it on screen: flip when there is no room, and shift along the edge.
  useLayoutEffect(() => {
    if (!open) {
      setSide(placement);
      setShift(0);
      return;
    }
    const el = tip.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const margin = 8;
    if (placement === "top" && rect.top < margin) setSide("bottom");
    if (placement === "bottom" && rect.bottom > innerHeight - margin)
      setSide("top");
    const width = document.documentElement.clientWidth;
    if (rect.left < margin) setShift(margin - rect.left);
    else if (rect.right > width - margin) setShift(width - margin - rect.right);
  }, [open, placement]);

  const child = isValidElement(children) ? children : null;
  // Already named by the same text (an aria-label, or an icon-only Button's
  // hidden label): describing it too would read it twice.
  const named =
    child?.props["aria-label"] === content ||
    (child?.props.iconOnly === true && child.props.children === content);
  const trigger = child
    ? cloneElement(child, {
        "aria-describedby":
          [child.props["aria-describedby"], named ? null : id]
            .filter(Boolean)
            .join(" ") || undefined,
      })
    : children;
  return (
    <span
      className={cx("m-tooltip-anchor", className)}
      {...componentRoot("Tooltip")}
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return;
        clear();
        timer.current = setTimeout(show, delay);
      }}
      onPointerLeave={() => {
        dismissed.current = false;
        hide();
      }}
      onFocus={(event) => {
        // Keyboard focus only: a click also focuses, but already has the pointer.
        const target = event.target as HTMLElement;
        if (target.matches?.(":focus-visible")) show();
      }}
      onBlur={() => {
        dismissed.current = false;
        hide();
      }}
    >
      {trigger}
      <span
        ref={tip}
        id={id}
        role="tooltip"
        className="m-tooltip"
        data-placement={side}
        data-open={open || undefined}
        style={
          shift ? ({ "--m-tooltip-shift": `${shift}px` } as never) : undefined
        }
      >
        {content}
      </span>
    </span>
  );
}

/**
 * A button that opens a small panel of content anchored to it: filters,
 * column options, details or a short form. Not modal; focus moves into the
 * panel when it opens, Escape or a click outside closes it, and focus returns
 * to the button. For a menu of actions use Dropdown; for a task that needs
 * the whole screen use Modal or SlideOver.
 */
export function Popover({
  label,
  title,
  children,
  variant = "secondary",
  icon,
  iconOnly = false,
  align = "start",
  className,
}: {
  /** The button's text, and its accessible name when iconOnly. */
  label: string;
  /** An optional heading at the top of the panel, which also names it. Defaults to label as the panel's name. */
  title?: string;
  /** The panel content, or a function of `{ close }` for content that closes it, such as an Apply button. */
  children: ReactNode | ((api: { close: () => void }) => ReactNode);
  variant?: "primary" | "secondary" | "ghost";
  /** A decorative icon before the label. */
  icon?: ReactNode;
  /** Shows only the icon; label stays the accessible name. */
  iconOnly?: boolean;
  /** Which edge of the button the panel lines up with. */
  align?: "start" | "center" | "end";
  className?: string;
}) {
  const titleId = useId();
  return (
    <HeadlessPopover className="m-popover-root" {...componentRoot("Popover")}>
      {({ close }) => (
        <>
          <PopoverButton
            className={cx("m-button", `m-button-${variant}`, className)}
            aria-label={iconOnly ? label : undefined}
            data-icon-only={iconOnly || undefined}
          >
            {icon && (
              <span className="m-button-icon" aria-hidden="true">
                {icon}
              </span>
            )}
            {!iconOnly && label}
            {!iconOnly && (
              <span className="m-button-icon" aria-hidden="true">
                <ChevronDown />
              </span>
            )}
          </PopoverButton>
          <PopoverPanel
            anchor={align === "center" ? "bottom" : `bottom ${align}`}
            focus
            transition
            className="m-popover"
            role="group"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : label}
          >
            {title && (
              <p className="m-popover-title" id={titleId}>
                {title}
              </p>
            )}
            {typeof children === "function" ? children({ close }) : children}
          </PopoverPanel>
        </>
      )}
    </HeadlessPopover>
  );
}
