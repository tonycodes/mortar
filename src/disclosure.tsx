import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { type HeadingLevel, headingTag } from "./heading.js";
import { ChevronDown } from "./icons.js";
import { componentRoot, cx } from "./internal.js";

export type AccordionItem = {
  /** Stable id, used in `value` and `onChange`. */
  id: string;
  title: string;
  content: ReactNode;
};

// More panels than this would crowd the landmarks list (WAI-ARIA accordion
// pattern), so they are not regions.
const MAX_REGIONS = 6;

/**
 * Next header index for ArrowDown, ArrowUp, Home and End in a vertical set
 * (wrapping), or null for any other key.
 */
function verticalIndex(key: string, index: number, count: number) {
  if (key === "ArrowDown") return (index + 1) % count;
  if (key === "ArrowUp") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

function AccordionPanel({
  id,
  labelledBy,
  open,
  region,
  onFound,
  children,
}: {
  id: string;
  labelledBy: string;
  open: boolean;
  region: boolean;
  onFound: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const found = useRef(onFound);
  found.current = onFound;
  // React renders a closed panel with plain `hidden` (so server markup is
  // closed too); here it becomes `hidden="until-found"`, which lets the
  // browser's find-in-page reach the text and open the panel on a match.
  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel || open) return;
    panel.setAttribute("hidden", "until-found");
    const reveal = () => found.current();
    panel.addEventListener("beforematch", reveal);
    return () => panel.removeEventListener("beforematch", reveal);
  }, [open]);
  return (
    <div
      ref={ref}
      id={id}
      className="m-accordion-panel"
      role={region ? "region" : undefined}
      aria-labelledby={region ? labelledBy : undefined}
      hidden={!open}
    >
      {children}
    </div>
  );
}

export function Accordion({
  id,
  className,
  items,
  multiple = false,
  value,
  defaultValue,
  onChange,
  headingLevel = 3,
  variant = "plain",
}: {
  id?: string;
  className?: string;
  items: AccordionItem[];
  /** Lets several items be open at once. By default opening one closes the others. */
  multiple?: boolean;
  /** The open items' ids (controlled). */
  value?: string[];
  /** The ids open on first render (uncontrolled). */
  defaultValue?: string[];
  /** Called with the open items' ids after a header is toggled. */
  onChange?: (value: string[]) => void;
  /** Level of each item's heading, which wraps its toggle button (default 3). */
  headingLevel?: HeadingLevel;
  /** plain (default): items separated by rules, for a card or panel. cards: each item is its own card. */
  variant?: "plain" | "cards";
}) {
  const base = useId();
  const [internal, setInternal] = useState<string[]>(defaultValue ?? []);
  const open = value ?? internal;
  const Heading = headingTag(headingLevel);
  const region = items.length <= MAX_REGIONS;
  const buttonId = (item: string) => `${base}-${item}-button`;
  const setOpen = (item: string, next: boolean) => {
    if (open.includes(item) === next) return;
    const updated = next
      ? multiple
        ? [...open, item]
        : [item]
      : open.filter((other) => other !== item);
    if (value === undefined) setInternal(updated);
    onChange?.(updated);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const index = items.findIndex(
      (item) => buttonId(item.id) === (e.target as Element).id,
    );
    if (index < 0) return;
    const next = verticalIndex(e.key, index, items.length);
    if (next === null) return;
    e.preventDefault();
    document.getElementById(buttonId(items[next].id))?.focus();
  };
  return (
    <div
      id={id}
      className={cx("m-accordion", className)}
      {...componentRoot("Accordion")}
      data-variant={variant === "plain" ? undefined : variant}
      onKeyDown={onKeyDown}
    >
      {items.map((item) => {
        const expanded = open.includes(item.id);
        const panelId = `${base}-${item.id}-panel`;
        return (
          <div key={item.id} className="m-accordion-item">
            <Heading className="m-accordion-heading">
              <button
                type="button"
                id={buttonId(item.id)}
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => setOpen(item.id, !expanded)}
              >
                <span>{item.title}</span>
                <ChevronDown />
              </button>
            </Heading>
            <AccordionPanel
              id={panelId}
              labelledBy={buttonId(item.id)}
              open={expanded}
              region={region}
              onFound={() => setOpen(item.id, true)}
            >
              {item.content}
            </AccordionPanel>
          </div>
        );
      })}
    </div>
  );
}
