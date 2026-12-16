import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { KitLink } from "./navigation.js";
import { Dropdown, type DropdownItem } from "./primitives.js";
import { ChevronDown } from "./icons.js";
import { componentRoot, cx, useDomId } from "./internal.js";

/** A page, or a group when it has no `href`. */
export interface PageTreeItem {
  id: string;
  label: string;
  /** The page's address. Without it the item is a group, whose title opens and closes it. */
  href?: string;
  /** The page being shown; marked aria-current="page". */
  current?: boolean;
  /** Icon before the label. Decorative. */
  icon?: ReactNode;
  /** Shown at the end of the row, such as a status Badge. */
  trailing?: ReactNode;
  children?: PageTreeItem[];
}
/** Where a page was moved to. */
export interface PageTreeMove {
  id: string;
  /** The new parent, or null at the top level. */
  parentId: string | null;
  /** Its place among the new parent's children, counted without the page itself. */
  index: number;
}
export interface PageTreeProps {
  /** Names the tree, such as "Pages". */
  label: string;
  items: PageTreeItem[];
  /** Turns on drag to reorder and the move actions. Save the move and pass the new `items`. */
  onMove?: (move: PageTreeMove) => void;
  /** Turns on inline rename. Called with the new, trimmed label when it changed. */
  onRename?: (id: string, label: string) => void;
  /** Turns on "Add page inside". Called with the parent's id, which opens. */
  onAdd?: (parentId: string) => void;
  /** Turns on "Delete". Ask for confirmation here when it cannot be undone. */
  onDelete?: (id: string) => void;
  /** More actions for a row's menu, such as Duplicate. */
  actions?: (item: PageTreeItem) => DropdownItem[];
  /** The ids of the open items. Set it with `onOpenItemsChange` to control them. */
  openItems?: string[];
  /** The ids open at first. The parents of the current page always open. */
  defaultOpenItems?: string[];
  onOpenItemsChange?: (ids: string[]) => void;
  id?: string;
  className?: string;
}

/** Where an item is in the tree. */
interface Place {
  item: PageTreeItem;
  siblings: PageTreeItem[];
  index: number;
  /** From the top level down to the parent. */
  parents: PageTreeItem[];
}
function find(
  items: PageTreeItem[],
  match: (item: PageTreeItem) => boolean | undefined,
  parents: PageTreeItem[] = [],
): Place | undefined {
  for (const [index, item] of items.entries()) {
    if (match(item)) return { item, siblings: items, index, parents };
    const inside = find(item.children ?? [], match, [...parents, item]);
    if (inside) return inside;
  }
  return undefined;
}
const byId = (items: PageTreeItem[], id: string) =>
  find(items, (item) => item.id === id);
const parentOf = (place: Place) => place.parents[place.parents.length - 1];

/** The four moves a keyboard or the row's menu can make, where they are possible. */
function movesOf(items: PageTreeItem[], place: Place) {
  const { item, siblings, index, parents } = place;
  const parent = parentOf(place);
  const previous = siblings[index - 1];
  const to = (
    parentId: string | null,
    index: number,
    label: string,
  ): { move: PageTreeMove; label: string } => ({
    move: { id: item.id, parentId, index },
    label,
  });
  const grandparent = parents[parents.length - 2];
  return {
    up: index > 0 ? to(parent?.id ?? null, index - 1, "Move up") : undefined,
    down:
      index < siblings.length - 1
        ? to(parent?.id ?? null, index + 1, "Move down")
        : undefined,
    in: previous
      ? to(
          previous.id,
          previous.children?.length ?? 0,
          `Move into ${previous.label}`,
        )
      : undefined,
    out: parent
      ? to(
          grandparent?.id ?? null,
          (byId(items, parent.id)?.index ?? 0) + 1,
          `Move out of ${parent.label}`,
        )
      : undefined,
  };
}

type Zone = "before" | "inside" | "after";

/** The move a drop would make, or undefined when it would change nothing or is not allowed. */
function dropMove(
  items: PageTreeItem[],
  id: string,
  targetId: string,
  zone: Zone,
  targetOpen: boolean,
): PageTreeMove | undefined {
  const dragged = byId(items, id);
  const target = byId(items, targetId);
  if (!dragged || !target || id === targetId) return undefined;
  // Never into its own pages.
  if (target.parents.some((parent) => parent.id === id)) return undefined;
  const others = (siblings: PageTreeItem[]) =>
    siblings.filter((item) => item.id !== id);
  const children = target.item.children ?? [];
  let move: PageTreeMove;
  if (zone === "inside")
    move = { id, parentId: targetId, index: others(children).length };
  // The line under an open parent is above its first page.
  else if (zone === "after" && targetOpen && children.length)
    move = { id, parentId: targetId, index: 0 };
  else
    move = {
      id,
      parentId: parentOf(target)?.id ?? null,
      index:
        others(target.siblings).findIndex((item) => item.id === targetId) +
        (zone === "after" ? 1 : 0),
    };
  const same =
    (parentOf(dragged)?.id ?? null) === move.parentId &&
    dragged.index === move.index;
  return same ? undefined : move;
}

/** What to say and where to put focus once the app's new items arrive. */
type Pending =
  | { kind: "move"; id: string; to: string }
  | { kind: "delete"; id: string; label: string; next?: string }
  | { kind: "rename"; id: string; to: string };

/** A parent and its pages in order, to tell a saved move from any other change. */
const orderOf = (parentId: string | null | undefined, ids: string[]) =>
  JSON.stringify([parentId ?? null, ids]);

/**
 * A site's pages as a tree people can edit: nest, reorder by drag or
 * keyboard, rename in place, and act on a row from its menu. Every edit is a
 * callback; the tree shows the `items` it is given.
 */
export function PageTree({
  label,
  items,
  onMove,
  onRename,
  onAdd,
  onDelete,
  actions,
  openItems,
  defaultOpenItems,
  onOpenItemsChange,
  id,
  className,
}: PageTreeProps) {
  const root = useRef<HTMLElement>(null);
  const base = useDomId("m-page-tree-");
  const currentPlace = find(items, (item) => item.current);
  const currentParents = (currentPlace?.parents ?? []).map((item) => item.id);
  const [ownOpen, setOwnOpen] = useState(() => [
    ...new Set([...(defaultOpenItems ?? []), ...currentParents]),
  ]);
  const open = openItems ?? ownOpen;
  const [renaming, setRenaming] = useState<string>();
  const [dragging, setDragging] = useState<string>();
  const [over, setOver] = useState<{ id: string; zone: Zone }>();
  const [status, setStatus] = useState("");
  const pending = useRef<Pending>(undefined);
  /** The row that takes focus back when its field is replaced by its title. */
  const refocus = useRef<string>(undefined);

  const setOpen = (ids: string[], show: boolean) => {
    const rest = open.filter((value) => !ids.includes(value));
    const next = show ? [...rest, ...ids] : rest;
    if (next.length === open.length && next.every((v) => open.includes(v)))
      return;
    if (openItems === undefined) setOwnOpen(next);
    onOpenItemsChange?.(next);
  };
  // Going to a page opens its parents; closing them afterwards is respected.
  const reveal = currentParents.join("\n");
  const shown = useRef<string>(undefined);
  useEffect(() => {
    const key = `${currentPlace?.item.id}\n${reveal}`;
    if (shown.current === key) return;
    shown.current = key;
    if (currentParents.length) setOpen(currentParents, true);
  });

  const focusRow = (target: string) => {
    const row = root.current?.querySelector<HTMLElement>(
      `[data-page="${CSS.escape(target)}"]`,
    );
    (
      row?.querySelector<HTMLElement>(".m-page-tree-title:is(a, button)") ??
      row?.querySelector<HTMLElement>("button")
    )?.focus();
  };
  useLayoutEffect(() => {
    if (renaming !== undefined || refocus.current === undefined) return;
    focusRow(refocus.current);
    refocus.current = undefined;
  }, [renaming]);
  // The app owns the items, so a move is only announced once it shows. A
  // moved row is a new element, and a deleted one is gone, so focus follows.
  useEffect(() => {
    const edit = pending.current;
    if (!edit) return;
    const place = byId(items, edit.id);
    const active = document.activeElement;
    const free =
      !active || active === document.body || root.current?.contains(active);
    if (edit.kind === "delete") {
      if (place) return;
      setStatus(`Deleted ${edit.label}`);
      if (free && edit.next) focusRow(edit.next);
    } else if (!place) {
      // Gone for another reason.
    } else if (edit.kind === "rename") {
      if (place.item.label !== edit.to) return;
      setStatus(`Renamed to ${place.item.label}`);
    } else {
      const ids = place.siblings.map((item) => item.id);
      if (orderOf(parentOf(place)?.id, ids) !== edit.to) return;
      const parent = parentOf(place);
      setStatus(
        `Moved ${place.item.label}${parent ? ` into ${parent.label}` : ""}, ${place.index + 1} of ${place.siblings.length}`,
      );
      if (free) focusRow(edit.id);
    }
    pending.current = undefined;
  }, [items]);

  const move = (to: PageTreeMove) => {
    if (!onMove) return;
    const siblings = to.parentId
      ? (byId(items, to.parentId)?.item.children ?? [])
      : items;
    const ids = siblings.map((item) => item.id).filter((id) => id !== to.id);
    ids.splice(to.index, 0, to.id);
    pending.current = {
      kind: "move",
      id: to.id,
      to: orderOf(to.parentId, ids),
    };
    if (to.parentId) setOpen([to.parentId], true);
    onMove(to);
  };
  const rename = (item: PageTreeItem, value: string | null, focus: boolean) => {
    setRenaming(undefined);
    const next = value?.trim();
    if (next && next !== item.label) {
      pending.current = { kind: "rename", id: item.id, to: next };
      onRename?.(item.id, next);
    }
    if (focus) refocus.current = item.id;
  };
  const remove = (place: Place) => {
    const next =
      place.siblings[place.index + 1] ??
      place.siblings[place.index - 1] ??
      parentOf(place);
    pending.current = {
      kind: "delete",
      id: place.item.id,
      label: place.item.label,
      next: next?.id,
    };
    onDelete?.(place.item.id);
  };
  const menuOf = (place: Place): DropdownItem[] => {
    const { item } = place;
    const moves = movesOf(items, place);
    // The menu draws a divider wherever the section changes.
    const entries: DropdownItem[] = [
      ...(onRename
        ? [{ label: "Rename", onSelect: () => setRenaming(item.id) }]
        : []),
      ...(onAdd
        ? [
            {
              label: "Add page inside",
              onSelect: () => {
                setOpen([item.id], true);
                onAdd(item.id);
              },
            },
          ]
        : []),
      ...(onMove
        ? [moves.up, moves.down, moves.in, moves.out].flatMap((entry) =>
            entry
              ? [
                  {
                    label: entry.label,
                    section: "",
                    onSelect: () => move(entry.move),
                  },
                ]
              : [],
          )
        : []),
      ...(actions?.(item) ?? []),
    ];
    if (onDelete)
      entries.push({
        label: "Delete",
        section: entries[entries.length - 1]?.section === "" ? undefined : "",
        danger: true,
        onSelect: () => remove(place),
      });
    return entries;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, place: Place) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === "F2" && onRename) {
      event.preventDefault();
      setRenaming(place.item.id);
      return;
    }
    if (!onMove || !event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const direction = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowRight: rtl ? "out" : "in",
      ArrowLeft: rtl ? "in" : "out",
    }[event.key] as "up" | "down" | "in" | "out" | undefined;
    if (!direction) return;
    // Alt+Left is the browser's Back on some systems.
    event.preventDefault();
    const to = movesOf(items, place)[direction];
    if (to) move(to.move);
  };
  const onDragOver = (event: DragEvent<HTMLElement>, item: PageTreeItem) => {
    if (!dragging) return;
    const box = event.currentTarget.getBoundingClientRect();
    const y = (event.clientY - box.top) / box.height;
    const zone = y < 0.28 ? "before" : y > 0.72 ? "after" : "inside";
    if (!dropMove(items, dragging, item.id, zone, open.includes(item.id))) {
      setOver(undefined);
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (over?.id !== item.id || over.zone !== zone)
      setOver({ id: item.id, zone });
  };

  const list = (
    siblings: PageTreeItem[],
    parents: PageTreeItem[],
    path: string,
  ): ReactNode =>
    siblings.map((item, index) => {
      const place = { item, siblings, index, parents };
      const children = item.children ?? [];
      const expanded = open.includes(item.id);
      const listId = `${path}-${index}`;
      const disclosure = {
        "aria-expanded": expanded,
        "aria-controls": listId,
        onClick: () => setOpen([item.id], !expanded),
      };
      const menu = menuOf(place);
      const shortcuts =
        [
          onRename && "F2",
          onMove && "Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight",
        ]
          .filter(Boolean)
          .join(" ") || undefined;
      const title = (
        <>
          {item.icon && (
            <span className="m-nav-icon" aria-hidden="true">
              {item.icon}
            </span>
          )}
          <span className="m-page-tree-label">{item.label}</span>
        </>
      );
      return (
        <li key={item.id}>
          <div
            className="m-page-tree-row"
            data-page={item.id}
            data-dragging={dragging === item.id || undefined}
            data-drop={over?.id === item.id ? over.zone : undefined}
            draggable={onMove && renaming !== item.id ? true : undefined}
            onKeyDown={(event) => onKeyDown(event, place)}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", item.label);
              setDragging(item.id);
            }}
            onDragEnd={() => {
              setDragging(undefined);
              setOver(undefined);
            }}
            onDragOver={(event) => onDragOver(event, item)}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node))
                setOver(undefined);
            }}
            onDrop={(event) => {
              if (!dragging) return;
              event.preventDefault();
              const to =
                over?.id === item.id &&
                dropMove(items, dragging, item.id, over.zone, expanded);
              setDragging(undefined);
              setOver(undefined);
              if (to) move(to);
            }}
          >
            {children.length && item.href !== undefined ? (
              <button
                type="button"
                className="m-page-tree-toggle"
                aria-label={`${item.label} pages`}
                {...disclosure}
              >
                <ChevronDown />
              </button>
            ) : (
              <span
                className="m-page-tree-toggle"
                data-open={children.length ? expanded : undefined}
                aria-hidden="true"
              >
                {children.length > 0 && <ChevronDown />}
              </span>
            )}
            {renaming === item.id ? (
              <RenameField
                label={item.label}
                onDone={(value, focus) => rename(item, value, focus)}
              />
            ) : item.href !== undefined ? (
              <KitLink
                className="m-page-tree-title"
                href={item.href}
                draggable={false}
                aria-current={item.current ? "page" : undefined}
                aria-keyshortcuts={shortcuts}
              >
                {title}
              </KitLink>
            ) : children.length ? (
              <button
                type="button"
                className="m-page-tree-title"
                aria-keyshortcuts={shortcuts}
                {...disclosure}
              >
                {title}
              </button>
            ) : (
              <span className="m-page-tree-title">{title}</span>
            )}
            {item.trailing && (
              <span className="m-page-tree-trailing">{item.trailing}</span>
            )}
            {menu.length > 0 && (
              <Dropdown
                className="m-page-tree-menu"
                label={`Actions for ${item.label}`}
                iconOnly
                variant="ghost"
                items={menu}
              />
            )}
          </div>
          {children.length > 0 && (
            <ul id={listId} hidden={!expanded} aria-label={item.label}>
              {list(children, [...parents, item], listId)}
            </ul>
          )}
        </li>
      );
    });

  return (
    <nav
      {...componentRoot("PageTree")}
      ref={root}
      id={id}
      className={cx("m-page-tree", className)}
      aria-label={label}
    >
      <ul>{list(items, [], base)}</ul>
      <p className="m-sr-only" role="status">
        {status}
      </p>
    </nav>
  );
}

/** The title as a text field: Enter or leaving it saves, Escape does not. */
function RenameField({
  label,
  onDone,
}: {
  label: string;
  /** The new label, or null to keep the old one, and whether focus goes back to the row. */
  onDone: (value: string | null, focus: boolean) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    // After the row's menu has handed focus back to its button.
    const frame = requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const finish = (value: string | null, focus: boolean) => {
    if (done.current) return;
    done.current = true;
    onDone(value, focus);
  };
  return (
    <input
      ref={field}
      className="m-page-tree-field"
      aria-label={`Rename ${label}`}
      defaultValue={label}
      onBlur={(event) => finish(event.currentTarget.value, false)}
      onKeyDown={(event) => {
        // Enter that picks a word in an input method is not a save.
        if (event.nativeEvent.isComposing) return;
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        finish(event.key === "Enter" ? event.currentTarget.value : null, true);
      }}
    />
  );
}
