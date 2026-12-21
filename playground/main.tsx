import { KitLink } from "../src/navigation.js";
import { Suspense, lazy, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ThemeProvider,
  Select,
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
  const theme = params.get("theme") || "dark";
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
          <div className="pg-docs-sections">
            <section className="pg-docs-card" aria-label="Import">
              <h2 className="pg-docs-h2">Installation &amp; Import</h2>
              <CodeBlock
                label="Import"
                code={`import { ${entry.export} } from "@tonycodes-ui/mortar";`}
              />
            </section>

            <section className="pg-docs-card" aria-label="API Props">
              <h2 className="pg-docs-h2">Props</h2>
              <div className="pg-props-wrap">
                <table className="pg-props-table">
                  <thead>
                    <tr>
                      <th>Prop</th>
                      <th>Description / Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(entry.contract.props).map(
                      ([propName, propDesc]) => (
                        <tr key={propName}>
                          <td>
                            <code className="pg-prop-name">{propName}</code>
                          </td>
                          <td>
                            <span className="pg-prop-desc">
                              {String(propDesc)}
                            </span>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="pg-docs-notes">
              <section className="pg-docs-card" aria-label="Usage">
                <h2 className="pg-docs-h2">Usage</h2>
                <p className="pg-docs-prose">{entry.contract.usage}</p>
              </section>
              <section className="pg-docs-card" aria-label="Accessibility">
                <h2 className="pg-docs-h2">Accessibility</h2>
                <p className="pg-docs-prose">{entry.contract.accessibility}</p>
              </section>
            </div>
          </div>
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
          <div className="pg-top-actions">
            <div
              className="pg-theme-toggle"
              role="group"
              aria-label="Content width"
            >
              <button
                type="button"
                className="pg-theme-btn"
                data-active={contentWidth === "centered" ? "true" : undefined}
                aria-label="Centered width"
                title="Centered width"
                onClick={() => navigate(url("width", "centered"))}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  aria-hidden="true"
                >
                  <path d="M2 3v8M12 3v8M4.5 5h5M4.5 9h5" />
                </svg>
              </button>
              <button
                type="button"
                className="pg-theme-btn"
                data-active={contentWidth === "full" ? "true" : undefined}
                aria-label="Full width"
                title="Full width"
                onClick={() => navigate(url("width", "full"))}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  aria-hidden="true"
                >
                  <path d="M1.5 3v8M12.5 3v8M3.5 7h7" />
                </svg>
              </button>
            </div>
            <div
              className="pg-theme-toggle"
              role="group"
              aria-label="Appearance"
            >
              <button
                type="button"
                className="pg-theme-btn"
                data-active={theme === "light" ? "true" : undefined}
                aria-label="Light mode"
                title="Light mode"
                onClick={() => navigate(url("theme", "light"))}
              >
                ☀
              </button>
              <button
                type="button"
                className="pg-theme-btn"
                data-active={theme !== "light" ? "true" : undefined}
                aria-label="Dark mode"
                title="Dark mode"
                onClick={() => navigate(url("theme", "dark"))}
              >
                ☾
              </button>
            </div>
            <label className="pg-top-pill">
              <span className="m-sr-only">Surface</span>
              <select
                aria-label="Surface style"
                value={surface}
                onChange={(e) => navigate(url("surface", e.target.value))}
              >
                <option value="bordered">Bordered</option>
                <option value="raised">Raised</option>
                <option value="flat">Flat</option>
                <option value="glass">Glass</option>
              </select>
            </label>
            <KitLink className="pg-top-cta" href={url("page", "brand")}>
              Brand Builder
            </KitLink>
          </div>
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
function PlaygroundApp() {
  const [query, setQuery] = useState(location.search);
  const params = new URLSearchParams(query);
  const Template = templates.find(
    (template) => template.id === params.get("recipe"),
  )?.Component;
  useEffect(() => {
    const sync = () => setQuery(location.search);
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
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
        params.get("theme") === "system"
          ? "system"
          : params.get("theme") === "light"
            ? "light"
            : "dark"
      }
      density={
        params.get("density") === "compact"
          ? "compact"
          : params.get("density") === "spacious"
            ? "spacious"
            : "comfortable"
      }
      shape={pick(params.get("shape"), SHAPE_OPTIONS, "soft")}
      surface={pick(params.get("surface"), SURFACE_OPTIONS, "bordered")}
      headings={pick(params.get("headings"), HEADING_OPTIONS, "default")}
      scale={pick(params.get("scale"), SCALE_OPTIONS, "default")}
    >
      {params.get("fixture") === "lucide-icons" ? (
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
