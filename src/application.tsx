import { KitLink, type ItemGroup, type LinkItem } from "./navigation.js";
import {
  useId,
  useRef,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Badge,
  Button,
  Dropdown,
  EmptyState,
  Input,
  Notice,
  type DropdownItem,
  type Tone,
} from "./primitives.js";
import { BrandMark, Divider } from "./layout.js";
import { AuthHeader, ProviderButtons, type SignInProvider } from "./auth.js";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUpDown,
  MenuLines,
  SearchGlyph,
  SortArrows,
  Star,
} from "./icons.js";
import { Avatar, Kbd } from "./display.js";
import { useOptionalTheme, type Appearance } from "./foundation.js";
import { SearchTrigger, useSearchShortcut } from "./docs.js";
import { Sparkline } from "./sparkline.js";
import { headingTag, type HeadingLevel } from "./heading.js";
import {
  Flyout,
  LinkContent,
  NavGroups,
  NavTreeLinks,
  MobileNavDialog,
  TermList,
  cx,
  componentRoot,
  classedIntroSlots,
  sectionTone,
  useDomId,
  type FlyoutItem,
  type OverlayPortal,
} from "./internal.js";
/**
 * A navigation link; `icon` replaces the default marker in the sidebar. With
 * `children` the item becomes a disclosure: its own `href` is the first link
 * inside it, and it opens when it or a child is current.
 */
export interface NavigationItem extends LinkItem {
  /** Sub-pages; the item becomes a disclosure, open when it or a child is current. */
  children?: NavigationItem[];
}
export interface AppShellProps {
  brand: string;
  /** Logo node shown in place of the placeholder brand mark. */
  logo?: ReactNode;
  /**
   * Interactive app switcher (e.g. `<AppSwitcher compact />`) rendered beside
   * the brand link or `brandMenu` without nesting inside it or hiding it from
   * assistive technology. Replaces the placeholder brand mark.
   */
  appSwitcher?: ReactNode;
  workspace?: string;
  /** Destination for the brand link; defaults to the first navigation item. */
  homeHref?: string;
  /** A control under the brand, such as a workspace or location switcher. Hidden while the sidebar is collapsed. */
  switcher?: ReactNode;
  /**
   * The brand row opens this menu instead of linking home, such as a list of
   * workspaces or locations. The rail still shows only the mark.
   */
  brandMenu?: AppShellBrandMenu;
  /** Account menu or other content pinned to the bottom of the sidebar. */
  footer?: ReactNode;
  /**
   * Standardised account row pinned to the bottom of the sidebar (avatar, name,
   * subtitle, top-opening menu, optional status badge). Collapses cleanly to the
   * avatar button when the sidebar is in the icon rail.
   */
  account?: AppShellAccount;
  navigation: NavigationItem[];
  /** Labelled groups of links under the main navigation. */
  sections?: NavigationSection[];
  /**
   * list (default): the links and labelled groups down the sidebar. panel: a
   * rail of the sections, each with its icon, beside a panel of the open
   * section's links with their descriptions, as in a two-panel sidebar.
   * Narrow screens list every section in the drawer either way.
   */
  sidebar?: "list" | "panel";
  /** Panel sidebar only: content at the foot of the rail, such as theme and account buttons. */
  railFooter?: ReactNode;
  /**
   * Pinned links first, then every other link under a disclosure, each with
   * a star that pins or unpins it. Not in the rail.
   */
  pins?: AppShellPins;
  /**
   * A field under the brand that narrows the links in place as you type, in
   * place of the search field; "/" focuses it. Not in the rail.
   */
  filter?: AppShellFilter;
  /**
   * A search field under the brand that opens your search, also on Cmd/Ctrl+K.
   * The rail and the narrow-screen header show it as an icon.
   */
  search?: AppShellSearch;
  /** Content between the search field and the links, such as a setup progress card. Hidden in the rail. */
  callout?: ReactNode;
  /** Group titles become buttons that show or hide their links (not in the rail or the narrow-screen drawer). */
  collapsibleSections?: boolean;
  /** Labels of the collapsed groups (controlled); pair with onCollapsedSectionsChange. */
  collapsedSections?: string[];
  /** The groups collapsed at the start when `collapsedSections` is not set. */
  defaultCollapsedSections?: string[];
  /** Called with the collapsed groups' labels when a group title is pressed. */
  onCollapsedSectionsChange?: (labels: string[]) => void;
  /** Content across the top, above the sidebar and the page, such as a trial or support-access notice. */
  banner?: ReactNode;
  /** Header content at every width, such as breadcrumbs. Without it or `actions`, wide screens show no header. */
  header?: ReactNode;
  /**
   * The current page's name for the narrow-screen header, which then reads
   * like an app's title bar. Unlike `header`, it never shows a header on wide
   * screens.
   */
  title?: string;
  actions?: ReactNode;
  /** Secondary column beside the main content (multi-column layout). */
  aside?: ReactNode;
  /** Accessible name for the secondary column. */
  asideLabel?: string;
  /**
   * The page column. full (default) fills the space beside the sidebar; md,
   * lg and xl centre it at StackedShell's widths, so both shells can share
   * one column. lg is `--m-page-width` (default 1280px). Not with `aside`.
   */
  width?: "md" | "lg" | "xl" | "full";
  /**
   * Shell framing: `default` puts the sidebar and main column flush with a
   * dividing hairline; `inset` keeps the sidebar transparent on the ambient
   * ground and floats the main column as a rounded inset card (and frosted
   * glass panel under `surface="glass"`).
   */
  layout?: "default" | "inset";
  /** Adds a button at the bottom of the sidebar that collapses it to an icon rail. */
  collapsible?: boolean;
  /** Shows the sidebar as an icon rail (controlled); pair with onCollapsedChange. */
  collapsed?: boolean;
  /** The starting state when `collapsed` is not set. */
  defaultCollapsed?: boolean;
  /** Called with the new state when the collapse button is pressed. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Name of the collapse button while the sidebar is expanded. */
  collapseLabel?: string;
  /** Name of the collapse button while the sidebar is collapsed. */
  expandLabel?: string;
  /** Accessible name of the navigation landmark (default "Primary"). */
  label?: string;
  /** Text of the narrow-screen button that opens the navigation (default "Menu"). */
  menuLabel?: string;
  /**
   * Narrow screens only: the busiest links along the bottom of the screen,
   * each an icon over its name with its count, then a button that opens the
   * navigation. Four links fit on a phone.
   */
  tabBar?: AppShellTabBar;
  /**
   * document (default) portals the narrow-screen navigation over the page.
   * contained keeps it inside the nearest ThemeProvider scope="container".
   */
  portal?: OverlayPortal;
  children: ReactNode;
  className?: string;
}
/** A menu on AppShell's brand row (brandMenu). */
export interface AppShellBrandMenu {
  /** Accessible name of the brand row, e.g. "Switch location". */
  label: string;
  /** Content above the items, e.g. a "Locations" heading. */
  header?: ReactNode;
  items: DropdownItem[];
}
/** Account menu pinned to the bottom of AppShell's sidebar (account). */
export interface AppShellAccount {
  /** Person's display name, e.g. "Tony". */
  name: string;
  /** Secondary line under the name, e.g. organisation or role. */
  subtitle?: string;
  /** Avatar image URL; initials are shown when omitted. */
  avatar?: string;
  /** Online presence dot on the avatar. */
  status?: "online" | "offline";
  /** Accessible name for the account menu trigger (defaults to `${name} account menu`). */
  menuLabel?: string;
  /** Account menu items (e.g. Profile, Notifications, Sign out). */
  items: DropdownItem[];
  /** Include a Light / Dark / System appearance section inside the account menu (requires ThemeProvider). */
  appearance?: boolean;
  /** Optional status badge beside the account row; hidden in the collapsed icon rail. */
  badge?: {
    label: string;
    tone?: Tone;
    title?: string;
  };
}
/** A labelled group of AppShell links, with what the panel sidebar shows for it. */
export interface NavigationSection extends ItemGroup<NavigationItem> {
  /** Its icon, on the panel sidebar's rail. */
  icon?: ReactNode;
  /** A line on what it is for, under its name in the panel. */
  description?: string;
  /** Content after its links in the panel, such as a setup checklist. */
  content?: ReactNode;
}
/** AppShell pins: which links are pinned, and what to call things. */
export interface AppShellPins {
  /** The pinned links' hrefs, in order. */
  pinned: string[];
  /** Called with the new list when a link is pinned or unpinned. */
  onChange: (pinned: string[]) => void;
  /** The pinned links' heading (default "Pinned"). */
  label?: string;
  /** A line beside the heading (default "Star a page to pin it"). */
  hint?: string;
  /** Shown when nothing is pinned (default "Nothing pinned yet."). */
  empty?: string;
  /** The disclosure holding every other link (default "All tools"). */
  restLabel?: string;
}
/** AppShell filter: a field that narrows the sidebar's links as you type. */
export interface AppShellFilter {
  /** The field's placeholder and accessible name (default "Find a page"). */
  label?: string;
  /** Announced and shown when nothing matches (default "No page matches that."). */
  empty?: string;
}
/** AppShell's search field: what it is called and what it opens. */
export interface AppShellSearch {
  /** The field's text and accessible name (default "Search"). */
  label?: string;
  /** Opens your search, such as a CommandPalette. */
  onOpen: () => void;
  /** Bind Cmd/Ctrl+K automatically (default true). Set false when the app owns the shortcut. */
  shortcut?: boolean;
}
/** AppShell's tab bar: the links along the bottom of a narrow screen. */
export interface AppShellTabBar {
  /** Up to four links, each with an icon and a short name. */
  items: NavigationItem[];
  /** Accessible name of the bar's navigation landmark (default "Quick links"). */
  label?: string;
  /** The last button, which opens the navigation (default "More"). */
  moreLabel?: string;
}
/**
 * In the rail a disclosure is its own link: the children are dropped and the
 * parent is current when any page under it is.
 */
function railItems(items: NavigationItem[]): NavigationItem[] {
  const holdsCurrent = (item: NavigationItem): boolean =>
    !!item.current || !!item.children?.some(holdsCurrent);
  return items.map(({ children, ...item }) =>
    children?.length
      ? { ...item, current: holdsCurrent({ ...item, children }) }
      : item,
  );
}
function brandHref(
  homeHref: string | undefined,
  navigation: NavigationItem[],
  sections: NavigationSection[] | undefined,
): string {
  return (
    homeHref ||
    navigation[0]?.href ||
    sections?.find((s) => s.items.length > 0)?.items[0]?.href ||
    "#"
  );
}

function SidebarContent({
  brand,
  logo,
  appSwitcher,
  workspace,
  homeHref,
  switcher,
  navigation,
  sections = [],
  footer,
  account,
  label = "Primary",
  onNavigate,
  rail = false,
  navId,
  toggle,
  search,
  callout,
  collapsibleSections = false,
  collapsedSections,
  onToggleSection,
  brandMenu,
  pins,
  filter,
}: Omit<SidebarProps, "className" | "sections"> & {
  sections?: NavigationSection[];
  pins?: AppShellPins;
  filter?: AppShellFilter;
  onNavigate?: () => void;
  /** Icon rail: links keep their names as labels beside them. */
  rail?: boolean;
  navId?: string;
  /** The collapse button, between the navigation and the footer. */
  toggle?: ReactNode;
  search?: AppShellSearch;
  callout?: ReactNode;
  collapsibleSections?: boolean;
  collapsedSections?: readonly string[];
  onToggleSection?: (label: string) => void;
  brandMenu?: AppShellBrandMenu;
}) {
  const [query, setQuery] = useState("");
  const theme = useOptionalTheme();
  const filterRef = useRef<HTMLInputElement>(null);
  const typed = filter && !rail ? query.trim().toLowerCase() : "";
  const matches = (item: NavigationItem) =>
    !typed || item.label.toLowerCase().includes(typed);
  // "/" focuses the filter, unless the press belongs to a field or dialog.
  useEffect(() => {
    if (!filter || rail) return;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.defaultPrevented
      )
        return;
      const target = event.target as Element | null;
      if (
        target?.closest?.(
          'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="dialog"]',
        )
      )
        return;
      const input = filterRef.current;
      // Hidden with the sidebar on narrow screens.
      if (!input || !input.getClientRects().length) return;
      event.preventDefault();
      input.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [filter, rail]);
  const links = rail
    ? railItems(navigation)
    : typed
      ? navigation.filter(matches)
      : navigation;
  const groups = rail
    ? sections.map((group) => ({ ...group, items: railItems(group.items) }))
    : typed
      ? sections
          .map((group) => ({ ...group, items: group.items.filter(matches) }))
          .filter((group) => group.items.length)
      : sections;
  const nothing = !!typed && !links.length && !groups.length;
  return (
    <>
      {appSwitcher ? (
        <div className="m-workspace-row">
          <div className="m-workspace-switcher">{appSwitcher}</div>
          {brand &&
            (brandMenu ? (
              <Dropdown
                className="m-workspace"
                label={brandMenu.label}
                header={brandMenu.header}
                items={brandMenu.items}
                align="start"
                trigger={
                  <>
                    <span>
                      <strong>{brand}</strong>
                      {workspace && <small>{workspace}</small>}
                    </span>
                    <span className="m-workspace-switch" aria-hidden="true">
                      <ChevronUpDown />
                    </span>
                  </>
                }
              />
            ) : (
              <KitLink
                className="m-workspace"
                href={homeHref || navigation[0]?.href || "#"}
              >
                <span>
                  <strong>{brand}</strong>
                  {workspace && <small>{workspace}</small>}
                </span>
              </KitLink>
            ))}
        </div>
      ) : (
        brand &&
        (brandMenu ? (
          <Dropdown
            className="m-workspace"
            label={brandMenu.label}
            header={brandMenu.header}
            items={brandMenu.items}
            align="start"
            trigger={
              <>
                <BrandMark logo={logo} />
                <span>
                  <strong>{brand}</strong>
                  {workspace && <small>{workspace}</small>}
                </span>
                <span className="m-workspace-switch" aria-hidden="true">
                  <ChevronUpDown />
                </span>
              </>
            }
          />
        ) : (
          <KitLink
            className="m-workspace"
            href={brandHref(homeHref, navigation, sections)}
          >
            <BrandMark logo={logo} />
            <span>
              <strong>{brand}</strong>
              {workspace && <small>{workspace}</small>}
            </span>
          </KitLink>
        ))
      )}
      {switcher && <div className="m-switcher">{switcher}</div>}
      {filter && !rail ? (
        <>
          <label className="m-sidebar-filter">
            <span className="m-sidebar-filter-icon" aria-hidden="true">
              <SearchGlyph />
            </span>
            <input
              ref={filterRef}
              type="search"
              placeholder={filter.label ?? "Find a page"}
              aria-label={filter.label ?? "Find a page"}
              aria-keyshortcuts="/"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && query) {
                  event.preventDefault();
                  setQuery("");
                }
              }}
            />
            <Kbd keys={["/"]} />
          </label>
          {/* The filter takes the search field's place; Cmd/Ctrl+K still opens the search. */}
          {search && (
            <SearchShortcut onOpen={search.onOpen} shortcut={search.shortcut} />
          )}
        </>
      ) : (
        search && (
          <SearchTrigger
            className="m-sidebar-search"
            label={search.label ?? "Search"}
            icon={<SearchGlyph />}
            onOpen={search.onOpen}
            shortcut={search.shortcut}
          />
        )
      )}
      {callout && <div className="m-sidebar-callout">{callout}</div>}
      <nav id={navId} aria-label={label}>
        {pins && !rail ? (
          <PinnedLinks
            navigation={navigation}
            sections={sections}
            pins={pins}
            matches={matches}
            filtering={!!typed}
            onNavigate={onNavigate}
          />
        ) : (
          <>
            <NavTreeLinks
              items={links}
              marker
              onNavigate={onNavigate}
              labelled={rail}
            />
            <NavGroups
              groups={groups}
              marker
              onNavigate={onNavigate}
              labelled={rail}
              collapsible={collapsibleSections && !rail}
              collapsed={collapsedSections}
              onToggle={onToggleSection}
            />
          </>
        )}
        {filter && !rail && (
          // Always mounted, so "nothing matches" is announced when it appears.
          <p className="m-sidebar-empty" role="status">
            {nothing ? (filter.empty ?? "No page matches that.") : ""}
          </p>
        )}
      </nav>
      {toggle}
      {(account || footer) && (
        <div className="m-user">
          {account && (
            <div className="m-sidebar-account">
              <Dropdown
                className="m-sidebar-account-trigger"
                side="top"
                align="start"
                label={account.menuLabel ?? `${account.name} account menu`}
                header={account.name}
                items={
                  account.appearance && theme
                    ? [
                        ...account.items,
                        ...(["light", "dark", "system"] as const).map(
                          (option: Appearance) => ({
                            label: option[0].toUpperCase() + option.slice(1),
                            section: "Appearance",
                            current: theme.appearance === option,
                            onSelect: () => theme.setAppearance(option),
                          }),
                        ),
                      ]
                    : account.items
                }
                trigger={
                  <>
                    <Avatar
                      name={account.name}
                      src={account.avatar}
                      size="sm"
                      status={account.status}
                      decorative
                    />
                    <span className="m-sidebar-account-meta">
                      <strong>{account.name}</strong>
                      {account.subtitle && <small>{account.subtitle}</small>}
                    </span>
                  </>
                }
              />
              {account.badge && (
                <span
                  className="m-sidebar-account-badge"
                  title={account.badge.title}
                >
                  <Badge tone={account.badge.tone}>{account.badge.label}</Badge>
                </span>
              )}
            </div>
          )}
          {footer}
        </div>
      )}
    </>
  );
}
/** Cmd/Ctrl+K opens the search, without a field of its own (AppShell filter). */
function SearchShortcut({
  onOpen,
  shortcut = true,
}: {
  onOpen: () => void;
  shortcut?: boolean;
}) {
  useSearchShortcut(onOpen, shortcut);
  return null;
}

/**
 * AppShell pins: the pinned links, then every other link under a disclosure
 * with a count, by group. Each link has a star that pins or unpins it. While
 * the filter has text, only matching links show and the disclosure is open.
 */
function PinnedLinks({
  navigation,
  sections,
  pins,
  matches,
  filtering,
  onNavigate,
}: {
  navigation: NavigationItem[];
  sections: NavigationSection[];
  pins: AppShellPins;
  matches: (item: NavigationItem) => boolean;
  filtering: boolean;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const headingId = useDomId("m-pins-heading-");
  const restId = useDomId("m-pins-rest-");
  const all = [...navigation, ...sections.flatMap((group) => group.items)];
  const isPinned = (href: string) => pins.pinned.includes(href);
  const pinned = pins.pinned
    .map((href) => all.find((item) => item.href === href))
    .filter((item): item is NavigationItem => !!item);
  const rest = [
    { label: "", items: navigation.filter((item) => !isPinned(item.href)) },
    ...sections.map((group) => ({
      label: group.label,
      items: group.items.filter((item) => !isPinned(item.href)),
    })),
  ].filter((group) => group.items.length);
  const restCount = rest.reduce((sum, group) => sum + group.items.length, 0);
  const shown = open || filtering;
  const toggle = (href: string) =>
    pins.onChange(
      isPinned(href)
        ? pins.pinned.filter((entry) => entry !== href)
        : [...pins.pinned, href],
    );
  const row = (item: NavigationItem, on: boolean) => (
    <div key={item.href} className="m-pin-row">
      <KitLink
        href={item.href}
        aria-current={item.current ? "page" : undefined}
        onClick={onNavigate}
      >
        <LinkContent
          prefix="nav"
          marker
          icon={item.icon}
          label={item.label}
          count={item.count}
          countTone={item.countTone}
        />
      </KitLink>
      <button
        type="button"
        className="m-pin"
        aria-pressed={on}
        aria-label={`${on ? "Unpin" : "Pin"} ${item.label}`}
        onClick={() => toggle(item.href)}
      >
        <Star />
      </button>
    </div>
  );
  return (
    <>
      <div className="m-pins-head">
        <p id={headingId} className="m-nav-group-title">
          {pins.label ?? "Pinned"}
        </p>
        {!filtering && (
          <span className="m-pins-hint">
            {pins.hint ?? "Star a page to pin it"}
          </span>
        )}
      </div>
      <div role="group" aria-labelledby={headingId}>
        {pinned.filter(matches).map((item) => row(item, true))}
        {!pinned.length && !filtering && (
          <p className="m-pins-empty">{pins.empty ?? "Nothing pinned yet."}</p>
        )}
      </div>
      <button
        type="button"
        className="m-nav-group-title m-pins-toggle"
        aria-expanded={shown}
        aria-controls={restId}
        onClick={() => setOpen(!open)}
      >
        <span>{pins.restLabel ?? "All tools"}</span>
        <span className="m-nav-count">{restCount}</span>
        <ChevronDown />
      </button>
      <div id={restId} hidden={!shown}>
        {rest.map((group, index) => {
          const visible = group.items.filter(matches);
          if (!visible.length) return null;
          const subId = `${restId}-${index}`;
          return (
            <div
              key={`${group.label}:${index}`}
              role="group"
              aria-labelledby={group.label ? subId : undefined}
            >
              {group.label && (
                <p id={subId} className="m-pins-sub">
                  {group.label}
                </p>
              )}
              {visible.map((item) => row(item, false))}
            </div>
          );
        })}
      </div>
    </>
  );
}

/**
 * AppShell sidebar="panel": a rail of the sections beside a panel of the open
 * one's links, each with its description. The section holding the current
 * page opens, and opens again whenever the current page moves to another.
 */
function PanelSidebar({
  brand,
  logo,
  homeHref,
  navigation,
  sections,
  footer,
  railFooter,
  label = "Primary",
  search,
}: {
  brand?: string;
  logo?: ReactNode;
  homeHref?: string;
  navigation: NavigationItem[];
  sections: NavigationSection[];
  footer?: ReactNode;
  railFooter?: ReactNode;
  label?: string;
  search?: AppShellSearch;
}) {
  const holdsCurrent = (item: NavigationItem): boolean =>
    !!item.current || !!item.children?.some(holdsCurrent);
  const currentIndex = sections.findIndex((section) =>
    section.items.some(holdsCurrent),
  );
  const [open, setOpen] = useState(Math.max(0, currentIndex));
  const [shownFor, setShownFor] = useState(currentIndex);
  if (currentIndex !== shownFor) {
    setShownFor(currentIndex);
    if (currentIndex >= 0) setOpen(currentIndex);
  }
  const section = sections[Math.min(open, sections.length - 1)];
  const panelId = useDomId("m-section-panel-");
  const headingId = useDomId("m-section-heading-");
  const links = [...navigation, ...(section?.items ?? [])];
  return (
    <>
      <div className="m-section-rail">
        {brand && (
          <KitLink
            className="m-section-brand"
            href={brandHref(homeHref, navigation, sections)}
            aria-label={brand}
          >
            <BrandMark logo={logo} />
          </KitLink>
        )}
        {search && (
          <NavbarSearchButton search={search} className="m-section-search" />
        )}
        <div className="m-section-tabs" role="group" aria-label="Sections">
          {sections.map((entry, index) => (
            <button
              key={`${entry.label}:${index}`}
              type="button"
              className="m-section-tab"
              aria-pressed={index === open}
              aria-controls={panelId}
              onClick={() => setOpen(index)}
            >
              {entry.icon && (
                <span className="m-nav-icon" aria-hidden="true">
                  {entry.icon}
                </span>
              )}
              <span>{entry.label}</span>
            </button>
          ))}
        </div>
        {railFooter && <div className="m-section-rail-foot">{railFooter}</div>}
      </div>
      <div
        className="m-section-panel"
        id={panelId}
        role="region"
        aria-labelledby={section ? headingId : undefined}
      >
        {section && (
          <div className="m-section-head">
            <h2 id={headingId}>{section.label}</h2>
            {section.description && <p>{section.description}</p>}
          </div>
        )}
        <nav aria-label={label}>
          {links.map((item, index) => (
            <KitLink
              key={`${item.href}:${index}`}
              className="m-section-link"
              href={item.href}
              aria-current={item.current ? "page" : undefined}
            >
              {item.icon && (
                <span className="m-nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
              )}
              <span className="m-section-link-text">
                <strong>{item.label}</strong>
                {item.description && <small>{item.description}</small>}
              </span>
              {item.count !== undefined && (
                <span className="m-nav-count" data-tone={item.countTone}>
                  {item.count}
                </span>
              )}
            </KitLink>
          ))}
          {section?.content && (
            <div className="m-section-content">{section.content}</div>
          )}
        </nav>
        {footer && <div className="m-user">{footer}</div>}
      </div>
    </>
  );
}
export interface SidebarProps {
  brand?: string;
  logo?: ReactNode;
  /** Interactive app switcher rendered beside the brand row without nesting. */
  appSwitcher?: ReactNode;
  workspace?: string;
  /** Destination for the brand link; defaults to the first navigation item. */
  homeHref?: string;
  /** A control under the brand, such as a workspace or location switcher. */
  switcher?: ReactNode;
  navigation: NavigationItem[];
  /** Labelled groups of links under the main navigation. */
  sections?: ItemGroup<NavigationItem>[];
  /** Account menu or other content pinned to the bottom. */
  footer?: ReactNode;
  /** Standardised account menu pinned to the bottom; collapses cleanly to the avatar. */
  account?: AppShellAccount;
  /** Accessible name of the navigation landmark. */
  label?: string;
  className?: string;
}
/** Vertical application navigation; AppShell composes the same content. */
export function Sidebar({ className, ...props }: SidebarProps) {
  return (
    <div
      {...componentRoot("Sidebar")}
      className={cx("m-sidebar-panel", className)}
    >
      <SidebarContent {...props} />
    </div>
  );
}
export function AppShell({
  brand,
  logo,
  appSwitcher,
  workspace,
  homeHref,
  switcher,
  brandMenu,
  footer,
  account,
  navigation,
  sections = [],
  search,
  callout,
  collapsibleSections = false,
  collapsedSections: collapsedSectionsProp,
  defaultCollapsedSections = [],
  onCollapsedSectionsChange,
  banner,
  header,
  title,
  actions,
  aside,
  asideLabel = "Details",
  width = "full",
  layout = "default",
  sidebar: sidebarMode = "list",
  railFooter,
  pins,
  filter,
  collapsible = false,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  collapseLabel = "Collapse navigation",
  expandLabel = "Expand navigation",
  label,
  menuLabel = "Menu",
  tabBar,
  portal,
  children,
  className,
}: AppShellProps) {
  const [open, setOpen] = useState(false);
  const [collapsedState, setCollapsedState] = useState(defaultCollapsed);
  // The panel sidebar has its own rail, so it never collapses to the icon rail.
  const panel = sidebarMode === "panel";
  const collapsed = !panel && (collapsedProp ?? collapsedState);
  const [collapsedSectionsState, setCollapsedSectionsState] = useState(
    defaultCollapsedSections,
  );
  const collapsedSections = collapsedSectionsProp ?? collapsedSectionsState;
  const toggleSection = (sectionLabel: string) => {
    const next = collapsedSections.includes(sectionLabel)
      ? collapsedSections.filter((name) => name !== sectionLabel)
      : [...collapsedSections, sectionLabel];
    if (collapsedSectionsProp === undefined) setCollapsedSectionsState(next);
    onCollapsedSectionsChange?.(next);
  };
  const [tipsHidden, setTipsHidden] = useState(false);
  const contentId = useDomId("m-content-");
  const navId = useDomId("m-sidebar-nav-");
  const sidebarRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  // The header's menu button or the tab bar's More button, whichever opened the drawer.
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const openMenu = (opener: HTMLButtonElement | null) => {
    openerRef.current = opener;
    setOpen(true);
  };
  // Focus goes back to the button that opened the drawer when it closes, also
  // where a click does not focus a button (Safari). After the dialog's own
  // cleanup, which returns focus to what had it when the drawer opened.
  const closeMenu = () => {
    setOpen(false);
    setTimeout(() => (openerRef.current ?? menuRef.current)?.focus());
  };
  const shellRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  // The banner stays at the top and the sidebar sits under it, so the
  // sidebar's height follows the banner's.
  const hasBanner = !!banner;
  useEffect(() => {
    const shell = shellRef.current;
    const bannerEl = bannerRef.current;
    if (!shell || !bannerEl || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() =>
      shell.style.setProperty(
        "--m-app-banner-size",
        `${bannerEl.getBoundingClientRect().height}px`,
      ),
    );
    observer.observe(bannerEl);
    return () => {
      observer.disconnect();
      shell.style.removeProperty("--m-app-banner-size");
    };
  }, [hasBanner]);
  const sidebar = {
    brandMenu,
    brand,
    logo,
    appSwitcher,
    workspace,
    homeHref,
    switcher,
    navigation,
    sections,
    footer,
    account,
    label,
  };
  // Escape hides the rail's labels until the pointer or focus moves on (WCAG 1.4.13).
  useEffect(() => {
    if (!collapsed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTipsHidden(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [collapsed]);
  // A rail label is fixed beside its link, so the sidebar's scrolling does not clip it.
  const placeLabel = (event: { target: EventTarget }) => {
    const sidebarEl = sidebarRef.current;
    const target = (event.target as Element).closest?.(
      "a, summary, .m-rail-toggle, .m-sidebar-search",
    );
    if (!sidebarEl || !target || !sidebarEl.contains(target)) return;
    const box = target.getBoundingClientRect();
    sidebarEl.style.setProperty("--m-rail-label-x", `${box.right}px`);
    sidebarEl.style.setProperty(
      "--m-rail-label-y",
      `${box.top + box.height / 2}px`,
    );
    setTipsHidden(false);
  };
  const toggle =
    collapsible && !panel ? (
      <button
        type="button"
        className="m-rail-toggle"
        aria-controls={navId}
        onClick={() => {
          const next = !collapsed;
          if (collapsedProp === undefined) setCollapsedState(next);
          onCollapsedChange?.(next);
        }}
      >
        <span className="m-nav-icon" aria-hidden="true">
          <ChevronLeft />
        </span>
        <span className="m-nav-label">
          {collapsed ? expandLabel : collapseLabel}
        </span>
      </button>
    ) : undefined;
  const main = (
    <main
      id={contentId}
      tabIndex={-1}
      data-width={width === "full" ? undefined : width}
    >
      {children}
    </main>
  );
  return (
    <div
      ref={shellRef}
      {...componentRoot("AppShell")}
      className={cx("m-app-shell", className)}
      data-layout={layout === "inset" ? "inset" : undefined}
      data-collapsed={collapsed || undefined}
      data-banner={banner ? "" : undefined}
      data-sidebar={panel ? "panel" : undefined}
      data-tab-bar={tabBar ? "" : undefined}
    >
      <KitLink className="m-skip" href={`#${contentId}`}>
        Skip to content
      </KitLink>
      {banner && (
        <div ref={bannerRef} className="m-app-banner">
          {banner}
        </div>
      )}
      <aside
        ref={sidebarRef}
        className="m-sidebar"
        data-collapsed={collapsed || undefined}
        data-sidebar={panel ? "panel" : undefined}
        data-labels-hidden={(collapsed && tipsHidden) || undefined}
        onPointerOver={collapsed ? placeLabel : undefined}
        onFocus={collapsed ? placeLabel : undefined}
      >
        {panel ? (
          <PanelSidebar
            brand={brand}
            logo={logo}
            homeHref={homeHref}
            navigation={navigation}
            sections={sections}
            footer={footer}
            railFooter={railFooter}
            label={label}
            search={search}
          />
        ) : (
          <SidebarContent
            {...sidebar}
            rail={collapsed}
            navId={navId}
            toggle={toggle}
            search={search}
            callout={callout}
            collapsibleSections={collapsibleSections}
            collapsedSections={collapsedSections}
            onToggleSection={toggleSection}
            pins={pins}
            filter={filter}
          />
        )}
      </aside>
      <div className="m-app-main">
        <header
          className="m-app-header"
          data-bare={!header && !actions ? "" : undefined}
        >
          <Button
            ref={menuRef}
            variant="ghost"
            className="m-menu-trigger"
            icon={<MenuLines />}
            iconOnly
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => openMenu(menuRef.current)}
          >
            {menuLabel}
          </Button>
          {/* On narrow screens, where the sidebar is hidden, the brand rides in the header. */}
          {brand && (
            <KitLink
              className="m-header-brand"
              href={brandHref(homeHref, navigation, sections)}
              aria-label={brand}
            >
              <BrandMark logo={logo} />
            </KitLink>
          )}
          <div className="m-header-context">
            {header || title || workspace || brand}
          </div>
          {/* The sidebar's search field, as an icon on narrow screens. */}
          {search && (
            <Button
              variant="ghost"
              className="m-header-search"
              icon={<SearchGlyph />}
              iconOnly
              onClick={search.onOpen}
            >
              {search.label ?? "Search"}
            </Button>
          )}
          <div className="m-actions">{actions}</div>
        </header>
        {aside ? (
          <div className="m-app-columns">
            {main}
            <aside className="m-app-aside" aria-label={asideLabel}>
              {aside}
            </aside>
          </div>
        ) : (
          main
        )}
        {tabBar && (
          <nav className="m-tab-bar" aria-label={tabBar.label ?? "Quick links"}>
            {tabBar.items.map((item, index) => (
              <KitLink
                key={`${item.label}:${item.href}:${index}`}
                href={item.href}
                aria-current={item.current ? "page" : undefined}
              >
                <LinkContent
                  prefix="nav"
                  icon={item.icon}
                  label={item.label}
                  count={item.count}
                  countTone={item.countTone}
                  labelled
                />
              </KitLink>
            ))}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={(event) => openMenu(event.currentTarget)}
            >
              <span className="m-nav-icon" aria-hidden="true">
                <MenuLines />
              </span>
              <span className="m-nav-label">{tabBar.moreLabel ?? "More"}</span>
            </button>
          </nav>
        )}
      </div>
      <MobileNavDialog
        open={open}
        onClose={closeMenu}
        title={brand}
        portal={portal}
      >
        <SidebarContent
          {...sidebar}
          callout={callout}
          pins={pins}
          filter={filter}
          onNavigate={closeMenu}
        />
      </MobileNavDialog>
    </div>
  );
}
export interface StackedShellProps {
  brand: string;
  logo?: ReactNode;
  homeHref?: string;
  /**
   * The brand opens this menu instead of linking home, such as a list of
   * locations, marked by up/down chevrons (as AppShell's brandMenu).
   */
  brandMenu?: AppShellBrandMenu;
  /** Top-level links, or labelled groups that open a dropdown panel. */
  navigation: NavbarItem[];
  actions?: ReactNode;
  /** Page heading shown above the content, e.g. a PageHeading. */
  header?: ReactNode;
  /**
   * The centred page column: md 768px, lg (default) `--m-page-width`
   * (default 1280px), xl 1440px, or full. Its gutters are `--m-page-gutter`.
   */
  width?: "md" | "lg" | "xl" | "full";
  /** The bar's surface: default, inverse (the other appearance) or accent (the brand's accent fill). */
  tone?: NavbarTone;
  /** A second row of page tabs under the bar, rendered as a TabNav named by `label`. */
  tabs?: ItemGroup<TabNavItem>;
  /**
   * Links to the app's sections, at the start of the row under the bar,
   * before `tabs` (the open section's pages), such as a two-row header.
   */
  sections?: StackedShellSections;
  /** Content beside the brand, such as Breadcrumbs. */
  context?: ReactNode;
  /** A search in the bar: an icon before the actions, or a wide field. */
  search?: NavbarSearch;
  /** A button that opens every page in labelled columns across the bar (Navbar browse). */
  browse?: NavbarBrowse;
  children: ReactNode;
  className?: string;
}
/** StackedShell's sections: the app's sections in the row under the bar. */
export interface StackedShellSections extends ItemGroup<TabNavItem> {
  /** pills (default), or segmented: a sunken track with the open section raised. */
  variant?: "pills" | "segmented";
}
/** Top navigation with a centred page column: Tailwind's stacked application layout. */
export function StackedShell({
  brand,
  logo,
  homeHref,
  brandMenu,
  navigation,
  actions,
  header,
  width = "lg",
  tone,
  tabs,
  sections,
  context,
  search,
  browse,
  children,
  className,
}: StackedShellProps) {
  const contentId = useDomId("m-stacked-");
  return (
    <div
      {...componentRoot("StackedShell")}
      className={cx("m-stacked-shell", className)}
    >
      <KitLink className="m-skip" href={`#${contentId}`}>
        Skip to content
      </KitLink>
      <Navbar
        brand={brand}
        logo={logo}
        homeHref={homeHref}
        brandMenu={brandMenu}
        items={navigation}
        actions={actions}
        tone={tone}
        context={context}
        search={search}
        browse={browse}
      />
      {(tabs || sections) && (
        <div
          className="m-stacked-tabs"
          data-sections={sections ? "" : undefined}
        >
          {sections && (
            <TabNav
              label={sections.label}
              items={sections.items}
              variant={sections.variant ?? "pills"}
              className="m-stacked-sections"
            />
          )}
          {tabs && <TabNav label={tabs.label} items={tabs.items} />}
        </div>
      )}
      <main id={contentId} tabIndex={-1} data-width={width}>
        {header && <div className="m-stacked-header">{header}</div>}
        {children}
      </main>
    </div>
  );
}
/** A labelled group of links that opens a dropdown panel from the bar. */
export type NavbarGroup = ItemGroup<FlyoutItem>;
/** A top-level link, or a group; a group holding the current page is marked current. */
export type NavbarItem = LinkItem | NavbarGroup;
export type NavbarTone = "default" | "inverse" | "accent";
export interface NavbarProps {
  brand: string;
  logo?: ReactNode;
  homeHref?: string;
  /**
   * The brand opens this menu instead of linking home, such as a list of
   * locations, marked by up/down chevrons (as AppShell's brandMenu).
   */
  brandMenu?: AppShellBrandMenu;
  /** Top-level links, or labelled groups that open a dropdown panel. */
  items: NavbarItem[];
  actions?: ReactNode;
  /** The bar's surface: default, inverse (the other appearance) or accent (the brand's accent fill). */
  tone?: NavbarTone;
  /** Accessible name of the navigation landmark. */
  label?: string;
  /** Content beside the brand, such as Breadcrumbs. */
  context?: ReactNode;
  /** A search in the bar: an icon before the actions, or a wide field. */
  search?: NavbarSearch;
  /**
   * A button before the actions that opens every page in labelled columns,
   * in a panel across the full width of the bar, under it, as in a command bar.
   */
  browse?: NavbarBrowse;
  className?: string;
}
/** A Navbar's Browse: a button that opens every page across the bar. */
export interface NavbarBrowse {
  /** The button's text and the panel's name (default "Browse"). */
  label?: string;
  /** An icon before the button's text. */
  icon?: ReactNode;
  /** The pages, in labelled columns. */
  sections: ItemGroup<FlyoutItem>[];
}
/** A Navbar's search: what it opens and how it shows. Cmd/Ctrl+K opens it too. */
export interface NavbarSearch {
  /** Its accessible name, and the field's text in a bar (default "Search"). */
  label?: string;
  /** Opens your search, such as a CommandPalette. */
  onOpen: () => void;
  /** Bind Cmd/Ctrl+K automatically (default true). Set false when the app owns the shortcut. */
  shortcut?: boolean;
  /**
   * icon (default): a magnifier button before the actions. bar: a wide field
   * between the links and the actions, as in a command bar.
   */
  display?: "icon" | "bar";
  /**
   * bar only: centred between the links and the actions (center, the
   * default), or straight after the brand (start), as in a two-row header.
   */
  align?: "center" | "start";
}
/** The search as a magnifier button; Cmd/Ctrl+K opens it too. */
function NavbarSearchButton({
  search,
  className = "m-navbar-search-button",
}: {
  search: NavbarSearch;
  className?: string;
}) {
  useSearchShortcut(search.onOpen, search.shortcut ?? true);
  return (
    <Button
      variant="ghost"
      className={className}
      icon={<SearchGlyph />}
      iconOnly
      aria-keyshortcuts="Meta+K Control+K"
      onClick={search.onOpen}
    >
      {search.label ?? "Search"}
    </Button>
  );
}
/** Horizontal application navigation that collapses into a menu on narrow screens. */
export function Navbar({
  brand,
  logo,
  homeHref = "/",
  brandMenu,
  items,
  actions,
  tone,
  label = "Primary",
  context,
  search,
  browse,
  className,
}: NavbarProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const close = () => setOpen(false);
  const [browsing, setBrowsing] = useState(false);
  const browseId = useDomId("m-navbar-browse-");
  const browseButton = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  // Like a menu, the Browse panel closes on Escape (focus back on its
  // button) and on a press outside the bar.
  useEffect(() => {
    if (!browsing) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setBrowsing(false);
      browseButton.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node))
        setBrowsing(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [browsing]);
  return (
    <header
      ref={headerRef}
      {...componentRoot("Navbar")}
      className={cx("m-navbar", className)}
      data-tone={sectionTone(tone)}
      data-browse={browse ? "" : undefined}
    >
      {brandMenu ? (
        <Dropdown
          className="m-brand"
          label={brandMenu.label}
          header={brandMenu.header}
          items={brandMenu.items}
          align="start"
          trigger={
            <>
              <BrandMark logo={logo} />
              <span className="m-brand-name">{brand}</span>
              <span className="m-brand-switch" aria-hidden="true">
                <ChevronUpDown />
              </span>
            </>
          }
        />
      ) : (
        <KitLink className="m-brand" href={homeHref}>
          <BrandMark logo={logo} />
          {brand}
        </KitLink>
      )}
      {context && <div className="m-navbar-context">{context}</div>}
      <Button
        variant="ghost"
        className="m-navbar-toggle"
        icon={<MenuLines />}
        iconOnly
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        Menu
      </Button>
      <nav id={id} aria-label={label} data-open={open || undefined}>
        {items.map((item, index) =>
          "items" in item ? (
            <Flyout
              key={`${item.label}:group:${index}`}
              label={item.label}
              items={item.items}
              compact
              onNavigate={close}
            />
          ) : (
            <KitLink
              key={`${item.label}:${item.href}:${index}`}
              href={item.href}
              aria-current={item.current ? "page" : undefined}
              onClick={close}
            >
              <LinkContent
                prefix="nav"
                icon={item.icon}
                label={item.label}
                count={item.count}
                countTone={item.countTone}
              />
            </KitLink>
          ),
        )}
      </nav>
      {search?.display === "bar" && (
        <SearchTrigger
          className={cx(
            "m-navbar-search",
            search.align === "start" && "m-navbar-search-start",
          )}
          label={search.label ?? "Search"}
          icon={<SearchGlyph />}
          onOpen={search.onOpen}
          shortcut={search.shortcut}
        />
      )}
      {/* Outside the actions, which narrow screens fold into the menu: the
          search stays in the bar beside the menu button. */}
      {search && search.display !== "bar" && (
        <NavbarSearchButton search={search} />
      )}
      {browse && (
        <>
          <Button
            ref={browseButton}
            variant="secondary"
            className="m-navbar-browse-button"
            icon={browse.icon}
            aria-expanded={browsing}
            aria-controls={browseId}
            onClick={() => setBrowsing(!browsing)}
          >
            {browse.label ?? "Browse"}
          </Button>
          {/* Straight after its button, so Tab moves into the panel. The
              panel sits under the bar, across its full width. */}
          <div id={browseId} className="m-navbar-browse" hidden={!browsing}>
            <nav aria-label={browse.label ?? "Browse"}>
              {browse.sections.map((section, index) => (
                <div
                  key={`${section.label}:${index}`}
                  className="m-navbar-browse-section"
                >
                  <p
                    id={`${browseId}-${index}`}
                    className="m-navbar-browse-heading"
                  >
                    {section.label}
                  </p>
                  <ul aria-labelledby={`${browseId}-${index}`}>
                    {section.items.map((item, itemIndex) => (
                      <li key={`${item.label}:${item.href}:${itemIndex}`}>
                        <KitLink
                          href={item.href}
                          aria-current={item.current ? "page" : undefined}
                          onClick={() => setBrowsing(false)}
                        >
                          {item.icon && (
                            <span
                              className="m-navbar-browse-icon"
                              aria-hidden="true"
                            >
                              {item.icon}
                            </span>
                          )}
                          <span className="m-navbar-browse-text">
                            <strong>{item.label}</strong>
                            {item.description && (
                              <span>{item.description}</span>
                            )}
                          </span>
                        </KitLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
        </>
      )}
      {actions && <div className="m-actions">{actions}</div>}
    </header>
  );
}
export interface BreadcrumbItem {
  label: string;
  href?: string;
}
export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  label?: string;
  separator?: "slash" | "chevron";
  className?: string;
}
/** Trail to the current page; the item without an href is the current page. */
export function Breadcrumbs({
  items,
  label = "Breadcrumb",
  separator = "slash",
  className,
}: BreadcrumbsProps) {
  return (
    <nav
      {...componentRoot("Breadcrumbs")}
      className={cx("m-breadcrumbs", className)}
      aria-label={label}
      data-separator={separator === "slash" ? undefined : separator}
    >
      <ol>
        {items.map((b, i) => (
          <li key={i}>
            {b.href ? (
              <KitLink href={b.href}>{b.label}</KitLink>
            ) : (
              <span aria-current="page">{b.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
export type TabNavItem = LinkItem;
export interface TabNavProps {
  label: string;
  items: TabNavItem[];
  /**
   * Underlined tabs (default), filled pills, or segmented: the links in a
   * sunken track with the current one raised, like a SegmentedControl.
   */
  variant?: "underline" | "pills" | "segmented";
  /** Stretch the tabs to share the full width. */
  fullWidth?: boolean;
  className?: string;
}
/** Tabs that link between pages, e.g. settings sections. Uses links, not ARIA tabs. */
export function TabNav({
  label,
  items,
  variant = "underline",
  fullWidth = false,
  className,
}: TabNavProps) {
  return (
    <nav
      {...componentRoot("TabNav")}
      className={cx("m-tab-nav", className)}
      aria-label={label}
      data-variant={variant === "underline" ? undefined : variant}
      data-full-width={fullWidth || undefined}
    >
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <KitLink
              href={item.href}
              aria-current={item.current ? "page" : undefined}
            >
              <LinkContent
                prefix="tab"
                icon={item.icon}
                label={item.label}
                count={item.count}
                countTone={item.countTone}
              />
            </KitLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
export interface ProgressStep {
  id: string;
  name: string;
  description?: string;
  /** Lets people revisit the step, e.g. a completed form page. */
  href?: string;
  status: "complete" | "current" | "upcoming";
}
export interface ProgressStepsProps {
  steps: ProgressStep[];
  label?: string;
  /**
   * simple: bars with step numbers; circles: vertical with descriptions;
   * bullets: "Step 2 of 4" with dots; bar: one track filled up to the current
   * step with the names beneath, e.g. an order's delivery progress.
   */
  variant?: "simple" | "circles" | "bullets" | "bar";
  /**
   * `false` renders a labelled group instead of a navigation landmark, for
   * progress that reports status rather than offering wayfinding, e.g. an
   * order tracker (default true).
   */
  navigation?: boolean;
  className?: string;
}
/** Where someone is in a multi-step flow. The current step is marked aria-current="step". */
export function ProgressSteps({
  steps,
  label = "Progress",
  variant = "simple",
  navigation = true,
  className,
}: ProgressStepsProps) {
  const current = steps.findIndex((step) => step.status === "current");
  const Root = navigation ? "nav" : "div";
  return (
    <Root
      {...componentRoot("ProgressSteps")}
      className={cx("m-progress-steps", className)}
      role={navigation ? undefined : "group"}
      aria-label={label}
      data-variant={variant === "simple" ? undefined : variant}
    >
      {variant === "bullets" && current >= 0 && (
        <p>
          Step {current + 1} of {steps.length}
        </p>
      )}
      <ol>
        {steps.map((step, index) => {
          const body = (
            <>
              {(variant === "circles" || variant === "bullets") && (
                <span className="m-progress-step-marker" aria-hidden="true">
                  {variant === "circles" && step.status === "complete" && (
                    <Check variant="step" />
                  )}
                </span>
              )}
              <span
                className={
                  variant === "bullets" ? "m-sr-only" : "m-progress-step-text"
                }
              >
                {variant === "simple" && (
                  <span className="m-progress-step-number">
                    Step {index + 1}
                  </span>
                )}
                <span className="m-progress-step-name">{step.name}</span>
                {step.description && variant === "circles" && (
                  <span className="m-progress-step-description">
                    {step.description}
                  </span>
                )}
                {step.status === "complete" && (
                  <span className="m-sr-only"> (completed)</span>
                )}
              </span>
            </>
          );
          const ariaCurrent =
            step.status === "current" ? ("step" as const) : undefined;
          return (
            <li key={step.id} data-status={step.status}>
              {step.href ? (
                <KitLink href={step.href} aria-current={ariaCurrent}>
                  {body}
                </KitLink>
              ) : (
                <span aria-current={ariaCurrent}>{body}</span>
              )}
            </li>
          );
        })}
      </ol>
    </Root>
  );
}
export interface ActionPanelProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children?: ReactNode;
  /** `danger` marks a destructive action, e.g. deleting an account. */
  tone?: "default" | "danger";
  headingLevel?: HeadingLevel;
  id?: string;
  className?: string;
}
/** Card with a title, explanation and one decisive action, e.g. deleting an account. */
export function ActionPanel({
  title,
  description,
  action,
  children,
  tone = "default",
  headingLevel = 2,
  id,
  className,
}: ActionPanelProps) {
  const headingId = useId();
  const [, headingSlot, descriptionSlot] = classedIntroSlots(
    {
      title,
      description,
      id: headingId,
      headingLevel,
      descriptionClassName: null,
    },
    "m-action-panel-title",
  );
  return (
    <section
      id={id}
      {...componentRoot("ActionPanel")}
      className={cx("m-action-panel", className)}
      aria-labelledby={headingId}
      data-tone={tone === "default" ? undefined : tone}
    >
      <div className="m-action-panel-text">
        {headingSlot}
        {descriptionSlot}
        {children}
      </div>
      {action && <div className="m-action-panel-action">{action}</div>}
    </section>
  );
}
export interface PageHeadingProps {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  /** The page's h1 by default; use 2 when the page already has one. */
  headingLevel?: HeadingLevel;
  /** Facts under the title, e.g. "Full-time", "Remote", "Closes 9 January". */
  meta?: { label: string; icon?: ReactNode }[];
  /** Avatar or logo beside the title (decorative). */
  avatar?: ReactNode;
  id?: string;
  className?: string;
}
export function PageHeading({
  title,
  description,
  eyebrow,
  actions,
  breadcrumbs,
  headingLevel = 1,
  meta = [],
  avatar,
  id,
  className,
}: PageHeadingProps) {
  const text = (
    <div>
      {...classedIntroSlots(
        {
          eyebrow,
          title,
          description,
          headingLevel,
          descriptionClassName: null,
        },
        "m-page-title",
      )}
      {meta.length > 0 && (
        <ul className="m-heading-meta">
          {meta.map((item, index) => (
            <li key={`${item.label}:${index}`}>
              {item.icon && <span aria-hidden="true">{item.icon}</span>}
              {item.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
  return (
    <header
      id={id}
      {...componentRoot("PageHeading")}
      className={cx("m-page-heading", className)}
    >
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="m-heading-row">
        {avatar ? (
          <div className="m-heading-main">
            <span className="m-heading-avatar" aria-hidden="true">
              {avatar}
            </span>
            {text}
          </div>
        ) : (
          text
        )}
        {actions && <div className="m-actions">{actions}</div>}
      </div>
    </header>
  );
}
export interface MetricGroupProps {
  label: string;
  items: {
    label: string;
    value: string;
    change?: string;
    tone?: Tone;
    /** Decorative icon before the label. */
    icon?: ReactNode;
    /** Direction of the change: adds an arrow and announces "Increased by" or "Decreased by". */
    trend?: "up" | "down";
    /** Prior value for comparison, shown as "from …" after the value. */
    previous?: string;
    /** Recent values, oldest first, drawn as a sparkline under the value. */
    sparkline?: number[];
  }[];
  /** `shared` joins metrics with shared borders; `cards` separates them into individual cards. */
  variant?: "shared" | "cards";
  className?: string;
}
export function MetricGroup({
  label,
  items,
  variant = "shared",
  className,
}: MetricGroupProps) {
  return (
    <TermList
      {...componentRoot("MetricGroup")}
      className={cx("m-metrics", className)}
      aria-label={label}
      data-variant={variant === "cards" ? "cards" : undefined}
      items={items.map((item) => ({
        key: item.label,
        term: (
          <>
            {item.icon && (
              <span className="m-metric-icon" aria-hidden="true">
                {item.icon}
              </span>
            )}
            {item.label}
          </>
        ),
        details: (
          <>
            <strong>{item.value}</strong>
            {item.previous && (
              <span className="m-metric-previous">from {item.previous}</span>
            )}
            {item.change && (
              <span
                className="m-metric-change"
                data-tone={
                  item.tone && item.tone !== "neutral" ? item.tone : undefined
                }
                data-trend={item.trend}
              >
                {item.trend && (
                  <>
                    {item.trend === "up" ? <ArrowUp /> : <ArrowDown />}
                    <span className="m-sr-only">
                      {item.trend === "up" ? "Increased by " : "Decreased by "}
                    </span>
                  </>
                )}
                {item.change}
              </span>
            )}
            {item.sparkline?.length ? (
              <Sparkline
                label={`${item.label}, recent values`}
                values={item.sparkline}
                height={28}
              />
            ) : null}
          </>
        ),
      }))}
    />
  );
}
export type {
  SortDirection,
  TableSort,
  DataTableColumn,
} from "./table-core.js";
import {
  columnAlign,
  columnLayout,
  groupRows,
  SelectAll,
  sortRows,
  TableGroupRow,
  type DataTableColumn,
  type TableSort,
} from "./table-core.js";
export interface DataTableProps<T extends { id: string }> {
  caption: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  /** Selected row ids, which may include rows on other pages. */
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  rowLabel: (row: T) => string;
  /** Link each row's first cell to a detail page; the whole row becomes the click target. */
  rowHref?: (row: T) => string | undefined;
  /** Initial sort when the table sorts locally. */
  defaultSort?: TableSort;
  /** Controlled sort. With onSortChange the consumer orders rows (e.g. server-side). */
  sort?: TableSort | null;
  onSortChange?: (sort: TableSort) => void;
  /** Group rows under full-width header rows. Groups keep the order in which they first appear in rows; sorting applies within each group. */
  groupBy?: (row: T) => string;
  /** Scroll height; the header sticks while rows scroll. */
  maxHeight?: string;
  density?: "default" | "compact";
  striped?: boolean;
  toolbar?: ReactNode;
  bulkActions?: ReactNode;
  /** Rendered under the rows inside the table card, e.g. Pagination. */
  footer?: ReactNode;
  /** Shown when there are no rows. */
  empty?: { title: string; description?: string; action?: ReactNode };
  /** Level of the empty state's heading. */
  headingLevel?: HeadingLevel;
  loading?: boolean;
  error?: string;
  id?: string;
  className?: string;
}
export function DataTable<T extends { id: string }>({
  caption,
  columns,
  rows,
  selectedIds = [],
  onSelectionChange,
  rowLabel,
  rowHref,
  defaultSort,
  sort: controlledSort,
  onSortChange,
  groupBy,
  maxHeight,
  density = "default",
  striped = false,
  toolbar,
  bulkActions,
  footer,
  empty = {
    title: "No records",
    description: "Records will appear here when they are available.",
  },
  headingLevel = 3,
  loading,
  error,
  id,
  className,
}: DataTableProps<T>) {
  const [localSort, setLocalSort] = useState<TableSort | null>(
    defaultSort || null,
  );
  const sort = controlledSort !== undefined ? controlledSort : localSort;
  const sortColumn = sort && columns.find((c) => c.key === sort.key);
  const visibleRows =
    sort && sortColumn && !onSortChange
      ? sortRows(rows, sortColumn, sort.direction)
      : rows;
  const toggleSort = (key: string) => {
    const next: TableSort = {
      key,
      direction:
        sort?.key === key && sort.direction === "ascending"
          ? "descending"
          : "ascending",
    };
    if (controlledSort === undefined) setLocalSort(next);
    onSortChange?.(next);
  };
  const pageIds = rows.map((row) => row.id);
  const selectedHere = pageIds.filter((rowId) => selectedIds.includes(rowId));
  const allHere = rows.length > 0 && selectedHere.length === rows.length;
  // Select all adds or removes this page's rows and keeps selections made on
  // other pages.
  const toggleAll = () =>
    onSelectionChange?.(
      allHere
        ? selectedIds.filter((rowId) => !pageIds.includes(rowId))
        : [
            ...selectedIds,
            ...pageIds.filter((rowId) => !selectedIds.includes(rowId)),
          ],
    );
  const span = columns.length + (onSelectionChange ? 1 : 0);
  const renderRow = (row: T) => {
    const href = rowHref?.(row);
    return (
      <tr
        key={row.id}
        data-selected={selectedIds.includes(row.id) || undefined}
        data-linked={href ? true : undefined}
      >
        {onSelectionChange && (
          <td>
            <input
              type="checkbox"
              aria-label={`Select ${rowLabel(row)}`}
              checked={selectedIds.includes(row.id)}
              onChange={() =>
                onSelectionChange(
                  selectedIds.includes(row.id)
                    ? selectedIds.filter((rowId) => rowId !== row.id)
                    : [...selectedIds, row.id],
                )
              }
            />
          </td>
        )}
        {columns.map((col, index) => {
          const content = col.truncate ? (
            <span className="m-truncate">{col.render(row)}</span>
          ) : (
            col.render(row)
          );
          return index === 0 ? (
            <th
              scope="row"
              key={col.key}
              {...columnLayout(col, index)}
              data-align={columnAlign(col.align)}
              data-truncate={col.truncate || undefined}
            >
              {href ? (
                <KitLink className="m-row-link" href={href}>
                  {content}
                </KitLink>
              ) : (
                content
              )}
            </th>
          ) : (
            <td
              key={col.key}
              {...columnLayout(col, index)}
              data-align={columnAlign(col.align)}
              data-truncate={col.truncate || undefined}
            >
              {content}
            </td>
          );
        })}
      </tr>
    );
  };
  return (
    <section
      id={id}
      {...componentRoot("DataTable")}
      className={cx("m-data-table", className)}
      aria-label={caption}
      data-density={density === "default" ? undefined : density}
      data-striped={striped || undefined}
      data-prioritised={
        columns.some((col, index) => columnLayout(col, index)["data-priority"])
          ? true
          : undefined
      }
    >
      {(toolbar || selectedIds.length > 0) && (
        <div className="m-table-toolbar">
          {selectedIds.length > 0 ? (
            <>
              <strong>{selectedIds.length} selected</strong>
              <div className="m-actions">
                {bulkActions}
                <Button variant="ghost" onClick={() => onSelectionChange?.([])}>
                  Clear selection
                </Button>
              </div>
            </>
          ) : (
            toolbar
          )}
        </div>
      )}
      {/* Mounted before loading starts so screen readers announce the change. */}
      <p
        className={loading ? "m-table-state" : "m-sr-only"}
        role="status"
        data-loading={loading || undefined}
      >
        {loading ? "Loading records…" : ""}
      </p>
      {loading ? null : error ? (
        <Notice title="Unable to load records" tone="danger" announce>
          {error}
        </Notice>
      ) : !rows.length ? (
        <EmptyState
          title={empty.title}
          description={empty.description}
          action={empty.action}
          headingLevel={headingLevel}
        />
      ) : (
        <div
          className="m-table-scroll"
          role="region"
          aria-label={`${caption} scroll area`}
          tabIndex={0}
          style={maxHeight ? { maxHeight } : undefined}
          data-sticky={maxHeight ? true : undefined}
        >
          <table>
            <caption className="m-sr-only">{caption}</caption>
            {columns.some((col) => col.width) && (
              <colgroup>
                {onSelectionChange && <col className="m-table-select-col" />}
                {columns.map((col, index) => (
                  <col
                    key={col.key}
                    {...columnLayout(col, index)}
                    style={col.width ? { width: col.width } : undefined}
                  />
                ))}
              </colgroup>
            )}
            <thead>
              <tr>
                {onSelectionChange && (
                  <th scope="col">
                    <SelectAll
                      checked={allHere}
                      partial={selectedHere.length > 0 && !allHere}
                      onChange={toggleAll}
                    />
                  </th>
                )}
                {columns.map((col, index) => {
                  const direction =
                    sort?.key === col.key ? sort.direction : undefined;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      {...columnLayout(col, index)}
                      data-align={columnAlign(col.align)}
                      aria-sort={col.sortable ? direction || "none" : undefined}
                    >
                      {col.sortable ? (
                        <button
                          type="button"
                          className="m-sort-button"
                          onClick={() => toggleSort(col.key)}
                        >
                          {col.label}
                          <SortArrows direction={direction} />
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            {groupBy ? (
              groupRows(rows, visibleRows, groupBy).map(([label, group]) => (
                <tbody key={label}>
                  <TableGroupRow label={label} span={span} />
                  {group.map(renderRow)}
                </tbody>
              ))
            ) : (
              <tbody>{visibleRows.map(renderRow)}</tbody>
            )}
          </table>
        </div>
      )}
      {footer && <div className="m-table-footer">{footer}</div>}
    </section>
  );
}
export interface TableProps {
  caption: string;
  captionVisible?: boolean;
  /** `align: "end"` aligns numbers and amounts to the trailing edge. */
  columns: { key: string; label: string; align?: "start" | "end" }[];
  rows?: Record<string, ReactNode>[];
  /** Labelled row groups, each its own tbody under a full-width header row. Ungrouped rows render first. */
  groups?: { label: string; rows: Record<string, ReactNode>[] }[];
  /** Treat the first column as row headers. */
  rowHeaders?: boolean;
  striped?: boolean;
  id?: string;
  className?: string;
}
/** Plain semantic table for documents, settings summaries and comparisons without row actions. */
export function Table({
  caption,
  captionVisible = false,
  columns,
  rows = [],
  groups,
  rowHeaders = true,
  striped = false,
  id,
  className,
}: TableProps) {
  const renderRow = (row: Record<string, ReactNode>, i: number) => (
    <tr key={i}>
      {columns.map((col, index) =>
        index === 0 && rowHeaders ? (
          <th key={col.key} scope="row" data-align={columnAlign(col.align)}>
            {row[col.key]}
          </th>
        ) : (
          <td key={col.key} data-align={columnAlign(col.align)}>
            {row[col.key]}
          </td>
        ),
      )}
    </tr>
  );
  return (
    <div
      id={id}
      {...componentRoot("Table")}
      className={cx("m-table", className)}
      role="region"
      aria-label={caption}
      tabIndex={0}
      data-striped={striped || undefined}
    >
      <table>
        <caption className={captionVisible ? undefined : "m-sr-only"}>
          {caption}
        </caption>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col" data-align={columnAlign(col.align)}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        {(!groups || rows.length > 0) && <tbody>{rows.map(renderRow)}</tbody>}
        {groups?.map((group, g) => (
          <tbody key={g}>
            <TableGroupRow label={group.label} span={columns.length} />
            {group.rows.map(renderRow)}
          </tbody>
        ))}
      </table>
    </div>
  );
}
/** Page numbers to show: first, last and the current page's neighbours, with gaps. */
function pageWindow(page: number, count: number) {
  const pages = new Set([1, count, page - 1, page, page + 1]);
  const shown = [...pages]
    .filter((n) => n >= 1 && n <= count)
    .sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  shown.forEach((n, i) => {
    if (i && n - shown[i - 1] > 1) out.push("gap");
    out.push(n);
  });
  return out;
}
export interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  /** Show individual page buttons between Previous and Next. */
  numbered?: boolean;
  /** "Showing 51 to 60 of 114 results". */
  summary?: { from: number; to: number; total: number; noun?: string };
  /** Accessible name; give each pagination on a page a distinct one. */
  label?: string;
  className?: string;
}
export function Pagination({
  page,
  pageCount,
  onChange,
  numbered = false,
  summary,
  label = "Pagination",
  className,
}: PaginationProps) {
  const count = Math.max(1, pageCount);
  const atStart = page <= 1;
  const atEnd = page >= count;
  // Previous and Next use aria-disabled rather than disabled at the ends, so
  // the button someone just pressed keeps focus instead of dropping it to the
  // page body.
  return (
    <nav
      {...componentRoot("Pagination")}
      className={cx("m-pagination", className)}
      aria-label={label}
    >
      {summary ? (
        <p aria-live="polite">
          Showing <strong>{summary.from}</strong> to{" "}
          <strong>{summary.to}</strong> of <strong>{summary.total}</strong>{" "}
          {summary.noun ?? "results"}
        </p>
      ) : (
        <span aria-live="polite">
          Page {page} of {count}
        </span>
      )}
      <div className="m-actions">
        <Button
          variant="secondary"
          aria-disabled={atStart || undefined}
          onClick={() => !atStart && onChange(page - 1)}
        >
          Previous
        </Button>
        {numbered && (
          <div className="m-pagination-pages">
            {pageWindow(page, count).map((n, i) =>
              n === "gap" ? (
                <span
                  key={`gap-${i}`}
                  className="m-pagination-gap"
                  aria-hidden="true"
                >
                  …
                </span>
              ) : (
                <button
                  key={n}
                  type="button"
                  aria-current={n === page ? "page" : undefined}
                  aria-label={`Page ${n}`}
                  onClick={() => onChange(n)}
                >
                  {n}
                </button>
              ),
            )}
          </div>
        )}
        <Button
          variant="secondary"
          aria-disabled={atEnd || undefined}
          onClick={() => !atEnd && onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
export interface SettingsSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  headingLevel?: HeadingLevel;
  id?: string;
  className?: string;
}
export function SettingsSection({
  title,
  description,
  children,
  headingLevel = 2,
  id,
  className,
}: SettingsSectionProps) {
  const headingId = useId();
  return (
    <section
      id={id}
      {...componentRoot("SettingsSection")}
      className={cx("m-settings-section", className)}
      aria-labelledby={headingId}
    >
      <div>
        {...classedIntroSlots(
          {
            title,
            description,
            id: headingId,
            headingLevel,
            descriptionClassName: null,
          },
          "m-settings-title",
        )}
      </div>
      <div className="m-stack">{children}</div>
    </section>
  );
}
export interface ActivityFeedProps {
  label: string;
  items: {
    id: string;
    title: string;
    description?: string;
    time: string;
    tone?: Tone;
    /** Avatar of who acted; replaces the tone dot. */
    actor?: ReactNode;
    /** Comment text, shown as a quote under the title. */
    body?: ReactNode;
  }[];
  className?: string;
}
export function ActivityFeed({ label, items, className }: ActivityFeedProps) {
  return (
    <ol
      {...componentRoot("ActivityFeed")}
      className={cx("m-activity", className)}
      aria-label={label}
    >
      {items.map((item) => (
        <li key={item.id}>
          {item.actor ? (
            <span className="m-activity-actor">{item.actor}</span>
          ) : (
            <span
              aria-hidden="true"
              className="m-activity-dot"
              data-tone={
                item.tone && item.tone !== "neutral" ? item.tone : undefined
              }
            />
          )}
          <div>
            <strong>{item.title}</strong>
            {item.description && <p>{item.description}</p>}
            {item.body && (
              <blockquote className="m-activity-body">{item.body}</blockquote>
            )}
          </div>
          <span>{item.time}</span>
        </li>
      ))}
    </ol>
  );
}

export type { SignInProvider };
export interface SignInPanelProps {
  title: string;
  /** The page's h1 by default; use 2 when the panel sits inside a page that already has one. */
  headingLevel?: HeadingLevel;
  /** Image or quote beside the form on wide screens (split-screen layout). */
  aside?: ReactNode;
  description?: string;
  logo?: ReactNode;
  providers?: SignInProvider[];
  email?: {
    onSubmit: (email: string) => void;
    label?: string;
    placeholder?: string;
    submitLabel?: string;
    status?: "idle" | "submitting" | "success" | "error";
    message?: string;
  };
  footer?: ReactNode;
  dividerLabel?: string;
  id?: string;
  className?: string;
}
/**
 * Brand-consistent sign-in surface. Mortar renders the form; the consumer's auth
 * SDK supplies provider redirects and the email-link request through callbacks.
 */
export function SignInPanel({
  title,
  description,
  logo,
  providers = [],
  email,
  footer,
  dividerLabel = "or",
  headingLevel = 1,
  aside,
  id,
  className,
}: SignInPanelProps) {
  const [value, setValue] = useState("");
  const headingId = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (email?.status !== "submitting") email?.onSubmit(value);
  };
  const success = email?.status === "success";
  const panel = (
    <section
      id={aside ? undefined : id}
      {...componentRoot("SignInPanel", !aside)}
      className={cx("m-sign-in", !aside && className)}
      aria-labelledby={headingId}
    >
      <AuthHeader
        titleClassName="m-sign-in-title"
        logo={logo}
        title={title}
        description={description}
        headingLevel={headingLevel}
        headingId={headingId}
      />
      {providers.length > 0 && <ProviderButtons providers={providers} />}
      {providers.length > 0 && email && (
        <Divider label={dividerLabel} soft spacing="none" />
      )}
      {email && (
        <form onSubmit={submit} aria-busy={email.status === "submitting"}>
          <Input
            label={email.label || "Email address"}
            type="email"
            autoComplete="email"
            placeholder={email.placeholder}
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            error={email.status === "error" ? email.message : undefined}
            disabled={email.status === "submitting"}
          />
          {/* Always mounted, so the confirmation is announced when it appears. */}
          <p role="status" className={success ? undefined : "m-sr-only"}>
            {success
              ? email.message || "Check your inbox for a sign-in link."
              : ""}
          </p>
          <Button type="submit" loading={email.status === "submitting"}>
            {email.submitLabel || "Email me a sign-in link"}
          </Button>
        </form>
      )}
      {footer && <footer>{footer}</footer>}
    </section>
  );
  return aside ? (
    <div
      id={id}
      {...componentRoot("SignInPanel")}
      className={cx("m-sign-in-split", className)}
    >
      {panel}
      <div className="m-sign-in-aside">{aside}</div>
    </div>
  ) : (
    panel
  );
}
