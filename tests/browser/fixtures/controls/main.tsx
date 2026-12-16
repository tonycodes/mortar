import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import {
  ActionLink,
  AppShell,
  Breadcrumbs,
  Button,
  Checkbox,
  CommandPalette,
  ConfirmDialog,
  Dropdown,
  Input,
  Listbox,
  MetricGroup,
  Modal,
  MenuList,
  Navbar,
  Notice,
  RadioGroup,
  SaveBar,
  SegmentedControl,
  ShoppingCart,
  SlideOver,
  StackedShell,
  Switch,
  Tabs,
  ThemeProvider,
  Toaster,
  type ToastItem,
} from "../../../../src/index.js";
import "../../../../playground/styles.css";

const scenario = new URLSearchParams(location.search).get("case");
const root = document.getElementById("root");
if (!root) throw new Error("missing fixture root");

// #78: a description that is set only in one state (here, only when on).
function ChoiceDescriptions() {
  const [on, setOn] = useState(false);
  const [checked, setChecked] = useState(false);
  return (
    <div style={{ padding: 16 }}>
      <Switch
        label="Show revoked keys"
        description={on ? "Showing all 4 keys" : ""}
        checked={on}
        onChange={(event) => setOn(event.target.checked)}
      />
      <Checkbox
        label="Include archived"
        description={checked ? "Archived rows are shown" : undefined}
        checked={checked}
        onChange={(event) => setChecked(event.target.checked)}
      />
    </div>
  );
}

// #80 and #81: long values and options at phone widths.
const ranges = [
  "Last hour",
  "Last 24 hours",
  "Last 7 days",
  "Last 30 days",
  "Year to date",
];

// #104: labeled Input adornments sit inside the text box, not against the label.
function InputAdornments() {
  const searchIcon = (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="9" cy="9" r="6" />
      <path d="M14 14l3.5 3.5" />
    </svg>
  );
  return (
    <div style={{ padding: 16, maxWidth: 360 }}>
      <Input
        label="Search restaurants"
        type="search"
        leadingIcon={searchIcon}
        defaultValue="Noodle"
      />
      <Input label="Tax rate" type="number" suffix="%" defaultValue="8.5" />
    </div>
  );
}

function NarrowLayouts() {
  const [range, setRange] = useState(ranges[4]);
  return (
    <div style={{ padding: 16 }}>
      <MetricGroup
        label="Gateway"
        items={[
          { label: "Status", value: "Operational" },
          { label: "Uptime", value: "99.98%" },
          { label: "Region", value: "Frankfurt-Central-Two" },
        ]}
      />
      <MetricGroup
        label="Short"
        items={[
          { label: "Requests", value: "1.42M" },
          { label: "Latency", value: "184ms" },
        ]}
      />
      <SegmentedControl
        label="Range"
        value={range}
        onChange={setRange}
        options={ranges.map((value) => ({ value, label: value }))}
      />
    </div>
  );
}

function Overlays() {
  const [open, setOpen] = useState(false);
  const [owner, setOwner] = useState<string | null>(null);
  return (
    <>
      <Dropdown
        label="Actions"
        items={[{ label: "Edit" }, { label: "Copy" }]}
      />
      <Listbox
        label="Owner"
        value={owner}
        onChange={setOwner}
        options={[
          { value: "ana", label: "Ana" },
          { value: "tom", label: "Tom" },
        ]}
      />
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Settings">
        <p>Dialog content</p>
      </Modal>
    </>
  );
}

function ContainedModalCase() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Customise item</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Customise"
        portal="contained"
      >
        <p>Widget-local options</p>
        <Button onClick={() => setOpen(false)}>Save</Button>
      </Modal>
    </>
  );
}

/** A top bar with a locations menu, segmented sections, a search after the brand and a Browse panel. */
function TopBarMenusCase() {
  return (
    <ThemeProvider appearance="light">
      <StackedShell
        brand="Kitchen"
        brandMenu={{
          label: "Switch location",
          header: "Locations",
          items: [
            {
              label: "Kitchen",
              href: "#kitchen",
              description: "kitchen · live",
            },
            {
              label: "Harbour",
              href: "#harbour",
              description: "harbour · not live yet",
            },
            { label: "Add a location", href: "#new", section: "" },
          ],
        }}
        search={{
          label: "Jump to a page",
          onOpen: () => {},
          display: "bar",
          align: "start",
        }}
        navigation={[]}
        sections={{
          label: "Sections",
          variant: "segmented",
          items: [
            { label: "Operate", href: "#operate", current: true },
            { label: "Storefront", href: "#storefront" },
            { label: "Setup", href: "#setup" },
          ],
        }}
        tabs={{
          label: "Operate pages",
          items: [
            { label: "Orders", href: "#orders", current: true },
            { label: "Customers", href: "#customers" },
          ],
        }}
        browse={{
          label: "Browse",
          icon: dot,
          sections: [
            {
              label: "Operate",
              items: [
                {
                  label: "Orders",
                  href: "#orders",
                  description: "Live and past orders",
                  current: true,
                },
                {
                  label: "Customers",
                  href: "#customers",
                  description: "Profiles and order history",
                },
              ],
            },
            {
              label: "Storefront",
              items: [
                {
                  label: "Menu",
                  href: "#menu",
                  description: "Items, options and prices",
                },
              ],
            },
            {
              label: "Setup",
              items: [
                {
                  label: "Settings",
                  href: "#settings",
                  description: "Store details and layout",
                },
              ],
            },
          ],
        }}
        actions={
          <ActionLink
            label="Go live"
            href="#go-live"
            variant="accent"
            icon={dot}
            count={2}
          />
        }
      >
        <p>Body</p>
      </StackedShell>
    </ThemeProvider>
  );
}

function TopBarToolsCase({ display }: { display: "icon" | "bar" }) {
  const [searches, setSearches] = useState(0);
  return (
    <ThemeProvider appearance="light">
      <StackedShell
        brand="Kitchen"
        context={
          <Breadcrumbs
            items={[
              { label: "Operate", href: "#operate" },
              { label: "Orders" },
            ]}
          />
        }
        search={{
          label: display === "bar" ? "Jump to a page" : "Search",
          onOpen: () => setSearches((n) => n + 1),
          display,
        }}
        navigation={[
          {
            label: "Orders",
            href: "#orders",
            current: true,
            count: 3,
            countTone: "danger",
          },
          {
            label: "More",
            items: [
              { label: "Hours", href: "#hours", section: "Storefront" },
              { label: "Receipts", href: "#receipts", section: "Storefront" },
              { label: "Settings", href: "#settings", section: "Setup" },
              { label: "Billing", href: "#billing", section: "Setup" },
            ],
          },
        ]}
        sections={{
          label: "Sections",
          items: [
            { label: "Operate", href: "#operate", current: true },
            { label: "Storefront", href: "#storefront" },
          ],
        }}
        tabs={{
          label: "Operate pages",
          items: [
            { label: "Orders", href: "#orders", current: true },
            { label: "Customers", href: "#customers" },
          ],
        }}
        actions={
          <>
            <Dropdown
              label="Browse"
              columns
              items={[
                { label: "Orders", href: "#orders", section: "Operate" },
                { label: "Customers", href: "#customers", section: "Operate" },
                { label: "Menu", href: "#menu", section: "Storefront" },
                { label: "Settings", href: "#settings", section: "Setup" },
              ]}
            />
            <ActionLink
              label="Go live"
              href="#go-live"
              variant="accent"
              icon={<span>★</span>}
              count={2}
            />
          </>
        }
      >
        <p>
          Searches: <output aria-label="Searches">{searches}</output>
        </p>
      </StackedShell>
    </ThemeProvider>
  );
}

function AppShellPanelCase({ logo }: { logo?: ReactNode } = {}) {
  return (
    <ThemeProvider appearance="light">
      <AppShell
        brand="Kitchen"
        logo={logo}
        sidebar="panel"
        label="Workspace navigation"
        menuLabel="Open navigation"
        navigation={[]}
        sections={[
          {
            label: "Launch",
            icon: <span>L</span>,
            description: "2 steps before customers can order",
            items: [
              {
                label: "Go live",
                href: "#go-live",
                description: "Finish the last setup steps",
                count: 2,
                countTone: "accent",
              },
            ],
            content: <p>Checklist</p>,
          },
          {
            label: "Operate",
            icon: <span>O</span>,
            description: "Run today's service",
            items: [
              {
                label: "Orders",
                href: "#orders",
                description: "Live and past orders",
                current: true,
                count: 3,
                countTone: "danger",
              },
              {
                label: "Customers",
                href: "#customers",
                description: "Profiles and order history",
              },
            ],
          },
          {
            label: "Storefront",
            icon: <span>S</span>,
            description: "What customers see and order",
            items: [
              {
                label: "Menu",
                href: "#menu",
                description: "Items, options and prices",
              },
            ],
          },
        ]}
        railFooter={<button type="button">Theme</button>}
        footer={<a href="#public">View public page</a>}
      >
        <p>Body</p>
      </AppShell>
    </ThemeProvider>
  );
}

function AppShellPinsCase() {
  const [pinned, setPinned] = useState(["#orders", "#menu"]);
  return (
    <ThemeProvider appearance="light">
      <AppShell
        brand="Kitchen"
        menuLabel="Open navigation"
        navigation={[]}
        sections={[
          {
            label: "Operate",
            items: [
              { label: "Orders", href: "#orders", current: true },
              { label: "Customers", href: "#customers" },
            ],
          },
          {
            label: "Storefront",
            items: [
              { label: "Menu", href: "#menu" },
              { label: "Hours", href: "#hours" },
            ],
          },
        ]}
        pins={{ pinned, onChange: setPinned }}
        filter={{}}
      >
        <p>
          Pinned: <output aria-label="Pinned pages">{pinned.join(",")}</output>
        </p>
      </AppShell>
    </ThemeProvider>
  );
}

/** A plain glyph for icon slots, so link text is only the label (and count). */
const dot = (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="12" r="7" />
  </svg>
);

function AppShellTabBarCase({ short }: { short: boolean }) {
  return (
    <ThemeProvider appearance="light">
      <AppShell
        brand="Kitchen"
        label="Workspace navigation"
        menuLabel="Open navigation"
        title="Orders"
        navigation={[]}
        sections={[
          {
            label: "Operate",
            items: [
              { label: "Orders", href: "#orders", current: true },
              { label: "Customers", href: "#customers" },
            ],
          },
          {
            label: "Storefront",
            items: [
              { label: "Menu", href: "#menu" },
              { label: "Hours", href: "#hours" },
            ],
          },
        ]}
        tabBar={{
          items: [
            {
              label: "Orders",
              href: "#orders",
              icon: dot,
              current: true,
              count: 3,
              countTone: "danger",
            },
            { label: "Menu", href: "#menu", icon: dot },
            {
              label: "Go live",
              href: "#go-live",
              icon: dot,
              count: 2,
              countTone: "accent",
            },
            { label: "Analytics", href: "#analytics", icon: dot },
          ],
        }}
      >
        {short ? (
          <p>Short page</p>
        ) : (
          Array.from({ length: 40 }, (_, index) => (
            <p key={index}>Row {index + 1}</p>
          ))
        )}
      </AppShell>
    </ThemeProvider>
  );
}

function RadioCardsCase() {
  const [value, setValue] = useState("grouped");
  const picture = (width: number) => (
    <svg viewBox="0 0 160 100">
      <rect width="160" height="100" fill="var(--m-sunken)" />
      <rect width={width} height="100" fill="var(--m-line-strong)" />
    </svg>
  );
  return (
    <ThemeProvider appearance="light">
      <div style={{ maxWidth: 720, padding: 24 }}>
        <RadioGroup
          label="Navigation layout"
          name="layout"
          layout="grid"
          value={value}
          onChange={setValue}
          options={[
            {
              value: "classic",
              label: "Classic",
              badge: "Current",
              description: "One flat list of links.",
              meta: "Best for: no change",
              media: picture(48),
            },
            {
              value: "grouped",
              label: "Grouped",
              badge: "Recommended",
              badgeTone: "accent",
              description:
                "Links sorted into groups, with setup progress at the top, so this description runs over several lines.",
              meta: "Best for: most stores",
              media: picture(40),
            },
            {
              value: "rail",
              label: "Slim rail",
              description: "Icons only.",
              meta: "Best for: laptops",
              media: picture(14),
            },
          ]}
        />
      </div>
    </ThemeProvider>
  );
}

// A ⌘K palette kept inside the widget; the consumer filters, as documented.
function ContainedPaletteCase() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState("nothing");
  const pages = ["Orders", "Menu", "Hours"].filter((page) =>
    page.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <Button onClick={() => setOpen(true)}>Search pages</Button>
      <output aria-label="Chosen page">{chosen}</output>
      <CommandPalette
        open={open}
        onClose={() => setOpen(false)}
        query={query}
        onQueryChange={setQuery}
        label="Jump to a page"
        portal="contained"
        groups={[
          {
            label: "Pages",
            items: pages.map((page) => ({
              id: page,
              label: page,
              onSelect: () => setChosen(page),
            })),
          },
        ]}
      />
    </>
  );
}

// A bottom sheet with a confirmation over it, both kept inside the widget.
function ContainedSheetCase({ size }: { size: "lg" | "full" }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>View basket</Button>
      <output aria-label="Basket state">{cleared ? "cleared" : "full"}</output>
      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title="Your order"
        description="Bella Napoli, Leeds"
        closeLabel="Close order"
        side="bottom"
        size={size}
        portal="contained"
        header={<p data-testid="sheet-header">Collection in 20 minutes</p>}
        actions={<Button onClick={() => setOpen(false)}>Checkout</Button>}
      >
        <Button variant="secondary" onClick={() => setConfirming(true)}>
          Clear basket
        </Button>
      </SlideOver>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setCleared(true);
          setConfirming(false);
        }}
        title="Clear your basket?"
        description="This removes every item."
        confirmLabel="Clear"
        portal="contained"
      />
    </>
  );
}

// padding="none": the app's own two panes, each scrolling on its own, with a
// search field on the title row.
function PanesSheetCase() {
  const [open, setOpen] = useState(false);
  const pane = (name: string) => (
    <div
      data-testid={name}
      style={{ flex: 1, minWidth: 0, overflowY: "auto", padding: 12 }}
    >
      {Array.from({ length: 40 }, (_, i) => (
        <p key={i}>
          {name} row {i + 1}
        </p>
      ))}
    </div>
  );
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open menu</Button>
      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title="Bella Napoli"
        side="bottom"
        size="full"
        padding="none"
        closeVariant="labelled"
        closeLabel="Close"
        portal="contained"
        headerActions={
          <input
            type="search"
            aria-label="Search the menu"
            style={{ width: 160 }}
          />
        }
        header={<p data-testid="sheet-header">Collection in 20 minutes</p>}
      >
        <div
          data-testid="panes"
          style={{ display: "flex", flex: 1, minHeight: 0 }}
        >
          {pane("menu")}
          {pane("order")}
        </div>
      </SlideOver>
    </>
  );
}

// Slide in and out, and say when the slide-out has finished, both in a
// contained widget and on the page.
function MotionSheetCase({ portal }: { portal: "contained" | "document" }) {
  const [open, setOpen] = useState(false);
  const [after, setAfter] = useState(0);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open {portal} sheet</Button>
      <output aria-label={`${portal} after close`}>{after}</output>
      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        onAfterClose={() => setAfter((n) => n + 1)}
        title={`Ordering (${portal})`}
        description="Bella Napoli, Leeds"
        descriptionPlacement="inline"
        side="bottom"
        size="full"
        portal={portal}
        headerActions={
          <input type="search" aria-label="Search" style={{ width: 120 }} />
        }
      >
        <p>Menu</p>
      </SlideOver>
    </>
  );
}

const columnGroups = [
  {
    label: "Pizza",
    items: ["Margherita", "Marinara", "Diavola", "Capricciosa"].map((name) => ({
      id: name,
      name,
      price: "£10.00",
    })),
  },
];

// #160: a string title stays the accessible name; a node title still names the
// dialog; description (the subtitle) is visible and aria-describedby.
function ModalDescriptionCase() {
  const [which, setWhich] = useState<"string" | "rich" | "contained" | null>(
    null,
  );
  const close = () => setWhich(null);
  return (
    <div style={{ padding: 16 }}>
      <Button onClick={() => setWhich("string")}>Open string title</Button>
      <Button onClick={() => setWhich("rich")}>Open described dialog</Button>
      <ThemeProvider scope="container" appearance="light">
        <Button onClick={() => setWhich("contained")}>
          Open contained dialog
        </Button>
        <Modal
          open={which === "contained"}
          onClose={close}
          portal="contained"
          title={
            <>
              Widget <span>options</span>
            </>
          }
          description="Saved with this item."
        >
          <p>Contained body</p>
        </Modal>
      </ThemeProvider>
      <Modal open={which === "string"} onClose={close} title="Create project">
        <p>String title, no description.</p>
      </Modal>
      <Modal
        open={which === "rich"}
        onClose={close}
        title={
          <>
            <span>Rename</span> <span>Draft</span>
          </>
        }
        description={
          <>
            Choose a new name before continuing.{" "}
            <strong>It is shown on the project.</strong>
          </>
        }
      >
        <p>Rich title body</p>
      </Modal>
    </div>
  );
}

function Loading() {
  const [loading, setLoading] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <Button
        type="submit"
        loading={loading}
        onClick={() => {
          setCount((n) => n + 1);
          setLoading(true);
        }}
      >
        Save
      </Button>
      <output aria-label="Saves">{count}</output>
    </form>
  );
}

function ToasterCase() {
  const [items, setItems] = useState<ToastItem[]>([
    { id: "a", title: "First toast" },
    { id: "b", title: "Second toast" },
  ]);
  const add = (item: ToastItem) => setItems((list) => [...list, item]);
  return (
    <>
      <Button onClick={() => add({ id: "c", title: "Copied URL" })}>
        Add polite
      </Button>
      <Button
        onClick={() =>
          add({ id: "d", title: "Payment failed", tone: "danger" })
        }
      >
        Add danger
      </Button>
      <Toaster
        items={items}
        onDismiss={(id) => setItems((list) => list.filter((t) => t.id !== id))}
      />
    </>
  );
}

// #178: an app-owned queue driven from the test through window.__toaster, so a
// test can add, replace and remove toasts while the page's clock is paused.
function TimedToasterCase() {
  const [items, setItems] = useState<ToastItem[]>([]);
  // False makes an app that ignores onDismiss.
  const removes = useRef(true);
  const dismissed = useRef<string[]>([]);
  useEffect(() => {
    Object.assign(window, {
      __toaster: {
        dismissed: dismissed.current,
        add: (...added: ToastItem[]) => setItems((list) => [...list, ...added]),
        set: (next: ToastItem[]) => setItems(next),
        remove: (id: string) =>
          setItems((list) => list.filter((t) => t.id !== id)),
        ignoreDismiss: () => {
          removes.current = false;
        },
      },
    });
  }, []);
  return (
    <>
      <Button>Outside</Button>
      <Toaster
        items={items}
        onDismiss={(id) => {
          dismissed.current.push(id);
          if (removes.current)
            setItems((list) => list.filter((t) => t.id !== id));
        }}
      />
    </>
  );
}

function NoticeCase() {
  const [shown, setShown] = useState(true);
  const [announced, setAnnounced] = useState(false);
  return (
    <>
      <Button variant="secondary">Before</Button>
      {shown && (
        <Notice title="Heads up" onDismiss={() => setShown(false)}>
          Something changed.
        </Notice>
      )}
      <Button variant="secondary">After</Button>
      <Button onClick={() => setAnnounced(true)}>Save settings</Button>
      {announced && <Notice title="Settings saved" announce />}
    </>
  );
}

function SaveBarCase() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit</Button>
      <SaveBar
        open={open}
        onSave={() => setOpen(false)}
        onDiscard={() => setOpen(false)}
      />
    </>
  );
}

function TabsCase({ value: initial }: { value: string }) {
  const [value, setValue] = useState(initial);
  return (
    <Tabs
      label="Sections"
      value={value}
      onChange={setValue}
      items={[
        { id: "one", label: "One", content: "First panel" },
        { id: "two", label: "Two", content: "Second panel" },
        { id: "three", label: "Three", content: "Third panel" },
      ]}
    />
  );
}

const warm = {
  light: {
    accent: "#e0702a",
    onAccent: "#111111",
    accentGradient: "linear-gradient(90deg, #e0702a, #f59e0b)",
  },
};

const acme = {
  light: { primary: "#1d4ed8", onPrimary: "#ffffff" },
  dark: { primary: "#93c5fd", onPrimary: "#0b1f4d" },
};

const routes: string[] = [];
function NavigationCase() {
  const [, rerender] = useState(0);
  return (
    <ThemeProvider
      navigate={(href) => {
        routes.push(href);
        rerender((n) => n + 1);
      }}
    >
      <ThemeProvider scope="container" appearance="dark">
        <ActionLink label="Next page" href="/next" />
      </ThemeProvider>
      <output aria-label="Routes">{routes.join(",")}</output>
    </ThemeProvider>
  );
}

let content: ReactNode;
switch (scenario) {
  case "container-dark":
    content = (
      <ThemeProvider scope="container" appearance="dark">
        <div style={{ padding: 16 }}>
          <Overlays />
        </div>
      </ThemeProvider>
    );
    break;
  case "container-light":
    // A light container inside a dark document.
    document.documentElement.setAttribute("data-mortar", "");
    document.documentElement.setAttribute("data-mortar-appearance", "dark");
    content = (
      <ThemeProvider scope="container" appearance="light">
        <div style={{ padding: 16 }}>
          <Overlays />
        </div>
      </ThemeProvider>
    );
    break;
  case "brand-container":
    // A runtime brand on a dark container inside a light document.
    content = (
      <ThemeProvider
        scope="container"
        appearance="dark"
        brand="acme"
        brandTokens={acme}
      >
        <div style={{ padding: 16 }}>
          <Button>Primary</Button>
          <Overlays />
        </div>
      </ThemeProvider>
    );
    break;
  case "brand-accent":
    // The review case on #64: a warm accent under dark on-accent text.
    content = (
      <ThemeProvider appearance="light" brand="warm" brandTokens={warm}>
        <div style={{ padding: 16 }}>
          <Button variant="accent">Accent action</Button>
        </div>
      </ThemeProvider>
    );
    break;
  case "narrow":
    content = <NarrowLayouts />;
    break;
  case "choice-description":
    content = <ChoiceDescriptions />;
    break;
  case "input-adornments":
    content = (
      <ThemeProvider appearance="light">
        <InputAdornments />
      </ThemeProvider>
    );
    break;
  case "brand-document":
    content = (
      <ThemeProvider appearance="light" brand="acme" brandTokens={acme}>
        <Button>Primary</Button>
        <section data-tone="inverse" aria-label="Inverse band">
          <Button>Inverse primary</Button>
        </section>
      </ThemeProvider>
    );
    break;
  case "navigation":
    content = <NavigationCase />;
    break;
  case "loading":
    content = (
      <ThemeProvider appearance="light">
        <Loading />
      </ThemeProvider>
    );
    break;
  case "toaster":
    content = (
      <ThemeProvider appearance="light">
        <ToasterCase />
      </ThemeProvider>
    );
    break;
  case "toaster-timed":
    content = (
      <ThemeProvider appearance="light">
        <TimedToasterCase />
      </ThemeProvider>
    );
    break;
  case "notice":
    content = (
      <ThemeProvider appearance="light">
        <NoticeCase />
      </ThemeProvider>
    );
    break;
  case "savebar":
    content = (
      <ThemeProvider appearance="light">
        <SaveBarCase />
      </ThemeProvider>
    );
    break;
  case "tabs-rtl":
    content = (
      <div dir="rtl">
        <TabsCase value="one" />
      </div>
    );
    break;
  case "tabs-missing":
    content = (
      <>
        <Button variant="secondary">Before tabs</Button>
        <TabsCase value="missing" />
      </>
    );
    break;
  case "hydrate": {
    // Hydrate the markup a server renders (it has no window, so a system
    // appearance is light there; tests/controls-api.test.mjs checks that).
    root.innerHTML =
      '<div data-m-component="ThemeProvider" data-mortar="" data-mortar-brand="neutral" data-mortar-density="comfortable" data-mortar-shape="soft" data-mortar-surface="bordered" data-mortar-headings="default" data-mortar-scale="default" data-mortar-appearance="light"><p>Hydrated</p><div class="m-overlay-host"><span hidden=""></span></div></div>';
    hydrateRoot(
      root,
      <ThemeProvider scope="container" initialAppearance="system">
        <p>Hydrated</p>
      </ThemeProvider>,
    );
    break;
  }
  case "modal-description":
    content = <ModalDescriptionCase />;
    break;
  case "contained-palette": {
    content = (
      <div style={{ padding: 24 }}>
        <div
          data-testid="widget"
          style={{
            width: 520,
            height: 420,
            border: "1px solid #ccc",
            position: "relative",
          }}
        >
          <ThemeProvider
            scope="container"
            appearance="light"
            className="contained-widget"
          >
            <div style={{ padding: 16 }}>
              <ContainedPaletteCase />
            </div>
          </ThemeProvider>
        </div>
        <style>{`.contained-widget{position:absolute;inset:0;overflow:hidden}`}</style>
      </div>
    );
    break;
  }
  case "contained-modal": {
    // Embedded widget on a host page: the modal must stay inside the widget
    // and leave host controls outside it usable (#101).
    content = (
      <div style={{ padding: 24 }}>
        <button type="button" id="host-action">
          Host page action
        </button>
        <div
          data-testid="widget"
          style={{
            marginTop: 16,
            width: 360,
            height: 280,
            border: "1px solid #ccc",
            position: "relative",
          }}
        >
          <ThemeProvider
            scope="container"
            appearance="light"
            className="contained-widget"
          >
            <div style={{ padding: 16 }}>
              <ContainedModalCase />
            </div>
          </ThemeProvider>
        </div>
        <style>{`.contained-widget{position:absolute;inset:0;overflow:hidden}`}</style>
      </div>
    );
    break;
  }
  case "sheet-panes": {
    content = (
      <div style={{ padding: 24 }}>
        <div
          data-testid="widget"
          style={{
            width: 800,
            height: 480,
            border: "1px solid #ccc",
            position: "relative",
          }}
        >
          <ThemeProvider
            scope="container"
            appearance="light"
            className="contained-widget"
          >
            <div style={{ padding: 16 }}>
              <PanesSheetCase />
            </div>
          </ThemeProvider>
        </div>
        <style>{`.contained-widget{position:absolute;inset:0;overflow:hidden}`}</style>
      </div>
    );
    break;
  }
  case "ordering-variants": {
    content = (
      <ThemeProvider appearance="light">
        <div data-testid="widget" style={{ width: 420, padding: 16 }}>
          <Tabs
            label="Categories"
            variant="pills"
            countTone="accent"
            controls="variant-menu"
            value="pizza"
            onChange={() => {}}
            items={[{ id: "pizza", label: "Pizza", count: 2 }]}
          />
          <div id="variant-menu" role="tabpanel" aria-label="Dishes">
            <MenuList
              label="Menu"
              density="compact"
              images="wide"
              groups={[
                {
                  label: "Pizza",
                  items: [
                    {
                      id: "margherita",
                      name: "Margherita",
                      price: "£9.50",
                      description:
                        "Tomato, fior di latte and basil on a slow-proved base.",
                      tags: [
                        { label: "Contains gluten", tone: "warning" },
                        { label: "Contains milk", tone: "warning" },
                      ],
                      note: "820 kcal",
                      quantity: 2,
                    },
                  ],
                },
              ]}
              onAdd={() => {}}
              onRemove={() => {}}
              onDetails={() => {}}
            />
          </div>
          <ShoppingCart
            label="Order"
            layout="compact"
            stepper="start"
            items={[
              {
                id: "margherita",
                name: "Margherita with a very long name that cannot fit",
                meta: "Extra basil, no olives, well done, cut in eight",
                price: "£19.00",
                quantity: 2,
              },
            ]}
            onQuantityChange={() => {}}
            onRemove={() => {}}
          />
          <SegmentedControl
            label="How you get it"
            layout="fill"
            value="collection"
            onChange={() => {}}
            options={[
              { value: "collection", label: "Collection" },
              { value: "delivery", label: "Delivery" },
            ]}
          />
          <Input
            label="Search the menu"
            labelHidden
            fieldSize="lg"
            type="search"
          />
          <Button size="xl" variant="accent" style={{ width: "100%" }}>
            <span>Checkout</span>
            <span>£24.50</span>
          </Button>
        </div>
      </ThemeProvider>
    );
    break;
  }
  case "sheet-motion": {
    content = (
      <div style={{ padding: 24 }}>
        <MotionSheetCase portal="document" />
        <div
          data-testid="widget"
          style={{
            marginTop: 16,
            width: 640,
            height: 420,
            border: "1px solid #ccc",
            position: "relative",
          }}
        >
          <ThemeProvider
            scope="container"
            appearance="light"
            className="contained-widget"
          >
            <div style={{ padding: 16 }}>
              <MotionSheetCase portal="contained" />
            </div>
          </ThemeProvider>
        </div>
        <style>{`.contained-widget{position:absolute;inset:0;overflow:hidden}`}</style>
      </div>
    );
    break;
  }
  case "menu-columns": {
    content = (
      <ThemeProvider appearance="light">
        <div data-testid="widget" style={{ width: 800, padding: 16 }}>
          <MenuList
            label="Menu"
            columns={2}
            groups={columnGroups}
            onAdd={() => {}}
          />
        </div>
      </ThemeProvider>
    );
    break;
  }
  case "contained-sheet":
  case "contained-sheet-full": {
    content = (
      <div style={{ padding: 24 }}>
        <button type="button" id="host-action">
          Host page action
        </button>
        <div
          data-testid="widget"
          style={{
            marginTop: 16,
            width: 360,
            height: 480,
            border: "1px solid #ccc",
            position: "relative",
          }}
        >
          <ThemeProvider
            scope="container"
            appearance="light"
            className="contained-widget"
          >
            <div style={{ padding: 16 }}>
              <ContainedSheetCase
                size={scenario === "contained-sheet" ? "lg" : "full"}
              />
            </div>
          </ThemeProvider>
        </div>
        <style>{`.contained-widget{position:absolute;inset:0;overflow:hidden}`}</style>
      </div>
    );
    break;
  }
  case "contained-flyout": {
    // An app whose Mortar styles apply only inside the container keeps the
    // navigation flyouts there too (ThemeProvider portal="contained").
    content = (
      <div style={{ padding: 24 }}>
        <div
          data-testid="app"
          style={{
            width: 900,
            height: 420,
            border: "1px solid #ccc",
            position: "relative",
          }}
        >
          <ThemeProvider
            scope="container"
            portal="contained"
            appearance="light"
            className="contained-widget"
          >
            <Navbar
              brand="Kitchen"
              items={[
                { label: "Orders", href: "#orders", current: true },
                {
                  label: "Storefront",
                  items: [
                    { label: "Menu", href: "#menu" },
                    { label: "Hours", href: "#hours" },
                  ],
                },
              ]}
            />
          </ThemeProvider>
        </div>
        <style>{`.contained-widget{position:absolute;inset:0;overflow:hidden}`}</style>
      </div>
    );
    break;
  }
  case "app-shell-long": {
    // More links than fit: the links scroll and the footer stays in view.
    const links = Array.from({ length: 28 }, (_, index) => ({
      label: `Page ${index + 1}`,
      href: `#page-${index + 1}`,
      current: index === 0,
    }));
    content = (
      <ThemeProvider appearance="light">
        <AppShell
          brand="Kitchen"
          workspace="kitchen"
          navigation={links.slice(0, 4)}
          sections={[{ label: "More", items: links.slice(4) }]}
          footer={<span>Signed in</span>}
          collapsible
          menuLabel="Open navigation"
        >
          <p>Body</p>
        </AppShell>
      </ThemeProvider>
    );
    break;
  }
  case "app-shell-tools": {
    // Search (Cmd/Ctrl+K), a callout, collapsible groups, toned counts and an
    // account menu that opens above its footer trigger.
    content = <AppShellToolsCase />;
    break;
  }
  case "top-bar-tools":
  case "top-bar-icon":
    // Breadcrumbs, a search field or magnifier, a More menu in labelled
    // columns, a sections row, a Browse menu in columns and a counted link.
    content = (
      <TopBarToolsCase display={scenario === "top-bar-icon" ? "icon" : "bar"} />
    );
    break;
  case "app-shell-panel":
    // A rail of sections beside the open section's links (sidebar="panel").
    content = <AppShellPanelCase />;
    break;
  case "app-shell-panel-logo":
    // An icon logo, as apps pass one (an 18px Lucide icon), on the panel's rail.
    content = (
      <AppShellPanelCase
        logo={
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M4 4l16 16M20 4 4 20" />
          </svg>
        }
      />
    );
    break;
  case "app-shell-pins":
    // Pinned links first, the rest under All tools, and a filter on "/".
    content = <AppShellPinsCase />;
    break;
  case "top-bar-menus":
    // The brand's locations menu, segmented sections, a search after the brand and Browse.
    content = <TopBarMenusCase />;
    break;
  case "app-shell-tab-bar":
  case "app-shell-tab-bar-short":
    // A phone's tab bar: four links with counts, then More for the drawer.
    content = (
      <AppShellTabBarCase short={scenario === "app-shell-tab-bar-short"} />
    );
    break;
  case "radio-cards":
    // RadioGroup cards with a picture, a tag and a foot line.
    content = <RadioCardsCase />;
    break;
  case "page-width-app":
  case "page-width-app-full":
  case "page-width-stacked": {
    // A page column set by the app's tokens, shared by both shells.
    const tokens = {
      "--m-page-width": "900px",
      "--m-page-gutter": "40px",
    } as CSSProperties;
    const body = <p>Page body</p>;
    content = (
      <ThemeProvider appearance="light">
        <div style={tokens}>
          {scenario === "page-width-stacked" ? (
            <StackedShell
              brand="Kitchen"
              navigation={[{ label: "Orders", href: "#orders", current: true }]}
            >
              {body}
            </StackedShell>
          ) : (
            <AppShell
              brand="Kitchen"
              navigation={[{ label: "Orders", href: "#orders", current: true }]}
              width={scenario === "page-width-app" ? "lg" : undefined}
            >
              {body}
            </AppShell>
          )}
        </div>
      </ThemeProvider>
    );
    break;
  }
  default:
    content = <p>Unknown case</p>;
}
if (scenario !== "hydrate") createRoot(root).render(content);

function AppShellToolsCase() {
  const [searches, setSearches] = useState(0);
  const [rail, setRail] = useState(false);
  const [account, setAccount] = useState("");
  return (
    <ThemeProvider appearance="light">
      <AppShell
        brand="Kitchen"
        workspace="kitchen"
        brandMenu={{
          label: "Switch location",
          header: "Locations",
          items: [
            { label: "Kitchen", description: "kitchen", href: "#kitchen" },
            {
              label: "Kitchen West",
              description: "kitchen-west",
              href: "#kitchen-west",
            },
            { label: "Add a location", href: "#add-location" },
          ],
        }}
        navigation={[
          {
            label: "Orders",
            href: "#orders",
            current: true,
            count: 3,
            countTone: "danger",
          },
        ]}
        sections={[
          {
            label: "Storefront",
            items: [
              { label: "Menu", href: "#menu" },
              { label: "Hours", href: "#hours" },
            ],
          },
          {
            label: "Setup",
            items: [{ label: "Settings", href: "#settings" }],
          },
        ]}
        collapsibleSections
        search={{ label: "Search", onOpen: () => setSearches((n) => n + 1) }}
        callout={<p className="tools-callout">Go live · 3 of 5 done</p>}
        collapsible
        collapsed={rail}
        onCollapsedChange={setRail}
        footer={
          <Dropdown
            label="Account"
            side="top"
            align="start"
            trigger={<span>Owner</span>}
            items={[
              { label: "Help & Docs", onSelect: () => setAccount("help") },
              { label: "Sign out", onSelect: () => setAccount("signed out") },
            ]}
          />
        }
      >
        <output aria-label="Searches opened">{searches}</output>
        <output aria-label="Account choice">{account}</output>
      </AppShell>
    </ThemeProvider>
  );
}
