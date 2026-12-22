import { KitLink } from "../src/navigation.js";
import { Suspense, lazy, useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ThemeProvider,
  AppearanceControl,
  Select,
  SegmentedControl,
  Button,
  Card,
  Table,
  Text,
  Stack,
  PageHeading,
  DocsShell,
  CodeBlock,
  Badge,
  PagerLinks,
  SearchTrigger,
  SearchDialog,
} from "../src/index.js";
import catalog from "../catalog.json";
import { templates } from "./templates.js";
import {
  CategoryPage,
  ExamplePanel,
  Overview,
  PreviewRoot,
  categoryHref,
  findCategory,
  homeHref,
  kits,
  locate,
  ordered,
  url,
} from "./explorer.js";
import "./styles.css";
const BrandBuilder = lazy(() =>
  import("./brand-builder.js").then((m) => ({ default: m.BrandBuilder })),
);
const EmailPreview = lazy(() =>
  import("./email-preview.js").then((m) => ({ default: m.EmailPreview })),
);
// Test fixture, not in the navigation: Lucide icons in every icon slot.
const LucideIcons = lazy(() =>
  import("./lucide-icons.js").then((m) => ({ default: m.LucideIcons })),
);
// Not in the preview toolbar: an extra row there moves every preview. Try
// them in the brand builder, or with ?shape=, ?surface=, ?headings= and
// ?scale= on any page.
const SHAPE_OPTIONS = ["soft", "square", "crisp", "round", "pill"] as const;
const SURFACE_OPTIONS = ["bordered", "raised", "flat", "glass"] as const;
const HEADING_OPTIONS = ["default", "light", "bold"] as const;
const SCALE_OPTIONS = ["small", "default", "large"] as const;
/** A URL value if it is one of the options, else the default. */
function pick<T extends string>(
  value: string | null,
  options: readonly T[],
  fallback: T,
): T {
  return (options as readonly string[]).includes(value ?? "")
    ? (value as T)
    : fallback;
}
const TOOLS = {
  brand: { label: "Brand builder", Page: BrandBuilder },
  email: { label: "Email preview", Page: EmailPreview },
} as const;
type Tool = keyof typeof TOOLS;
function Playground({
  params,
  navigate,
}: {
  params: URLSearchParams;
  navigate: (href: string) => void | false;
}) {
  const component = params.get("component");
  const page = params.get("page") ?? "";
  const tool = page in TOOLS ? (page as Tool) : null;
  const category = findCategory(params.get("category"));
  const kitId = kits.some((k) => k.id === params.get("kit"))
    ? params.get("kit")
    : null;
  const entry = component
    ? catalog.components.find((c) => c.export === component)
    : undefined;
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const needle = search.toLowerCase();
  const matches = catalog.components.filter((c) =>
    `${c.name} ${c.kitId} ${locate(c.export)?.category.title ?? ""}`
      .toLowerCase()
      .includes(needle),
  );
  const surface = pick(params.get("surface"), SURFACE_OPTIONS, "bordered");
  const contentWidth = params.get("width") === "full" ? "full" : "centered";
  const allComponents = catalog.components
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));
  const navigation = [
    {
      label: "",
      items: [
        {
          label: "Library",
          href: homeHref(),
          current: !component && !category && !kitId && !tool,
        },
        {
          label: "Docs",
          href: url("page", "brand"),
          children: [
            ...(Object.keys(TOOLS) as Tool[]).map((id) => ({
              label: TOOLS[id].label,
              href: url("page", id),
              current: tool === id,
            })),
            ...templates.map((template) => ({
              label: template.title,
              href: url("recipe", template.id),
              current: false,
            })),
          ],
        },
      ],
    },
    {
      label: `Components ${allComponents.length}`,
      items: allComponents.map((c) => ({
        label: c.name,
        href: url("component", c.export),
        current: c.export === component,
      })),
    },
  ];
  const place = component ? locate(component) : undefined;
  const index = place ? ordered.indexOf(place) : -1;
  const pager = (offset: number) => {
    const item = index >= 0 ? ordered[index + offset] : undefined;
    return item
      ? { label: item.name, href: url("component", item.name) }
      : undefined;
  };
  let content;
  if (tool) {
    const { label, Page } = TOOLS[tool];
    content = (
      <Suspense
        fallback={
          <p role="status" aria-label={`Loading ${label.toLowerCase()}`}>
            Loading {label.toLowerCase()}…
          </p>
        }
      >
        <Page />
      </Suspense>
    );
  } else if (component) {
    content = (
      <>
        <PageHeading
          title={entry?.name || "Component not found"}
          description={
            entry?.description || "Choose a component from the catalogue."
          }
          breadcrumbs={
            place
              ? [
                  { label: "Components", href: homeHref() },
                  { label: place.kit.title, href: url("kit", place.kit.id) },
                  {
                    label: place.category.title,
                    href: categoryHref(place.kit, place.category),
                  },
                  { label: place.name },
                ]
              : undefined
          }
          actions={
            entry && place ? <Badge>{place.kit.title}</Badge> : undefined
          }
        />
        {entry ? (
          <ExamplePanel
            entry={entry}
            view={params.get("view") === "code" ? "code" : "preview"}
            onViewChange={(view) => navigate(url("view", view))}
            toolbar={
              <section
                className="pg-example-toolbar"
                aria-label="Preview settings"
              >
                <Select
                  label="Brand"
                  value={params.get("brand") || "neutral"}
                  options={[
                    { value: "neutral", label: "Neutral" },
                    { value: "green", label: "Green" },
                  ]}
                  onChange={(e) => navigate(url("brand", e.target.value))}
                />
                <Select
                  label="Density"
                  value={params.get("density") || "comfortable"}
                  options={[
                    { value: "compact", label: "Compact" },
                    { value: "comfortable", label: "Comfortable" },
                    { value: "spacious", label: "Spacious" },
                  ]}
                  onChange={(e) => navigate(url("density", e.target.value))}
                />
                <Select
                  label="Surface"
                  value={params.get("surface") || "bordered"}
                  options={[
                    { value: "bordered", label: "Bordered" },
                    { value: "raised", label: "Raised" },
                    { value: "flat", label: "Flat" },
                    { value: "glass", label: "Glass" },
                  ]}
                  onChange={(e) => navigate(url("surface", e.target.value))}
                />
                <Select
                  label="Example state"
                  value={params.get("state") || "default"}
                  options={[
                    { value: "default", label: "Default" },
                    ...entry.testing.states.map((state) => ({
                      value: state,
                      label: state,
                    })),
                  ]}
                  onChange={(e) => navigate(url("state", e.target.value))}
                />
              </section>
            }
          >
            <PreviewRoot
              name={entry.export}
              stateKey={params.get("state") || "default"}
            />
          </ExamplePanel>
        ) : (
          <PreviewRoot name={component} />
        )}
        {entry && (
          <Stack gap="lg">
            <Card as="section" title="Installation & Import">
              <CodeBlock
                label="Import"
                code={`import { ${entry.export} } from "@tonycodes-ui/mortar";`}
              />
            </Card>

            <Card as="section" title="Props" padding="none">
              <Table
                caption={`${entry.name} props`}
                columns={[
                  { key: "prop", label: "Prop" },
                  { key: "description", label: "Description / Type" },
                ]}
                rows={Object.entries(entry.contract.props).map(
                  ([propName, propDesc]) => ({
                    prop: <code>{propName}</code>,
                    description: String(propDesc),
                  }),
                )}
              />
            </Card>

            <div className="pg-docs-notes">
              <Card as="section" title="Usage">
                <Text color="secondary">{entry.contract.usage}</Text>
              </Card>
              <Card as="section" title="Accessibility">
                <Text color="secondary">{entry.contract.accessibility}</Text>
              </Card>
            </div>
          </Stack>
        )}
        {place && <PagerLinks previous={pager(-1)} next={pager(1)} />}
      </>
    );
  } else if (category) {
    content = <CategoryPage kit={category.kit} category={category.category} />;
  } else {
    content = (
      <Overview kitId={kitId} surface={surface} onNavigate={navigate} />
    );
  }
  const searchGroups = [
    {
      label: "Components",
      items: matches.slice(0, 24).map((c) => ({
        id: c.export,
        label: c.name,
        description: c.description,
        onSelect: () => {
          setSearchOpen(false);
          setSearch("");
          navigate(url("component", c.export));
        },
      })),
    },
  ];
  return (
    <>
      <DocsShell
        brand="Mortar"
        homeHref={homeHref()}
        layout="inset"
        contentWidth={contentWidth}
        navigationLabel="Component catalogue"
        navigation={navigation}
        sidebarSearch={
          <SearchTrigger
            label="Search…"
            onOpen={() => setSearchOpen(true)}
            icon={
              <svg
                width="13"
                height="13"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" />
              </svg>
            }
          />
        }
        actions={
          <Stack direction="row" gap="sm" align="center" wrap>
            <SegmentedControl
              label="Content width"
              value={contentWidth}
              options={[
                { value: "centered", label: "Centered" },
                { value: "full", label: "Full" },
              ]}
              onChange={(value) => navigate(url("width", value))}
            />
            <AppearanceControl />
            <Button
              variant="secondary"
              onClick={() => navigate(url("page", "brand"))}
            >
              Brand Builder
            </Button>
          </Stack>
        }
      >
        <div className="m-stack pg-crumbs">{content}</div>
      </DocsShell>
      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        query={search}
        onQueryChange={setSearch}
        groups={searchGroups}
      />
    </>
  );
}
function EmbedPreview({
  component,
  stateKey,
}: {
  component: string;
  stateKey?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el || window.parent === window) return;
    const send = () => {
      const height = Math.ceil(el.getBoundingClientRect().height);
      window.parent.postMessage(
        { type: "mortar-embed-resize", component, height },
        "*",
      );
    };
    send();
    const ro = new ResizeObserver(send);
    ro.observe(el);
    return () => ro.disconnect();
  }, [component]);
  return (
    <div
      ref={hostRef}
      style={{
        padding: 20,
        minHeight: 80,
        background: "transparent",
      }}
    >
      <PreviewRoot name={component} stateKey={stateKey} />
    </div>
  );
}

function PlaygroundApp() {
  const [query, setQuery] = useState(location.search);
  const [embedAppearance, setEmbedAppearance] = useState<
    "light" | "dark" | "system" | null
  >(null);
  const [embedSurface, setEmbedSurface] = useState<
    (typeof SURFACE_OPTIONS)[number] | null
  >(null);
  const params = new URLSearchParams(query);
  const isEmbed = params.get("embed") === "1";
  const Template = templates.find(
    (template) => template.id === params.get("recipe"),
  )?.Component;
  useEffect(() => {
    const sync = () => setQuery(location.search);
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => {
    if (!isEmbed) return;
    const onMsg = (e: MessageEvent) => {
      if (!e.data || e.data.type !== "mortar-embed-theme") return;
      if (
        e.data.appearance === "light" ||
        e.data.appearance === "dark" ||
        e.data.appearance === "system"
      )
        setEmbedAppearance(e.data.appearance);
      if ((SURFACE_OPTIONS as readonly string[]).includes(e.data.surface))
        setEmbedSurface(e.data.surface);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [isEmbed]);
  const navigate = (href: string): void | false => {
    const destination = new URL(href, location.href);
    if (
      destination.origin !== location.origin ||
      destination.pathname !== location.pathname
    )
      return false;
    if (destination.href !== location.href)
      history.pushState(null, "", destination);
    setQuery(destination.search);
  };
  return (
    <ThemeProvider
      brand={params.get("brand") === "green" ? "green" : "neutral"}
      navigate={navigate}
      onAppearanceChange={(value) => navigate(url("theme", value))}
      appearance={
        embedAppearance ??
        (params.get("theme") === "system"
          ? "system"
          : params.get("theme") === "light"
            ? "light"
            : "dark")
      }
      density={
        params.get("density") === "compact"
          ? "compact"
          : params.get("density") === "spacious"
            ? "spacious"
            : "comfortable"
      }
      shape={pick(params.get("shape"), SHAPE_OPTIONS, "soft")}
      surface={
        embedSurface ?? pick(params.get("surface"), SURFACE_OPTIONS, "bordered")
      }
      headings={pick(params.get("headings"), HEADING_OPTIONS, "default")}
      scale={pick(params.get("scale"), SCALE_OPTIONS, "default")}
    >
      {isEmbed && params.get("component") ? (
        <EmbedPreview
          component={params.get("component")!}
          stateKey={params.get("state") || "default"}
        />
      ) : params.get("fixture") === "lucide-icons" ? (
        <Suspense fallback={null}>
          <LucideIcons />
        </Suspense>
      ) : Template ? (
        <Suspense
          fallback={
            <p role="status" className="m-sr-only">
              Loading page…
            </p>
          }
        >
          <Template />
        </Suspense>
      ) : (
        <Playground params={params} navigate={navigate} />
      )}
    </ThemeProvider>
  );
}
createRoot(document.getElementById("root")!).render(<PlaygroundApp />);
