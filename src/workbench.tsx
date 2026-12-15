import {
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { headingTag, type HeadingLevel } from "./heading.js";
import { ArrowUp } from "./icons.js";
import { componentRoot, cx } from "./internal.js";
import { KitLink, type ItemGroup } from "./navigation.js";
import { Button } from "./primitives.js";

/** One row of a Workbench list. */
export interface WorkbenchItem {
  /** Unique across every group; `current` and `onSelect` use it. */
  id: string;
  title: string;
  /** A second line under the title, cut off when it does not fit. */
  description?: string;
  /**
   * At the end of the row, e.g. a Badge or a time. It sits inside the row's
   * button or link, so it must not contain links or buttons.
   */
  trailing?: ReactNode;
  /** Makes the row a link. Wins over `onSelect`, which is not called. */
  href?: string;
}

/** Rows under a visible heading. */
export interface WorkbenchGroup extends ItemGroup<WorkbenchItem> {
  /** A line under the group's label, e.g. who it belongs to. */
  description?: string;
}

export interface WorkbenchProps {
  /** Accessible name of the list, which is a navigation landmark. */
  label: string;
  groups: WorkbenchGroup[];
  /** Id of the item whose detail is shown; its row is marked aria-current. */
  current?: string;
  /** Called with the id of a picked row that has no `href`. */
  onSelect?: (id: string) => void;
  /**
   * Heading of the detail, which also names its region. Without a title there
   * is no detail, and the list takes the full width.
   */
  title?: string;
  /** Beside the detail's title, e.g. a Badge. */
  trailing?: ReactNode;
  /** Buttons or links under the detail's title. */
  actions?: ReactNode;
  /** The detail's content. */
  children?: ReactNode;
  /** Level of the group labels and the detail's title; default 2. */
  headingLevel?: HeadingLevel;
  /** Text of the button that returns to the list on narrow screens. */
  backLabel?: string;
  id?: string;
  /** Layout only. */
  className?: string;
}

/**
 * A grouped list with the picked item's detail beside it. From 1024px the list
 * stays in view and scrolls on its own. Below that the detail sits under the
 * list: picking a row moves to it, and a button returns to the list.
 */
export function Workbench({
  label,
  groups,
  current,
  onSelect,
  title,
  trailing,
  actions,
  children,
  headingLevel = 2,
  backLabel = "Back to list",
  id,
  className,
}: WorkbenchProps) {
  const base = useId();
  const list = useRef<HTMLElement>(null);
  const detail = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  /** The picked row whose detail has not been shown yet. */
  const picked = useRef<string | undefined>(undefined);
  const Heading = headingTag(headingLevel);
  const hasDetail = Boolean(title);

  const showDetail = () => {
    const region = detail.current;
    if (!region) return;
    picked.current = undefined;
    // The stylesheet owns the breakpoint: the back button has a box only while
    // the detail sits under the list.
    const stacked = Boolean(back.current?.offsetWidth);
    if (stacked || region.getBoundingClientRect().top < 0)
      region.scrollIntoView({ block: "start" });
    if (stacked) region.focus({ preventScroll: true });
  };
  // Only a pick moves the page: the item shown first, or one the app chooses,
  // never takes focus. The app may change `current` or add the detail later,
  // for example once a route has loaded.
  useEffect(() => {
    if (picked.current !== undefined && picked.current === current)
      showDetail();
  }, [current, hasDetail]);

  const pick = (item: WorkbenchItem) => {
    picked.current = item.id;
    if (item.id === current) showDetail();
  };
  const follow = (event: MouseEvent, item: WorkbenchItem) => {
    // A modified click opens another tab and leaves this page where it is.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    pick(item);
  };
  const returnToList = () => {
    const nav = list.current;
    const row = nav?.querySelector<HTMLElement>(
      ".m-workbench-row[aria-current]",
    );
    (row ?? nav)?.scrollIntoView({ block: row ? "center" : "start" });
    (row ?? nav)?.focus({ preventScroll: true });
  };

  const row = (item: WorkbenchItem) => {
    const isCurrent = current !== undefined && item.id === current;
    const body = (
      <>
        <span className="m-workbench-text">
          <span className="m-workbench-row-title">{item.title}</span>
          {item.description && (
            <span className="m-workbench-row-description">
              {item.description}
            </span>
          )}
        </span>
        {item.trailing && (
          <span className="m-workbench-row-trailing">{item.trailing}</span>
        )}
      </>
    );
    return (
      <li key={item.id}>
        {item.href ? (
          <KitLink
            className="m-workbench-row"
            href={item.href}
            aria-current={isCurrent ? "page" : undefined}
            onClick={(event) => follow(event, item)}
          >
            {body}
          </KitLink>
        ) : (
          <button
            type="button"
            className="m-workbench-row"
            aria-current={isCurrent ? "true" : undefined}
            onClick={() => {
              pick(item);
              onSelect?.(item.id);
            }}
          >
            {body}
          </button>
        )}
      </li>
    );
  };

  return (
    <div
      {...componentRoot("Workbench")}
      id={id}
      className={cx("m-workbench", className)}
      data-detail={hasDetail ? "true" : undefined}
    >
      <nav
        ref={list}
        className="m-workbench-list"
        aria-label={label}
        tabIndex={-1}
      >
        <div className="m-workbench-scroll">
          {groups.map((group, index) => {
            const labelId = `${base}-group-${index}`;
            return (
              <div
                key={`${group.label}-${index}`}
                className="m-workbench-group"
              >
                <Heading id={labelId} className="m-workbench-group-label">
                  {group.label}
                </Heading>
                {group.description && (
                  <p
                    id={`${labelId}-description`}
                    className="m-workbench-group-description"
                  >
                    {group.description}
                  </p>
                )}
                <ul
                  className="m-workbench-rows"
                  aria-labelledby={
                    group.description
                      ? `${labelId} ${labelId}-description`
                      : labelId
                  }
                >
                  {group.items.map(row)}
                </ul>
              </div>
            );
          })}
        </div>
      </nav>
      {hasDetail && (
        <section
          ref={detail}
          className="m-workbench-detail"
          aria-labelledby={`${base}-title`}
          tabIndex={-1}
        >
          <Button
            ref={back}
            variant="ghost"
            size="sm"
            className="m-workbench-back"
            icon={<ArrowUp />}
            onClick={returnToList}
          >
            {backLabel}
          </Button>
          <div className="m-workbench-header">
            <Heading id={`${base}-title`} className="m-workbench-title">
              {title}
            </Heading>
            {trailing}
          </div>
          {actions && <div className="m-workbench-actions">{actions}</div>}
          {children}
        </section>
      )}
    </div>
  );
}
