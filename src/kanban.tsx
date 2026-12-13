import { useId, type KeyboardEvent, type ReactNode } from "react";
import { headingTag, type HeadingLevel } from "./heading.js";
import { componentRoot, cx } from "./internal.js";
import { KitLink } from "./navigation.js";
import { Badge, Button, type Tone } from "./primitives.js";

/** One card on a Kanban board. */
export interface KanbanItem {
  id: string;
  /** The item's name, and its only button or link (it opens the item). */
  title: string;
  /** Small text above the title, e.g. "GD-61 · GitDocs". */
  eyebrow?: string;
  /** A line under the title. */
  description?: ReactNode;
  /** Status badges in Mortar's tones; each always carries its text. */
  badges?: { label: string; tone?: Tone }[];
  /** For example the owner and "moved 10:40". No links or buttons. */
  meta?: ReactNode;
  /** For example a small Button. Rendered beside the title, never inside it. */
  actions?: ReactNode;
  /**
   * Makes the title a button that calls this. Ignored when `href` is set:
   * href wins and the title is a link.
   */
  onSelect?: () => void;
  /** Makes the title a link. Wins over `onSelect`. */
  href?: string;
}

/** One labelled column of a Kanban board. */
export interface KanbanColumn {
  id: string;
  title: string;
  description?: string;
  /** Shown beside the title. Defaults to the number of items. */
  count?: number;
  /** Controlled: hides the items and shows `collapsedSummary` instead. */
  collapsed?: boolean;
  /** Shown instead of the items while collapsed, e.g. "3 delivered". */
  collapsedSummary?: string;
  /** Renders a Show / Collapse button in the column header that calls this. */
  onToggleCollapsed?: () => void;
  items: KanbanItem[];
  /** Shown when `items` is empty. Default: a quiet "Nothing here". */
  empty?: ReactNode;
}

export interface KanbanProps {
  /** Accessible name of the board. */
  label: string;
  columns: KanbanColumn[];
  /**
   * scroll (default): columns side by side, scrolling sideways when they do
   * not fit; under 640px they stack. stack: columns stacked at any width.
   */
  layout?: "scroll" | "stack";
  /** Level of the column titles; default 3. */
  headingLevel?: HeadingLevel;
  /** Layout only. */
  className?: string;
}

const MOVES = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
]);

/** The focusable titles of each expanded column of this board, in order. */
function titlesByColumn(board: HTMLElement) {
  return [...board.querySelectorAll<HTMLElement>(".m-kanban-column")]
    .filter((column) => column.closest(".m-kanban") === board)
    .map((column) => [
      ...column.querySelectorAll<HTMLElement>(
        ".m-kanban-list:not([hidden]) > li > :is(a, button).m-kanban-title",
      ),
    ]);
}

/**
 * Arrow keys on a title: Up and Down within the column, Left and Right to the
 * same position in the nearest column that has items (clamped to its last
 * item), Home and End to the column's ends. No wrapping. Every title stays in
 * the tab order; this only speeds movement up.
 */
function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const target = event.target as HTMLElement;
  if (!MOVES.has(event.key) || event.altKey || event.ctrlKey || event.metaKey)
    return;
  if (!target.matches(":is(a, button).m-kanban-title")) return;
  const board = event.currentTarget;
  const columns = titlesByColumn(board);
  const column = columns.findIndex((titles) => titles.includes(target));
  if (column === -1) return;
  const titles = columns[column];
  const index = titles.indexOf(target);
  event.preventDefault();
  let next: HTMLElement | undefined;
  if (event.key === "ArrowDown") next = titles[index + 1];
  else if (event.key === "ArrowUp") next = titles[index - 1];
  else if (event.key === "Home") next = titles[0];
  else if (event.key === "End") next = titles[titles.length - 1];
  else {
    const step = event.key === "ArrowRight" ? 1 : -1;
    for (let c = column + step; c >= 0 && c < columns.length; c += step)
      if (columns[c].length) {
        next = columns[c][Math.min(index, columns[c].length - 1)];
        break;
      }
  }
  if (!next || next === target) return;
  next.focus();
  next.scrollIntoView?.({ block: "nearest", inline: "nearest" });
}

function Title({ item }: { item: KanbanItem }) {
  if (item.href)
    return (
      <KitLink className="m-kanban-title" href={item.href}>
        {item.title}
      </KitLink>
    );
  if (item.onSelect)
    return (
      <button type="button" className="m-kanban-title" onClick={item.onSelect}>
        {item.title}
      </button>
    );
  return <span className="m-kanban-title">{item.title}</span>;
}

function Card({ item }: { item: KanbanItem }) {
  return (
    <li>
      {item.eyebrow && <p className="m-kanban-eyebrow">{item.eyebrow}</p>}
      <Title item={item} />
      {item.description && (
        <div className="m-kanban-description">{item.description}</div>
      )}
      {item.badges && item.badges.some((badge) => badge.label) && (
        <div className="m-kanban-badges">
          {item.badges
            .filter((badge) => badge.label)
            .map((badge, index) => (
              <Badge key={`${badge.label}-${index}`} tone={badge.tone}>
                {badge.label}
              </Badge>
            ))}
        </div>
      )}
      {item.meta && <div className="m-kanban-meta">{item.meta}</div>}
      {item.actions && <div className="m-kanban-actions">{item.actions}</div>}
    </li>
  );
}

function Column({
  column,
  id,
  headingLevel,
}: {
  column: KanbanColumn;
  id: string;
  headingLevel: HeadingLevel;
}) {
  const Heading = headingTag(headingLevel);
  const headingId = `${id}-heading`;
  const listId = `${id}-list`;
  const collapsed = column.collapsed === true;
  const empty = column.items.length === 0;
  return (
    <section className="m-kanban-column" aria-labelledby={headingId}>
      <div className="m-kanban-header">
        <Heading id={headingId} className="m-kanban-heading">
          {`${column.title} `}
          <span className="m-kanban-count">
            {column.count ?? column.items.length}
          </span>
        </Heading>
        {column.onToggleCollapsed && (
          <Button
            variant="ghost"
            size="sm"
            className="m-kanban-toggle"
            aria-expanded={!collapsed}
            aria-controls={listId}
            onClick={column.onToggleCollapsed}
          >
            {collapsed ? "Show" : "Collapse"}
            <span className="m-sr-only"> {column.title}</span>
          </Button>
        )}
      </div>
      {column.description && (
        <p className="m-kanban-column-description">{column.description}</p>
      )}
      <ul id={listId} className="m-kanban-list" hidden={collapsed || empty}>
        {column.items.map((item) => (
          <Card key={item.id} item={item} />
        ))}
      </ul>
      {collapsed
        ? column.collapsedSummary && (
            <p className="m-kanban-summary">{column.collapsedSummary}</p>
          )
        : empty && (
            <div className="m-kanban-empty">
              {column.empty ?? "Nothing here"}
            </div>
          )}
    </section>
  );
}

/**
 * A board of labelled columns of item cards, such as Ready, In progress,
 * Blocked and Done. Moves between columns happen through the app's own
 * actions; there is no drag and drop.
 */
export function Kanban({
  label,
  columns,
  layout = "scroll",
  headingLevel = 3,
  className,
}: KanbanProps) {
  // useId's punctuation is not valid in a CSS id selector; keep it plain.
  const id = `m-kanban-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <section
      {...componentRoot("Kanban")}
      className={cx("m-kanban", className)}
      aria-label={label}
      data-layout={layout === "stack" ? "stack" : "scroll"}
      onKeyDown={moveFocus}
    >
      {columns.map((column, index) => (
        <Column
          key={column.id}
          column={column}
          id={`${id}-${index}`}
          headingLevel={headingLevel}
        />
      ))}
    </section>
  );
}
