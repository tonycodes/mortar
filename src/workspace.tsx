import { KitLink, type ItemGroup } from "./navigation.js";
import { Fragment, useEffect, useId, useRef, type ReactNode } from "react";
import {
  Combobox,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Description,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import { Button } from "./primitives.js";
import { Kbd } from "./display.js";
import { ChevronRight, Close } from "./icons.js";
import { childLevel, headingTag, type HeadingLevel } from "./heading.js";
import {
  DialogFrame,
  componentRoot,
  cx,
  useComponentName,
  type OverlayPortal,
} from "./internal.js";
export interface SlideOverProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  /**
   * Extra header content under the title row, such as Tabs, a search field or
   * a status line. It stays in place while the body scrolls.
   */
  header?: ReactNode;
  /**
   * Content on the title row, between the title and the close button, such
   * as a search field or icon buttons. In a header narrower than 480px it
   * takes its own row under the title.
   */
  headerActions?: ReactNode;
  /**
   * `none` removes the body's padding and its scrolling, so the content can
   * be its own layout, such as two columns that scroll separately. The
   * content then owns its padding, scrolling and bottom safe area.
   */
  padding?: "default" | "none";
  /**
   * Edge the panel is anchored to: `end` (default) is a side panel, `bottom`
   * is a sheet that rises from the bottom edge across the full width.
   */
  side?: "end" | "bottom";
  /**
   * Panel width for `side="end"`, or height for `side="bottom"`: md (default),
   * lg, xl or full. `full` covers the whole page or container.
   */
  size?: "md" | "lg" | "xl" | "full";
  /** Name of the close button, e.g. translated (default "Close panel"). */
  closeLabel?: string;
  /**
   * `icon` (default) is an icon-only button. `labelled` is an outlined button
   * 44px high that shows `closeLabel` as text before the icon.
   */
  closeVariant?: "icon" | "labelled";
  /**
   * `below` (default) puts the description under the title. `inline` puts it
   * on the title row after the title, before `headerActions`; in a header
   * narrower than 480px it is hidden there. Either way it stays the dialog's
   * description for assistive technology.
   */
  descriptionPlacement?: "below" | "inline";
  /**
   * Called once the panel has finished sliding out after `open` went false,
   * or straight away under reduced motion. An app whose close changes the
   * route can set `open` to false and navigate here.
   */
  onAfterClose?: () => void;
  /** Class on the sliding panel. */
  className?: string;
  /**
   * document (default) portals over the page. contained keeps the overlay
   * inside the nearest ThemeProvider scope="container" host.
   */
  portal?: OverlayPortal;
}
export function SlideOver({
  open,
  onClose,
  title,
  description,
  children,
  actions,
  header: headerContent,
  headerActions,
  padding = "default",
  side = "end",
  size = "md",
  closeLabel = "Close panel",
  closeVariant = "icon",
  descriptionPlacement = "below",
  onAfterClose,
  className,
  portal = "document",
}: SlideOverProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelClass = cx("m-slide-over", className);
  const panelSize = size === "md" ? undefined : size;
  const panelSide = side === "end" ? undefined : side;
  const header = (
    <header>
      <div
        className="m-slide-over-title"
        data-description={
          descriptionPlacement === "below" ? undefined : descriptionPlacement
        }
      >
        {portal === "contained" ? (
          <h2 id={titleId}>{title}</h2>
        ) : (
          <DialogTitle>{title}</DialogTitle>
        )}
        {description &&
          (portal === "contained" ? (
            <p id={descriptionId}>{description}</p>
          ) : (
            <Description>{description}</Description>
          ))}
      </div>
      {headerActions && (
        <div className="m-slide-over-header-actions">{headerActions}</div>
      )}
      {closeVariant === "labelled" ? (
        <button type="button" className="m-slide-over-close" onClick={onClose}>
          {closeLabel}
          <Close />
        </button>
      ) : (
        <Button variant="ghost" icon={<Close />} iconOnly onClick={onClose}>
          {closeLabel}
        </Button>
      )}
      {headerContent && (
        <div className="m-slide-over-header">{headerContent}</div>
      )}
    </header>
  );
  const body = (
    <>
      {header}
      <div className="m-slide-over-body">{children}</div>
      {actions && <footer className="m-actions">{actions}</footer>}
      <LeaveSignal open={open} onLeft={onAfterClose} />
    </>
  );
  return (
    <DialogFrame
      open={open}
      onClose={onClose}
      component="SlideOver"
      portal={portal}
      labelledBy={portal === "contained" ? titleId : undefined}
      describedBy={
        portal === "contained" && description ? descriptionId : undefined
      }
    >
      {portal === "contained" ? (
        <div
          className={panelClass}
          data-side={panelSide}
          data-size={panelSize}
          data-padding={padding === "default" ? undefined : padding}
          onClick={(event) => event.stopPropagation()}
        >
          {body}
        </div>
      ) : (
        <DialogPanel
          transition
          className={panelClass}
          data-side={panelSide}
          data-size={panelSize}
          data-padding={padding === "default" ? undefined : padding}
        >
          {body}
        </DialogPanel>
      )}
    </DialogFrame>
  );
}

/**
 * Rendered inside an overlay's panel, which is unmounted only once it has
 * eased out: unmounting after `open` went false means the leave has finished.
 */
function LeaveSignal({ open, onLeft }: { open: boolean; onLeft?: () => void }) {
  const state = useRef({ open, onLeft });
  state.current = { open, onLeft };
  useEffect(
    () => () => {
      if (!state.current.open) state.current.onLeft?.();
    },
    [],
  );
  return null;
}

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  meta?: string;
  shortcut?: string[];
  /** Icon or avatar before the label. */
  icon?: ReactNode;
  /** [start, end) character range of label to emphasise as the query match. */
  match?: [number, number];
  onSelect: () => void;
}

function Highlight({
  label,
  match,
}: {
  label: string;
  match?: [number, number];
}) {
  if (!match) return <>{label}</>;
  const [a, b] = match;
  return (
    <>
      {label.slice(0, a)}
      <mark>{label.slice(a, b)}</mark>
      {label.slice(b)}
    </>
  );
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (value: string) => void;
  groups: ItemGroup<CommandItem>[];
  label?: string;
  placeholder?: string;
  /** Announced when no group has items; defaults to "No results for “query”.". */
  empty?: { title: string; description?: string };
  footer?: ReactNode;
  /** Class on the palette panel. */
  className?: string;
  /**
   * document (default) portals over the page. contained keeps the palette
   * inside the nearest ThemeProvider scope="container" host, for an app whose
   * Mortar styles only apply inside its container.
   */
  portal?: OverlayPortal;
}
/** Controlled ⌘K palette. Filtering and ranking stay with the consumer. */
export function CommandPalette({
  open,
  onClose,
  query,
  onQueryChange,
  groups,
  label = "Command menu",
  placeholder = "Type a command or search",
  empty,
  footer,
  className,
  portal = "document",
}: CommandPaletteProps) {
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const component = useComponentName("CommandPalette");
  const titleId = useId();
  const contained = portal === "contained";
  const body = (
    <>
      {contained ? (
        <h2 id={titleId} className="m-sr-only">
          {label}
        </h2>
      ) : (
        <DialogTitle className="m-sr-only">{label}</DialogTitle>
      )}
      <Combobox<CommandItem | null>
        value={null}
        onChange={(item) => {
          if (!item) return;
          item.onSelect();
          onClose();
        }}
      >
        <div className="m-palette-input">
          <ComboboxInput
            // A contained frame focuses its first field itself, after noting
            // where focus was so it can return there; autoFocus would move
            // focus before that.
            autoFocus={!contained}
            aria-label={label}
            placeholder={placeholder}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDownCapture={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                onClose();
              }
            }}
          />
          <Kbd keys={["esc"]} />
        </div>
        <ComboboxOptions static modal={false} className="m-palette-results">
          {groups
            .filter((g) => g.items.length)
            .map((group) => (
              <div role="group" aria-label={group.label} key={group.label}>
                <div className="m-palette-group" aria-hidden="true">
                  {group.label}
                </div>
                {group.items.map((item) => (
                  <ComboboxOption key={item.id} value={item} as={Fragment}>
                    <div className="m-palette-item">
                      {item.icon && (
                        <span className="m-palette-icon" aria-hidden="true">
                          {item.icon}
                        </span>
                      )}
                      <span>
                        <span className="m-palette-label">
                          <Highlight label={item.label} match={item.match} />
                        </span>
                        {item.description && <small>{item.description}</small>}
                      </span>
                      {item.shortcut ? (
                        <Kbd keys={item.shortcut} />
                      ) : (
                        item.meta && (
                          <span className="m-palette-meta">{item.meta}</span>
                        )
                      )}
                    </div>
                  </ComboboxOption>
                ))}
              </div>
            ))}
        </ComboboxOptions>
      </Combobox>
      {/* Always mounted, so "no results" is announced when it appears.
              It sits outside the listbox, which only allows options; the
              options are not modal so this stays exposed (the dialog already
              is). */}
      <p className={total ? "m-sr-only" : "m-palette-empty"} role="status">
        {total ? (
          ""
        ) : empty ? (
          <>
            {empty.title}
            {empty.description && <span> {empty.description}</span>}
          </>
        ) : (
          `No results for “${query}”.`
        )}
      </p>
      {footer && <div className="m-palette-footer">{footer}</div>}
    </>
  );
  return (
    <DialogFrame
      open={open}
      onClose={onClose}
      component={component}
      portal={portal}
      labelledBy={contained ? titleId : undefined}
    >
      <div className="m-dialog-position m-palette-position">
        {contained ? (
          <div
            className={cx("m-palette", className)}
            onClick={(event) => event.stopPropagation()}
          >
            {body}
          </div>
        ) : (
          <DialogPanel transition className={cx("m-palette", className)}>
            {body}
          </DialogPanel>
        )}
      </div>
    </DialogFrame>
  );
}

export interface StackedListItem {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  /**
   * Second column at the end of the row, e.g. a role and "Last seen 3h ago";
   * it wraps under the text when narrow. It sits inside the row's link, so it
   * must not contain links or buttons.
   */
  meta?: ReactNode;
  href?: string;
}
export interface StackedListProps {
  /** Accessible name; defaults to the visible `title`. */
  label?: string;
  /** Visible heading above the list. */
  title?: ReactNode;
  /** Level of the title, or of the group headings when there is no title. Group headings sit one level below the title. */
  headingLevel?: HeadingLevel;
  /** Button or link in the header, e.g. "View all". */
  action?: ReactNode;
  /** Rows; with `groups` they render first, ungrouped. */
  items?: StackedListItem[];
  /** Sections with sticky headings, e.g. a directory grouped by letter. */
  groups?: ItemGroup<StackedListItem>[];
  /** Ends each row that has an `href` with a chevron, so rows read as links. */
  chevrons?: boolean;
  id?: string;
  className?: string;
}
export function StackedList({
  label,
  title,
  headingLevel = 2,
  action,
  items = [],
  groups = [],
  chevrons = false,
  id,
  className,
}: StackedListProps) {
  const base = useId();
  const hasTitle = title !== undefined && title !== null && title !== "";
  const Title = headingTag(headingLevel);
  const GroupHeading = headingTag(
    hasTitle ? childLevel(headingLevel) : headingLevel,
  );
  const row = (item: StackedListItem) => {
    const body = (
      <>
        {item.leading}
        <span className="m-stacked-text">
          <strong>{item.title}</strong>
          {item.description && <span>{item.description}</span>}
        </span>
        {item.meta && <span className="m-stacked-meta">{item.meta}</span>}
        {chevrons && item.href && (
          <span className="m-stacked-chevron" aria-hidden="true">
            <ChevronRight />
          </span>
        )}
      </>
    );
    return (
      <li key={item.id}>
        {item.href ? (
          <KitLink href={item.href}>{body}</KitLink>
        ) : (
          <div>{body}</div>
        )}
        {item.trailing && (
          <div className="m-stacked-trailing">{item.trailing}</div>
        )}
      </li>
    );
  };
  return (
    <section
      id={id}
      {...componentRoot("StackedList")}
      className={cx("m-stacked-list", className)}
      aria-label={label}
      aria-labelledby={label || !hasTitle ? undefined : `${base}-title`}
    >
      {(hasTitle || action) && (
        <header>
          {hasTitle && (
            <Title id={`${base}-title`} className="m-stacked-title">
              {title}
            </Title>
          )}
          {action && <div className="m-stacked-action">{action}</div>}
        </header>
      )}
      {(items.length > 0 || !groups.length) && <ul>{items.map(row)}</ul>}
      {groups.map((group, index) => (
        <div key={group.label} className="m-stacked-group">
          <GroupHeading
            id={`${base}-${index}`}
            className="m-stacked-group-heading"
          >
            {group.label}
          </GroupHeading>
          <ul aria-labelledby={`${base}-${index}`}>{group.items.map(row)}</ul>
        </div>
      ))}
    </section>
  );
}
