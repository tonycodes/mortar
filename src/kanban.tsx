import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Avatar } from "./display.js";
import { headingTag, type HeadingLevel } from "./heading.js";
import { componentRoot, cx } from "./internal.js";
import {
  createKanbanFxController,
  type KanbanFxBackend,
  type KanbanFxLoader,
  type KanbanFxPoint,
  type KanbanFxPreset,
} from "./kanban-fx.js";
import { KitLink } from "./navigation.js";
import { Badge, Button, type Tone } from "./primitives.js";

/** Person or AI agent assigned to a Kanban card. */
export interface KanbanAssignee {
  /** Display name of the person or agent. */
  name: string;
  /** Optional avatar image URL; falls back to initials. */
  src?: string;
  /** Optional AI provider label, e.g. "Anthropic", "Google", "OpenAI". */
  provider?: string;
  /** Optional model name, e.g. "Claude Sonnet 4.6", "Gemini 2.5 Pro". */
  model?: string;
  /** Marks the assignee as actively running (shows a live status dot and screen-reader status). */
  active?: boolean;
}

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
  /** Optional person or agent assigned to the card, with avatar, provider and model. */
  assignee?: KanbanAssignee;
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
  /** Optional semantic tone for the column indicator and transition accents. */
  tone?: Tone;
  /** Marks cards in this column as actively running for ambient FX. */
  active?: boolean;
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
  /**
   * Opt-in progressive-enhancement WebGL transition FX (`"none"` by default).
   * Pass `fxLoader={loadThreeKanbanFx}` from `@tonycodes-ui/mortar/kanban-fx`
   * alongside `"subtle"`, `"expressive"`, or `"minimal"`.
   */
  fx?: KanbanFxPreset;
  /**
   * Loader for the optional WebGL FX backend (e.g. `loadThreeKanbanFx` from
   * `@tonycodes-ui/mortar/kanban-fx`). Keeps Three.js statically bundlable in
   * Vite/Rollup only for apps that opt in.
   */
  fxLoader?: KanbanFxLoader;
  /** auto: animate moves when motion is allowed; static: disable motion. */
  motion?: "auto" | "static";
  /** Opt-in FLIP glide on moved/shifted visible cards when motion is allowed. Default false. */
  flip?: boolean;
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

function Assignee({ assignee }: { assignee: KanbanAssignee }) {
  const details = [assignee.provider, assignee.model].filter(Boolean);
  const detailsText = details.join(" · ");
  return (
    <div className="m-kanban-assignee">
      <Avatar
        name={assignee.name}
        src={assignee.src}
        size="sm"
        status={assignee.active ? "online" : undefined}
        decorative
      />
      <div className="m-kanban-assignee-info">
        <span className="m-kanban-assignee-name" title={assignee.name}>
          {assignee.name}
          {assignee.active && <span className="m-sr-only"> (active)</span>}
        </span>
        {details.length > 0 && (
          <span className="m-kanban-assignee-model" title={detailsText}>
            {assignee.provider && (
              <span className="m-kanban-assignee-provider">
                {assignee.provider}
              </span>
            )}
            {assignee.provider && assignee.model ? " · " : null}
            {assignee.model}
          </span>
        )}
      </div>
    </div>
  );
}

function Card({
  item,
  activeColumn,
}: {
  item: KanbanItem;
  activeColumn?: boolean;
}) {
  const isActive = item.assignee?.active || activeColumn;
  return (
    <li
      data-kanban-item={item.id}
      data-active-agent={isActive ? "true" : undefined}
    >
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
      {item.assignee && <Assignee assignee={item.assignee} />}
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
    <section
      className="m-kanban-column"
      data-kanban-column={column.id}
      data-tone={column.tone}
      aria-labelledby={headingId}
    >
      <div className="m-kanban-header">
        <Heading id={headingId} className="m-kanban-heading">
          {column.tone && (
            <span
              className="m-kanban-column-dot"
              data-tone={column.tone}
              aria-hidden="true"
            />
          )}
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
          <Card key={item.id} item={item} activeColumn={column.active} />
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

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Measure visible cards and column headers in board-scrolled content
 * coordinates (`left - boardRect.left + board.scrollLeft`, etc.) so both FLIP
 * deltas and WebGL coordinates stay invariant across page and board scrolling.
 * Hidden items inside collapsed columns are skipped.
 */
function captureRects(board: HTMLElement) {
  const sr = board.getBoundingClientRect();
  const sLeft = board.scrollLeft || 0;
  const sTop = board.scrollTop || 0;
  const points = new Map<string, KanbanFxPoint>();
  const boxes = new Map<string, { left: number; top: number }>();

  board.querySelectorAll<HTMLElement>("li[data-kanban-item]").forEach((el) => {
    if (el.closest(".m-kanban-list[hidden]")) return;
    const id = el.getAttribute("data-kanban-item");
    if (!id) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    const left = r.left - sr.left + sLeft;
    const top = r.top - sr.top + sTop;
    boxes.set(id, { left, top });
    points.set(`item:${id}`, {
      x: left + r.width / 2,
      y: top + r.height / 2,
    });
  });

  board
    .querySelectorAll<HTMLElement>("section[data-kanban-column]")
    .forEach((el) => {
      const id = el.getAttribute("data-kanban-column");
      if (!id) return;
      const header = el.querySelector<HTMLElement>(".m-kanban-header") ?? el;
      const r = header.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      points.set(`col:${id}`, {
        x: r.left - sr.left + sLeft + r.width / 2,
        y: r.top - sr.top + sTop + r.height / 2,
      });
    });

  return { points, boxes };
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
  fx = "none",
  fxLoader,
  motion = "auto",
  flip = false,
  className,
}: KanbanProps) {
  // useId's punctuation is not valid in a CSS id selector; keep it plain.
  const id = `m-kanban-${useId().replace(/[^\w-]/g, "")}`;
  const boardRef = useRef<HTMLElement | null>(null);
  const underCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ReturnType<
    typeof createKanbanFxController
  > | null>(null);
  const backendRef = useRef<KanbanFxBackend | null>(null);
  const rafIdRef = useRef(0);
  const lastFrameRef = useRef(0);
  const startLoopRef = useRef<() => void>(() => {});
  const prevRectsRef = useRef<{
    points: Map<string, KanbanFxPoint>;
    boxes: Map<string, { left: number; top: number }>;
  } | null>(null);

  const fxEnabled = fx !== "none";

  // Mount/unmount optional WebGL FX backend and on-demand rAF loop.
  useEffect(() => {
    const board = boardRef.current;
    const under = underCanvasRef.current;
    const over = overCanvasRef.current;
    if (!board || !fxEnabled) return;

    let controller = controllerRef.current;
    if (!controller) {
      controller = createKanbanFxController({
        preset: fx,
        motion,
        reducedMotion: prefersReducedMotion(),
      });
      controller.seed(columns);
      controllerRef.current = controller;
    }

    let cancelled = false;

    const stopLoop = () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };

    const startLoop = () => {
      if (cancelled || rafIdRef.current) return;
      if (!controllerRef.current?.needsLoop()) return;
      lastFrameRef.current = performance.now();
      const loop = (now: number) => {
        rafIdRef.current = 0;
        if (cancelled) return;
        const ctrl = controllerRef.current;
        if (!ctrl) return;
        const dt = Math.min((now - lastFrameRef.current) / 1000, 0.05);
        lastFrameRef.current = now;
        ctrl.tick(dt);
        if (ctrl.needsLoop()) {
          rafIdRef.current = requestAnimationFrame(loop);
        }
      };
      rafIdRef.current = requestAnimationFrame(loop);
    };
    startLoopRef.current = startLoop;

    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onMedia = () => {
      const reduced = Boolean(media?.matches);
      controllerRef.current?.updateOptions({ reducedMotion: reduced });
      if (reduced) {
        stopLoop();
      } else {
        controllerRef.current?.syncActiveAuras();
        startLoop();
      }
    };
    media?.addEventListener?.("change", onMedia);

    const onScroll = () => {
      backendRef.current?.setScroll?.(
        board.scrollLeft || 0,
        board.scrollTop || 0,
      );
    };
    board.addEventListener("scroll", onScroll, { passive: true });

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            backendRef.current?.resize?.();
            controllerRef.current?.syncActiveAuras();
            startLoop();
          })
        : null;
    ro?.observe(board);

    if (under && over && fxLoader) {
      Promise.resolve(fxLoader(under, over, board))
        .then((backend) => {
          if (cancelled) {
            backend?.dispose();
            return;
          }
          backendRef.current = backend;
          controllerRef.current?.setBackend(backend);
          if (backend) {
            backend.setScroll?.(board.scrollLeft || 0, board.scrollTop || 0);
            controllerRef.current?.syncActiveAuras();
            startLoop();
          }
        })
        .catch(() => {
          if (!cancelled) {
            backendRef.current = null;
            controllerRef.current?.setBackend(null);
          }
        });
    }

    return () => {
      cancelled = true;
      stopLoop();
      startLoopRef.current = () => {};
      media?.removeEventListener?.("change", onMedia);
      board.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      controllerRef.current?.dispose();
      controllerRef.current = null;
      backendRef.current = null;
    };
  }, [fxEnabled, fxLoader]);

  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.updateOptions({ preset: fx, motion });
    // Turning motion off cleared the auras; bring them back when it is on.
    ctrl.syncActiveAuras();
    if (ctrl.needsLoop()) {
      startLoopRef.current();
    } else if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
  }, [fx, motion]);

  // Clear in-flight FLIP marker once a card's transform transition completes.
  useEffect(() => {
    const board = boardRef.current;
    if (!board || !flip) return;
    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.propertyName && event.propertyName !== "transform") return;
      const target = event.target as HTMLElement | null;
      if (!target?.matches?.("li[data-kanban-item]")) return;
      delete target.dataset.kanbanFlipping;
      target.style.transition = "";
      // Effects that loaded, or a board that resized, mid-glide measured the
      // card on its way. Put its aura where it landed, unless motion is off.
      controllerRef.current?.syncActiveAuras();
    };
    board.addEventListener("transitionend", onTransitionEnd);
    return () => board.removeEventListener("transitionend", onTransitionEnd);
  }, [flip]);

  // Synchronized scroll-invariant FLIP glide + WebGL ribbon/ripple commit.
  useIsomorphicLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;

    // Default boards with both FLIP and FX disabled do zero DOM measurement.
    if (!flip && !fxEnabled) {
      prevRectsRef.current = null;
      return;
    }

    const sr = board.getBoundingClientRect();
    const sLeft = board.scrollLeft || 0;
    const sTop = board.scrollTop || 0;

    // Capture current visual positions for any cards mid-glide, then clear
    // their transforms so `captureRects` always records true untransformed
    // final layout coordinates (for FLIP, ribbons, and active-card auras).
    const inFlightVisual = new Map<string, { left: number; top: number }>();
    const flippingEls = [
      ...board.querySelectorAll<HTMLElement>(
        'li[data-kanban-item][data-kanban-flipping="true"]',
      ),
    ];
    for (const el of flippingEls) {
      const itemId = el.getAttribute("data-kanban-item");
      if (itemId && !el.closest(".m-kanban-list[hidden]")) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 || r.height > 0) {
          inFlightVisual.set(itemId, {
            left: r.left - sr.left + sLeft,
            top: r.top - sr.top + sTop,
          });
        }
      }
      el.style.transition = "none";
      el.style.transform = "";
      delete el.dataset.kanbanFlipping;
    }

    const before = prevRectsRef.current;
    const after = captureRects(board);
    prevRectsRef.current = after;

    const reduced = prefersReducedMotion();

    // Commit WebGL ribbons and sync active-card auras BEFORE applying FLIP
    // transforms so auras always lock onto each card's true final layout box.
    if (fxEnabled) {
      let controller = controllerRef.current;
      if (!controller) {
        // Seed on initial layout commit so the very first move emits WebGL FX.
        controller = createKanbanFxController({
          preset: fx,
          motion,
          reducedMotion: reduced,
        });
        controller.seed(columns);
        controllerRef.current = controller;
      } else {
        const res = controller.commit(columns, (phase, key) =>
          phase === "before"
            ? (before?.points.get(key) ?? null)
            : (after.points.get(key) ?? null),
        );
        controllerRef.current?.syncActiveAuras();
        if (res.emitted > 0 || controller.needsLoop()) {
          startLoopRef.current();
        }
      }
    }

    if (flip && motion !== "static" && !reduced && before) {
      board
        .querySelectorAll<HTMLElement>("li[data-kanban-item]")
        .forEach((el) => {
          if (el.closest(".m-kanban-list[hidden]")) return;
          const itemId = el.getAttribute("data-kanban-item");
          if (!itemId) return;
          const startBox =
            inFlightVisual.get(itemId) ?? before.boxes.get(itemId);
          const nextBox = after.boxes.get(itemId);
          if (!startBox || !nextBox) return;
          const dx = startBox.left - nextBox.left;
          const dy = startBox.top - nextBox.top;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
            el.style.transition = "";
            return;
          }
          el.dataset.kanbanFlipping = "true";
          el.style.transition = "none";
          el.style.transform = `translate(${dx}px, ${dy}px)`;
          void el.getBoundingClientRect();
          el.style.transition =
            "transform var(--m-duration-panel) var(--m-ease)";
          el.style.transform = "";
        });
    }
  }, [columns, flip, motion, fx, fxEnabled]);

  return (
    <section
      ref={boardRef}
      {...componentRoot("Kanban")}
      className={cx("m-kanban", className)}
      aria-label={label}
      data-layout={layout === "stack" ? "stack" : "scroll"}
      data-fx={fx === "none" ? undefined : fx}
      data-motion={motion === "auto" ? undefined : motion}
      onKeyDown={moveFocus}
    >
      {fxEnabled && (
        <canvas
          ref={underCanvasRef}
          className="m-kanban-fx-under"
          aria-hidden="true"
        />
      )}
      {columns.map((column, index) => (
        <Column
          key={column.id}
          column={column}
          id={`${id}-${index}`}
          headingLevel={headingLevel}
        />
      ))}
      {fxEnabled && (
        <canvas
          ref={overCanvasRef}
          className="m-kanban-fx-over"
          aria-hidden="true"
        />
      )}
    </section>
  );
}
