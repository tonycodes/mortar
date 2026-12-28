/**
 * Agnostic multi-product suite and showcase primitives:
 * - AppSwitcher: body-portaled product switcher (tooltip-only trigger, no chevron)
 * - EcosystemSection: multi-product architecture flow bar + responsive bento grid
 * - LiveStage: fixed-height auto-cycling interactive demo card (zero layout shift)
 * - Timeline: horizontal Gantt-style milestone timeline
 * - StatusStepper: inline status transition stepper with confirmation
 * - CatalogGallery: 3-column interactive component preview gallery
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { Portal } from "@headlessui/react";
import { Badge, Button } from "./primitives.js";
import { headingTag, type HeadingLevel } from "./heading.js";
import {
  componentRoot,
  cx,
  logicalKey,
  rovingIndex,
  usePlayback,
} from "./internal.js";
import { KitLink } from "./navigation.js";

export interface AppSwitcherItem {
  id: string;
  name: string;
  /** Short domain or subtitle shown on the right, e.g. "app.example.com". */
  domain?: string;
  /** One-line description under the name. */
  description?: string;
  href: string;
  /** Decorative mark or monogram node. */
  icon?: ReactNode;
  /** Short fallback monogram when `icon` is omitted. */
  monogram?: string;
  /** Optional accent colour for the monogram tile. */
  accent?: string;
}

export interface AppSwitcherProps {
  apps: readonly AppSwitcherItem[];
  activeId: string;
  /** Small uppercase heading at the top of the popover. */
  heading?: string;
  /** Tooltip on the trigger button (no chevron arrow is shown). */
  tooltip?: string;
  /** Optional short badge beside the active app name (hidden when `compact`). */
  badge?: string;
  /** Compact mode renders only the icon trigger (for narrow sidebars). */
  compact?: boolean;
  /** Called when the active app item is clicked instead of navigating. */
  onSelectCurrent?: () => void;
  id?: string;
  className?: string;
}

/**
 * Product switcher menu portaled out of the page (`position: fixed`) so
 * `backdrop-filter` blurs page content cleanly and `overflow: hidden` parents
 * never clip it. It keeps the theme of a container-scoped ThemeProvider. Focus
 * moves into the menu when it opens; arrow keys, Home and End move between
 * apps. Trigger uses a tooltip only (no chevron arrow).
 */
export function AppSwitcher({
  apps,
  activeId,
  heading = "Applications",
  tooltip = "Switch application",
  badge,
  compact = false,
  onSelectCurrent,
  id,
  className,
}: AppSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 64, left: 16 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState<HTMLDivElement | null>(null);
  const menuId = useId();

  const activeApp = apps.find((a) => a.id === activeId) ?? apps[0];

  const updatePos = useCallback(() => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      top: Math.round(rect.bottom + 10),
      left: Math.max(12, Math.round(rect.left)),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePos();
    const onDocClick = (e: MouseEvent) => {
      if (
        btnRef.current?.contains(e.target as Node) ||
        menu?.contains(e.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, { passive: true });
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos);
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, menu, updatePos]);

  // Focus the current app, or the first, once the menu is in the document. A
  // container-scoped portal mounts after `open` and attaches its host in an
  // effect, so this waits for the mounted menu rather than for `open`.
  useEffect(() => {
    (
      menu?.querySelector<HTMLElement>('[aria-current="page"]') ??
      menu?.querySelector<HTMLElement>('[role="menuitem"]')
    )?.focus({ preventScroll: true });
  }, [menu]);

  const onMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Tab") {
      // Leave from the trigger, so Tab continues from its place in the page.
      btnRef.current?.focus();
      setOpen(false);
      return;
    }
    const entries = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    );
    const at = entries.indexOf(
      (e.target as Element).closest<HTMLElement>('[role="menuitem"]')!,
    );
    const next =
      e.key === "ArrowDown"
        ? (at + 1) % entries.length
        : e.key === "ArrowUp"
          ? (Math.max(at, 0) - 1 + entries.length) % entries.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? entries.length - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    entries[next]?.focus();
  };

  if (!activeApp) return null;

  return (
    <span
      id={id}
      {...componentRoot("AppSwitcher")}
      className={cx("m-app-switcher", className)}
    >
      <button
        ref={btnRef}
        type="button"
        className="m-app-switcher-trigger"
        data-compact={compact || undefined}
        title={tooltip}
        aria-label={`${activeApp.name} — ${tooltip}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        <span
          className="m-app-switcher-mark"
          style={
            activeApp.accent ? { background: activeApp.accent } : undefined
          }
          aria-hidden="true"
        >
          {activeApp.icon ?? activeApp.monogram ?? activeApp.name.slice(0, 2)}
        </span>
        {!compact && (
          <>
            <span className="m-app-switcher-name">{activeApp.name}</span>
            {badge && <span className="m-app-switcher-badge">{badge}</span>}
          </>
        )}
      </button>

      {open && (
        <Portal>
          <div
            ref={setMenu}
            id={menuId}
            className="m-app-switcher-menu"
            role="menu"
            aria-label={heading || tooltip}
            onKeyDown={onMenuKeyDown}
            style={{ top: pos.top, left: pos.left }}
          >
            {heading && <div className="m-app-switcher-head">{heading}</div>}
            {apps.map((app) => {
              const current = app.id === activeId;
              return (
                <KitLink
                  key={app.id}
                  className="m-app-switcher-item"
                  role="menuitem"
                  tabIndex={-1}
                  href={app.href}
                  aria-current={current ? "page" : undefined}
                  onClick={(e) => {
                    setOpen(false);
                    if (current && onSelectCurrent) {
                      e.preventDefault();
                      btnRef.current?.focus();
                      onSelectCurrent();
                    }
                  }}
                >
                  <span
                    className="m-app-switcher-dot"
                    style={app.accent ? { background: app.accent } : undefined}
                    aria-hidden="true"
                  >
                    {app.icon ?? app.monogram ?? app.name.slice(0, 2)}
                  </span>
                  <span className="m-app-switcher-meta">
                    <span className="m-app-switcher-title">
                      <span>{app.name}</span>
                      {app.domain && (
                        <span className="m-app-switcher-domain">
                          {app.domain}
                        </span>
                      )}
                    </span>
                    {app.description && (
                      <span className="m-app-switcher-desc">
                        {app.description}
                      </span>
                    )}
                  </span>
                </KitLink>
              );
            })}
          </div>
        </Portal>
      )}
    </span>
  );
}

export interface EcosystemFlowStep {
  id: string;
  label: string;
  caption?: string;
}

export interface EcosystemItem {
  id: string;
  name: string;
  badge?: string;
  domain?: string;
  role?: string;
  summary: string;
  href?: string;
  icon?: ReactNode;
  monogram?: string;
  accent?: string;
}

export interface EcosystemSectionProps {
  eyebrow?: string;
  title: string;
  description?: string;
  flow?: readonly EcosystemFlowStep[];
  items: readonly EcosystemItem[];
  activeId?: string;
  activeBadge?: string;
  activeActionLabel?: string;
  onActiveAction?: () => void;
  headingLevel?: HeadingLevel;
  id?: string;
  className?: string;
}

/**
 * Multi-product ecosystem showcase: optional architecture flow ribbon plus a
 * responsive bento grid of suite cards with an highlighted active product.
 */
export function EcosystemSection({
  eyebrow,
  title,
  description,
  flow,
  items,
  activeId,
  activeBadge = "ACTIVE",
  activeActionLabel,
  onActiveAction,
  headingLevel = 2,
  id,
  className,
}: EcosystemSectionProps) {
  const Heading = headingTag(headingLevel);
  const ItemHeading = headingTag(Math.min(6, headingLevel + 1) as HeadingLevel);
  const headingId = useId();

  return (
    <section
      id={id}
      {...componentRoot("EcosystemSection")}
      className={cx("m-ecosystem", className)}
      aria-labelledby={headingId}
    >
      <div className="m-ecosystem-head">
        {eyebrow && <p className="m-ecosystem-eyebrow">{eyebrow}</p>}
        <Heading id={headingId} className="m-ecosystem-title">
          {title}
        </Heading>
        {description && <p className="m-ecosystem-desc">{description}</p>}
      </div>

      {flow && flow.length > 0 && (
        <div className="m-ecosystem-flow" aria-label="Architecture flow">
          {flow.map((step, i) => (
            <span key={step.id} className="m-ecosystem-flow-group">
              {i > 0 && (
                <span className="m-ecosystem-arrow" aria-hidden="true">
                  →
                </span>
              )}
              <span
                className="m-ecosystem-flow-step"
                data-active={step.id === activeId || undefined}
              >
                {step.label}
                {step.caption && <em>{step.caption}</em>}
              </span>
            </span>
          ))}
        </div>
      )}

      <div className="m-ecosystem-grid">
        {items.map((item) => {
          const current = item.id === activeId;
          return (
            <article
              key={item.id}
              className="m-ecosystem-card"
              data-current={current || undefined}
            >
              <div className="m-ecosystem-card-top">
                <div className="m-ecosystem-card-id">
                  <span
                    className="m-app-switcher-dot"
                    style={
                      item.accent ? { background: item.accent } : undefined
                    }
                    aria-hidden="true"
                  >
                    {item.icon ?? item.monogram ?? item.name.slice(0, 2)}
                  </span>
                  <div>
                    {item.badge && (
                      <span className="m-ecosystem-badge">{item.badge}</span>
                    )}
                    <ItemHeading className="m-ecosystem-card-name">
                      <span>{item.name}</span>
                      {current && (
                        <span className="m-app-switcher-badge">
                          {activeBadge}
                        </span>
                      )}
                    </ItemHeading>
                  </div>
                </div>
                {item.domain && (
                  <span className="m-ecosystem-domain">{item.domain}</span>
                )}
              </div>

              {item.role && <p className="m-ecosystem-role">{item.role}</p>}
              <p className="m-ecosystem-summary">{item.summary}</p>

              <div className="m-ecosystem-foot">
                {current && onActiveAction ? (
                  <button
                    type="button"
                    className="m-ecosystem-link"
                    onClick={onActiveAction}
                  >
                    {activeActionLabel ?? (
                      <>
                        Open {item.name}
                        <span aria-hidden="true"> →</span>
                      </>
                    )}
                  </button>
                ) : item.href ? (
                  <KitLink href={item.href} className="m-ecosystem-link">
                    Visit {item.domain ?? item.name}
                    <span aria-hidden="true"> ↗</span>
                  </KitLink>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export interface LiveStageItem {
  id: string;
  label: string;
  badge?: string;
  title?: string;
  code: string;
  caption?: string;
}

export interface LiveStageProps {
  title: string;
  subtitle?: string;
  stages: readonly LiveStageItem[];
  /** Auto-advance interval in ms. Set `0` to disable auto-cycling. */
  intervalMs?: number;
  /** Fixed height in pixels to guarantee zero layout shift across stages. */
  height?: number;
  id?: string;
  className?: string;
}

/**
 * Fixed-height animated workflow/demo card that cycles through stages with
 * zero layout shift and interactive tab selection. Cycling has a pause button,
 * waits while the pointer or focus is inside or the card is out of view, and
 * stays off when the user prefers reduced motion.
 */
export function LiveStage({
  title,
  subtitle,
  stages,
  intervalMs = 3800,
  height = 360,
  id,
  className,
}: LiveStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const base = useId();
  const [selected, setSelected] = useState(0);
  const [held, setHeld] = useState(false);
  const index = selected < stages.length ? selected : 0;
  const active = stages[index];
  const cycles = intervalMs > 0 && stages.length > 1;
  const { reason, reduced, userPaused, toggle } = usePlayback(ref, {
    enabled: cycles,
  });
  const playing = cycles && !reason && !held;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setSelected((i) => (i + 1) % stages.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [playing, intervalMs, stages.length]);

  if (!active) return null;

  return (
    <div
      ref={ref}
      id={id}
      {...componentRoot("LiveStage")}
      className={cx("m-live-stage", className)}
      style={{ height: `${height}px` }}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setHeld(false);
      }}
    >
      <div className="m-live-stage-head">
        <span className="m-live-stage-title">
          <span className="m-live-stage-dot" aria-hidden="true" />
          {title}
        </span>
        {subtitle && <code className="m-live-stage-sub">{subtitle}</code>}
        {cycles && !reduced && (
          <button
            type="button"
            className="m-live-stage-toggle"
            onClick={toggle}
          >
            {userPaused ? "Play stages" : "Pause stages"}
          </button>
        )}
      </div>

      <div
        className="m-live-stage-tabs"
        role="tablist"
        aria-label={title}
        onKeyDown={(e) => {
          const next = rovingIndex(
            logicalKey(e.key, e.currentTarget),
            index,
            stages.length,
          );
          if (next === null) return;
          e.preventDefault();
          setSelected(next);
          (e.currentTarget.children[next] as HTMLElement | undefined)?.focus();
        }}
      >
        {stages.map((s, i) => (
          <button
            key={s.id}
            id={`${base}-${s.id}-tab`}
            type="button"
            role="tab"
            className="m-live-stage-tab"
            aria-selected={i === index}
            aria-controls={`${base}-panel`}
            tabIndex={i === index ? 0 : -1}
            onClick={() => setSelected(i)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div
        className="m-live-stage-body"
        role="tabpanel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-${active.id}-tab`}
        tabIndex={0}
      >
        {(active.title || active.badge) && (
          <div className="m-live-stage-meta">
            {active.title && (
              <span className="m-live-stage-item-title">{active.title}</span>
            )}
            {active.badge && <Badge>{active.badge}</Badge>}
          </div>
        )}
        <pre className="m-live-stage-code">{active.code}</pre>
        {active.caption && (
          <p className="m-live-stage-caption">{active.caption}</p>
        )}
      </div>
    </div>
  );
}

export interface TimelineItem {
  id: string;
  label: string;
  /** Optional lane/goal grouping label, e.g. "Business Goals". */
  group?: string;
  /** Start offset percentage (0–100). */
  start: number;
  /** Width percentage (1–100). */
  span: number;
  /** Completion percentage (0–100). */
  progress?: number;
  /** Target date or milestone label, e.g. "Q2 · May 15". */
  target?: string;
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
  onSelect?: () => void;
}

export interface TimelineProps {
  title?: string;
  /** Column/axis ticks shown across the top, e.g. ["Apr", "May", "Jun"]. */
  columns: readonly string[];
  items: readonly TimelineItem[];
  headingLevel?: HeadingLevel;
  id?: string;
  className?: string;
}

/**
 * Horizontal Gantt-style milestone timeline grouped by optional lanes/goals.
 */
export function Timeline({
  title,
  columns,
  items,
  headingLevel = 2,
  id,
  className,
}: TimelineProps) {
  const Heading = headingTag(headingLevel);
  const headingId = useId();
  const groups = Array.from(new Set(items.map((i) => i.group ?? "")));

  return (
    <section
      id={id}
      {...componentRoot("Timeline")}
      className={cx("m-timeline", className)}
      aria-labelledby={title ? headingId : undefined}
    >
      {title && (
        <Heading id={headingId} className="m-timeline-title">
          {title}
        </Heading>
      )}
      <div className="m-timeline-head">
        <span className="m-timeline-label-col">Milestone</span>
        <div
          className="m-timeline-axis"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(0, 1fr))`,
          }}
        >
          {columns.map((col) => (
            <span key={col} className="m-timeline-tick">
              {col}
            </span>
          ))}
        </div>
      </div>

      {groups.map((group) => (
        <div key={group || "__default"} className="m-timeline-group">
          {group && <div className="m-timeline-group-label">{group}</div>}
          {items
            .filter((i) => (i.group ?? "") === group)
            .map((item) => {
              const left = Math.max(0, Math.min(99, item.start));
              const width = Math.max(2, Math.min(100 - left, item.span));
              const pct =
                item.progress !== undefined
                  ? Math.max(0, Math.min(100, item.progress))
                  : undefined;
              return (
                <div key={item.id} className="m-timeline-row">
                  <div className="m-timeline-meta">
                    {item.onSelect ? (
                      <button
                        type="button"
                        className="m-timeline-item-btn"
                        onClick={item.onSelect}
                      >
                        {item.label}
                      </button>
                    ) : (
                      <span className="m-timeline-item-label">
                        {item.label}
                      </span>
                    )}
                    {item.target && (
                      <span className="m-timeline-target">{item.target}</span>
                    )}
                  </div>
                  <div className="m-timeline-track">
                    <div
                      className="m-timeline-bar"
                      data-tone={item.tone}
                      style={{ left: `${left}%`, width: `${width}%` }}
                      title={
                        pct !== undefined
                          ? `${item.label} (${pct}%)`
                          : item.label
                      }
                    >
                      {pct !== undefined && (
                        <span
                          className="m-timeline-fill"
                          style={{ width: `${pct}%` }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      ))}
    </section>
  );
}

export interface StatusStepItem {
  id: string;
  label: string;
}

export interface StatusStepperProps {
  steps: readonly StatusStepItem[];
  currentId: string;
  /** Accessible label for the workflow stepper group. */
  label?: string;
  /** Require an inline confirmation click before transitioning to a new step. */
  confirmBeforeChange?: boolean;
  onChange: (stepId: string) => void;
  id?: string;
  className?: string;
}

/**
 * Interactive workflow status stepper with optional inline confirmation so
 * clicking a stage never silently mutates status without intent. Answering the
 * confirmation returns focus to the step it was about.
 */
export function StatusStepper({
  steps,
  currentId,
  label = "Status workflow",
  confirmBeforeChange = true,
  onChange,
  id,
  className,
}: StatusStepperProps) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const currentIdx = steps.findIndex((s) => s.id === currentId);
  const pendingStep = steps.find((s) => s.id === pendingId);
  const listRef = useRef<HTMLDivElement>(null);

  // The confirmation's buttons are about to go, so focus moves off them first.
  const closeConfirm = (stepId: string) => {
    const at = steps.findIndex((s) => s.id === stepId);
    (listRef.current?.children[at] as HTMLElement | undefined)?.focus();
    setPendingId(null);
  };

  const handleSelect = (stepId: string) => {
    if (stepId === currentId) {
      setPendingId(null);
      return;
    }
    if (confirmBeforeChange) {
      setPendingId(stepId);
    } else {
      onChange(stepId);
    }
  };

  return (
    <div
      id={id}
      {...componentRoot("StatusStepper")}
      className={cx("m-status-stepper", className)}
    >
      <div
        ref={listRef}
        className="m-status-stepper-list"
        role="group"
        aria-label={label}
      >
        {steps.map((step, idx) => {
          const state =
            idx < currentIdx
              ? "complete"
              : idx === currentIdx
                ? "current"
                : "upcoming";
          return (
            <button
              key={step.id}
              type="button"
              className="m-status-step"
              data-state={state}
              data-pending={pendingId === step.id || undefined}
              aria-current={state === "current" ? "step" : undefined}
              onClick={() => handleSelect(step.id)}
            >
              <span className="m-status-step-num" aria-hidden="true">
                {state === "complete" ? "✓" : idx + 1}
              </span>
              <span>{step.label}</span>
            </button>
          );
        })}
      </div>

      {/* Always mounted, so each confirmation is announced when it appears. */}
      <div className="m-status-confirm" role="alert">
        {pendingStep && (
          <>
            <span>
              Move status to <strong>{pendingStep.label}</strong>?
            </span>
            <div className="m-status-confirm-actions">
              <Button
                variant="primary"
                onClick={() => {
                  closeConfirm(pendingStep.id);
                  onChange(pendingStep.id);
                }}
              >
                Confirm
              </Button>
              <Button
                variant="secondary"
                onClick={() => closeConfirm(pendingStep.id)}
              >
                Cancel
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export interface CatalogGalleryItem {
  id: string;
  title: string;
  description?: string;
  href?: string;
  /** Optional pill badges rendered at top-right of the preview stage. */
  badges?: readonly string[];
  /** Optional accent-tinted pill badge rendered at the end of the top-right badge row. */
  accentBadge?: string;
  /** Live miniature preview or visual node rendered inside the stage. */
  preview?: ReactNode;
  /** "fit" centers a compact preview; "mini" scales down a full-width component preview. */
  previewScale?: "fit" | "mini";
  onSelect?: () => void;
}

export interface CatalogGalleryProps {
  items: readonly CatalogGalleryItem[];
  /** Accessible label for the gallery grid. */
  label?: string;
  /** Keep live previews interactive (default true); the card footer navigates to the item. */
  interactive?: boolean;
  id?: string;
  className?: string;
}

/**
 * Three-column component / template preview gallery with framed dark/light
 * preview stages, top-right metadata pills, and a crisp hairline footer.
 */
export function CatalogGallery({
  items,
  label = "Component gallery",
  interactive = true,
  id,
  className,
}: CatalogGalleryProps) {
  return (
    <div
      id={id}
      {...componentRoot("CatalogGallery")}
      className={cx("m-catalog-gallery", className)}
      role="region"
      aria-label={label}
    >
      {items.map((item) => {
        const footerContent = (
          <>
            <div className="m-catalog-card-copy">
              <span className="m-catalog-card-title">{item.title}</span>
              {item.description && (
                <span className="m-catalog-card-desc">{item.description}</span>
              )}
            </div>
            <span className="m-catalog-card-arrow" aria-hidden="true">
              <svg
                width="13"
                height="13"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="7"
                  cy="7"
                  r="5.25"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M7 1.75A5.25 5.25 0 0 1 7 12.25V1.75Z"
                  fill="currentColor"
                />
              </svg>
            </span>
          </>
        );

        return (
          <article key={item.id} className="m-catalog-card">
            <div
              className="m-catalog-card-stage"
              data-interactive={interactive ? "true" : undefined}
            >
              <span className="m-catalog-card-corner" aria-hidden="true">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                >
                  <rect x="2" y="2" width="8" height="8" rx="1.8" />
                </svg>
              </span>
              {((item.badges && item.badges.length > 0) ||
                item.accentBadge) && (
                <div className="m-catalog-card-badges">
                  {item.badges?.map((b) => (
                    <span key={b} className="m-catalog-card-pill">
                      {b}
                    </span>
                  ))}
                  {item.accentBadge && (
                    <span className="m-catalog-card-pill" data-accent="true">
                      {item.accentBadge}
                    </span>
                  )}
                </div>
              )}
              <div
                className={cx(
                  "m-catalog-card-preview",
                  item.previewScale === "mini" && "m-catalog-card-preview-mini",
                )}
                aria-hidden={!interactive || undefined}
              >
                {item.preview}
              </div>
            </div>
            {item.href ? (
              <KitLink
                href={item.href}
                className="m-catalog-card-foot"
                onClick={
                  item.onSelect
                    ? (e) => {
                        e.preventDefault();
                        item.onSelect?.();
                      }
                    : undefined
                }
              >
                {footerContent}
              </KitLink>
            ) : (
              <button
                type="button"
                className="m-catalog-card-foot"
                onClick={item.onSelect}
              >
                {footerContent}
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}
