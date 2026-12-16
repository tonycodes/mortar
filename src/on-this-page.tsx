import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { KitLink } from "./navigation.js";
import { headingTag, type HeadingLevel } from "./heading.js";
import { componentRoot, cx, useDomId } from "./internal.js";

export interface OnThisPageItem {
  /** The heading's id on the page. */
  id: string;
  label: string;
  /** The heading's level (default 2); deeper headings are indented, up to two steps. */
  level?: HeadingLevel;
}
export interface OnThisPageProps {
  /** The page's headings, in order. Without any, nothing shows. */
  items: OnThisPageItem[];
  /** The visible heading, which names the list (default "On this page"). */
  label?: string;
  headingLevel?: HeadingLevel;
  /** The id of the heading to mark. By default the list follows the page as it scrolls. */
  current?: string;
  /** Content under the list, such as a link to edit the page. */
  footer?: ReactNode;
  id?: string;
  className?: string;
}

/** How far under the line a link scrolls to a heading still counts as read. */
const SLACK = 24;

/** The box a heading scrolls in, or undefined when that is the window. */
function scrollerOf(element: Element): Element | undefined {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (node === document.body || node === document.documentElement) return;
    if (
      /auto|scroll/.test(getComputedStyle(node).overflowY) &&
      node.scrollHeight > node.clientHeight
    )
      return node;
  }
  return undefined;
}

/**
 * The id of the heading being read: the last one that has reached the line a
 * link would scroll it to. Above the first, the first when it is on screen. At
 * the end of the page, where short sections never reach that line, the one
 * the address names when it is on screen, or the last.
 */
function headingInView(
  ids: string[],
  root: Document | ShadowRoot,
): string | undefined {
  const headings = ids
    .map((id) => root.getElementById(id))
    .filter((heading): heading is HTMLElement => !!heading);
  const first = headings[0];
  if (!first) return undefined;
  const pane = scrollerOf(first);
  const scroller = pane ?? document.documentElement;
  const box = pane?.getBoundingClientRect();
  const top = box?.top ?? 0;
  const bottom = box?.bottom ?? window.innerHeight;
  const length = (value: string) => parseFloat(value) || 0;
  const padding = length(getComputedStyle(scroller).scrollPaddingTop);
  const onScreen = headings.filter((heading) => {
    const rect = heading.getBoundingClientRect();
    return rect.bottom > top && rect.top < bottom;
  });
  if (scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 2) {
    const named = onScreen.find(({ id }) =>
      [`#${id}`, `#${encodeURIComponent(id)}`].includes(location.hash),
    );
    if (named) return named.id;
    if (scroller.scrollTop > 0 && onScreen.length)
      return onScreen[onScreen.length - 1]?.id;
  }
  const reached = headings.filter(
    (heading) =>
      heading.getBoundingClientRect().top <=
      top + padding + length(getComputedStyle(heading).scrollMarginTop) + SLACK,
  );
  return (reached[reached.length - 1] ?? onScreen[0])?.id;
}

/** Follows the page as it scrolls, whether the window or a pane scrolls it. */
function useHeadingInView(
  ids: string[],
  nav: RefObject<HTMLElement | null>,
  follow: boolean,
) {
  const [inView, setInView] = useState<string>();
  const key = ids.join("\n");
  useEffect(() => {
    if (!follow || !key || !nav.current) return;
    const root = nav.current.getRootNode() as Document | ShadowRoot;
    let frame = 0;
    const measure = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        setInView(headingInView(key.split("\n"), root));
      });
    };
    measure();
    // Scroll events from a pane don't bubble, so they are caught on the way down.
    const scroll = { capture: true, passive: true } as const;
    root.addEventListener("scroll", measure, scroll);
    window.addEventListener("scroll", measure, scroll);
    window.addEventListener("resize", measure);
    window.addEventListener("hashchange", measure);
    // Images and late content move the headings.
    const resized =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(measure);
    resized?.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("scroll", measure, scroll);
      window.removeEventListener("scroll", measure, scroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("hashchange", measure);
      resized?.disconnect();
    };
  }, [key, follow, nav]);
  return inView;
}

/**
 * The headings of the current page, with the one in view marked. It stays on
 * screen beside the page: pass it to StackedShell's or DocsShell's `aside`, or
 * put it in a column of your own.
 */
export function OnThisPage({
  items,
  label = "On this page",
  headingLevel = 2,
  current,
  footer,
  id,
  className,
}: OnThisPageProps) {
  const nav = useRef<HTMLElement>(null);
  const titleId = useDomId("m-on-this-page-");
  const inView = useHeadingInView(
    items.map((item) => item.id),
    nav,
    current === undefined,
  );
  const marked = current ?? inView;
  // A list longer than the screen scrolls on its own to keep the mark in it.
  useEffect(() => {
    const list = nav.current;
    const link = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || !link || list.scrollHeight <= list.clientHeight) return;
    const box = list.getBoundingClientRect();
    const row = link.getBoundingClientRect();
    if (row.top < box.top) list.scrollTop -= box.top - row.top + SLACK;
    else if (row.bottom > box.bottom)
      list.scrollTop += row.bottom - box.bottom + SLACK;
  }, [marked]);
  if (!items.length) return null;
  const Heading = headingTag(headingLevel);
  const shallowest = Math.min(...items.map((item) => item.level ?? 2));
  return (
    <nav
      {...componentRoot("OnThisPage")}
      ref={nav}
      id={id}
      className={cx("m-on-this-page", className)}
      aria-labelledby={titleId}
    >
      <Heading id={titleId}>{label}</Heading>
      <ul>
        {items.map((item) => (
          <li
            key={item.id}
            data-depth={
              Math.min(2, (item.level ?? 2) - shallowest) || undefined
            }
          >
            <KitLink
              href={`#${encodeURIComponent(item.id)}`}
              aria-current={item.id === marked ? "location" : undefined}
            >
              {item.label}
            </KitLink>
          </li>
        ))}
      </ul>
      {footer && <div className="m-on-this-page-footer">{footer}</div>}
    </nav>
  );
}
