import { KitLink } from "../src/navigation.js";
import {
  Suspense,
  lazy,
  useEffect,
  useId,
  useState,
  type ComponentType,
  type LazyExoticComponent,
  type ReactNode,
} from "react";
import {
  Badge,
  CatalogGallery,
  CodeTabs,
  FilterChip,
  Notice,
  PageHeading,
  SectionHeading,
  SegmentedControl,
  Select,
  Stack,
} from "../src/index.js";
import catalog from "../catalog.json";
import taxonomy from "./taxonomy.json";
import { templates } from "./templates.js";

export type Entry = (typeof catalog.components)[number];
export type Kit = (typeof taxonomy.kits)[number];
export type Category = Kit["categories"][number];
export const kits = taxonomy.kits;
export const entries = new Map(catalog.components.map((c) => [c.export, c]));
/** Every component in taxonomy order, for previous/next links. */
export const ordered = kits.flatMap((kit) =>
  kit.categories.flatMap((category) =>
    category.components.map((name) => ({ name, kit, category })),
  ),
);

/** URL keys the brand builder (`?page=brand`) owns; other pages drop them. */
export const isBrandParam = (key: string) =>
  key === "name" ||
  key === "font" ||
  key === "font-heading" ||
  key === "brand-shape" ||
  key === "brand-surface" ||
  key === "brand-headings" ||
  key === "brand-scale" ||
  /^[ld]-[a-z-]+$/.test(key);
/** Keys that choose what the page shows; choosing one clears the others. */
const PLACES = [
  "component",
  "category",
  "kit",
  "state",
  "recipe",
  "view",
  "page",
];
function clearPlaces(next: URLSearchParams, keep?: string) {
  for (const k of PLACES) if (k !== keep) next.delete(k);
  for (const k of [...next.keys()]) if (isBrandParam(k)) next.delete(k);
}
export function url(key: string, value: string) {
  const next = new URLSearchParams(location.search);
  if (["component", "category", "kit", "recipe", "page"].includes(key))
    clearPlaces(next, key);
  next.set(key, value);
  if (key === "state" && value === "default") next.delete("state");
  if (key === "view" && value === "preview") next.delete("view");
  if (key === "shape" && value === "soft") next.delete("shape");
  if (key === "surface" && value === "bordered") next.delete("surface");
  if ((key === "headings" || key === "scale") && value === "default")
    next.delete(key);
  return `?${next}`;
}
/** Overview link that keeps appearance, brand, density, shape and surface. */
export function homeHref() {
  const next = new URLSearchParams(location.search);
  clearPlaces(next);
  return `?${next}`;
}
export const categoryHref = (kit: Kit, category: Category) =>
  url("category", `${kit.id}/${category.id}`);
export function locate(name: string) {
  return ordered.find((item) => item.name === name);
}
export function findCategory(path: string | null) {
  const [kitId, categoryId] = (path || "").split("/");
  const kit = kits.find((k) => k.id === kitId);
  const category = kit?.categories.find((c) => c.id === categoryId);
  return kit && category ? { kit, category } : undefined;
}

const fixtures = import.meta.glob("../previews/*Preview.tsx");
const previews = new Map<string, LazyExoticComponent<ComponentType>>();
export function previewFor(name: string) {
  const entry = entries.get(name);
  const loader = entry ? fixtures[`../${entry.preview.source}`] : undefined;
  if (!loader) return null;
  if (!previews.has(name))
    previews.set(
      name,
      lazy(loader as () => Promise<{ default: ComponentType }>),
    );
  return previews.get(name)!;
}

/**
 * The JSX one fixture case renders, extracted at build time from the fixture's
 * TypeScript AST (playground/examples.mjs) and loaded on first use.
 */
export async function exampleSource(entry: Entry): Promise<string> {
  const { default: examples } = await import("virtual:mortar-examples");
  return (
    examples[entry.export] ??
    `import { ${entry.export} } from "@tonycodes-ui/mortar";`
  );
}

function ExampleCode({ entry }: { entry: Entry }) {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    exampleSource(entry).then((text) => live && setCode(text));
    return () => {
      live = false;
    };
  }, [entry]);
  return code === null ? (
    <p role="status">Loading source…</p>
  ) : (
    <CodeTabs
      filename={`${entry.export}Example.tsx`}
      tabs={[{ id: "react", label: "React", code }]}
    />
  );
}

export function PreviewRoot({
  name,
  marked = true,
  stateKey,
}: {
  name: string;
  marked?: boolean;
  stateKey?: string;
}) {
  const Preview = previewFor(name);
  return (
    <Suspense
      fallback={
        <p role="status" aria-label="Loading preview">
          Loading preview…
        </p>
      }
    >
      {Preview ? (
        <div data-mortar-preview={marked ? name : undefined}>
          <Preview key={stateKey} />
        </div>
      ) : (
        <Notice title="Unknown component" tone="danger">
          Choose a component from the catalogue.
        </Notice>
      )}
    </Suspense>
  );
}

/** Tailwind Plus style example: title bar with a Preview/Code switch above a framed canvas. */
export function ExamplePanel({
  entry,
  href,
  view: controlled,
  onViewChange,
  toolbar,
  children,
}: {
  entry: Entry;
  href?: string;
  view?: "preview" | "code";
  onViewChange?: (view: "preview" | "code") => void;
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const [local, setLocal] = useState<"preview" | "code">("preview");
  const view = controlled ?? local;
  return (
    <section className="pg-example" aria-labelledby={id}>
      <header className="pg-example-header">
        <div className="pg-example-title">
          <h2 id={id}>
            {href ? <KitLink href={href}>{entry.name}</KitLink> : entry.name}
          </h2>
          {href && <p>{entry.description}</p>}
        </div>
        <SegmentedControl
          label={`${entry.name} view`}
          value={view}
          options={[
            { value: "preview", label: "Preview" },
            { value: "code", label: "Code" },
          ]}
          onChange={(value) => {
            const next = value === "code" ? "code" : "preview";
            if (onViewChange) onViewChange(next);
            else setLocal(next);
          }}
        />
      </header>
      {toolbar}
      {view === "code" ? (
        <div className="pg-example-code">
          <ExampleCode entry={entry} />
        </div>
      ) : (
        <section
          aria-label={`${entry.name} preview`}
          className="pg-canvas rounded-b-lg border border-[var(--m-line)] p-6 min-w-0 min-h-36"
        >
          {children}
        </section>
      )}
    </section>
  );
}

export function Overview({
  kitId,
  surface,
  onNavigate,
}: {
  kitId: string | null;
  surface: string;
  onNavigate: (href: string) => void | false;
}) {
  const shown = kits.filter((k) => !kitId || k.id === kitId);
  const total = shown.reduce(
    (n, k) => n + k.categories.reduce((m, c) => m + c.components.length, 0),
    0,
  );
  const only = kitId ? shown[0] : undefined;
  const galleryItems = shown.flatMap((kit) =>
    kit.categories.map((category) => {
      const count = category.components.length;
      const previewNode =
        category.thumbnail === null ? (
          <div className="pg-thumb-list">
            {category.components.slice(0, 6).map((name) => (
              <Badge key={name}>{name}</Badge>
            ))}
          </div>
        ) : (
          <PreviewRoot name={category.thumbnail} marked={false} />
        );
      return {
        id: `${kit.id}/${category.id}`,
        title: category.title,
        description: `${count} ${count === 1 ? "component" : "components"} · ${kit.description}`,
        href: categoryHref(kit, category),
        badges: [`${count} ${count === 1 ? "item" : "items"}`],
        accentBadge: kit.title,
        preview: previewNode,
        previewScale:
          category.thumbnail === null ? ("fit" as const) : ("mini" as const),
        onSelect: () => onNavigate(categoryHref(kit, category)),
      };
    }),
  );

  return (
    <Stack gap="xl" className="pg-overview">
      <Stack gap="md">
        <PageHeading
          title={
            only
              ? only.title
              : "Modular React primitives — token-driven, zero visual drift."
          }
          description={
            only
              ? `${only.description} ${total} components.`
              : `${total} production-ready React components in ${shown.length} kits, built on shared semantic tokens.`
          }
          breadcrumbs={
            only
              ? [
                  { label: "Components", href: homeHref() },
                  { label: only.title },
                ]
              : undefined
          }
        />
        <Stack direction="row" gap="md" align="end" justify="between" wrap>
          <Stack direction="row" gap="xs" wrap>
            <FilterChip
              label={`All (${total})`}
              selected={!kitId}
              onClick={() => onNavigate(homeHref())}
            />
            {kits.map((k) => (
              <FilterChip
                key={k.id}
                label={k.title}
                selected={kitId === k.id}
                onClick={() => onNavigate(url("kit", k.id))}
              />
            ))}
          </Stack>
          <Select
            label="Surface"
            value={surface}
            options={[
              { value: "bordered", label: "Bordered" },
              { value: "raised", label: "Raised" },
              { value: "flat", label: "Flat" },
              { value: "glass", label: "Glass" },
            ]}
            onChange={(e) => onNavigate(url("surface", e.target.value))}
          />
        </Stack>
      </Stack>

      <CatalogGallery
        label={only ? `${only.title} categories` : "Component categories"}
        items={galleryItems}
      />

      {!only && (
        <Stack gap="md">
          <SectionHeading
            title="Page templates"
            description="Whole pages composed only from Mortar components."
            actions={<Badge>{templates.length} templates</Badge>}
          />
          <CatalogGallery
            label="Page templates"
            items={templates.map(
              ({ id, title, description, kind, Component }) => ({
                id,
                title,
                description,
                href: url("recipe", id),
                badges: [kind],
                preview: (
                  <Suspense fallback={null}>
                    <Component />
                  </Suspense>
                ),
                previewScale: "mini" as const,
                onSelect: () => onNavigate(url("recipe", id)),
              }),
            )}
          />
        </Stack>
      )}
    </Stack>
  );
}

export function CategoryPage({
  kit,
  category,
}: {
  kit: Kit;
  category: Category;
}) {
  return (
    <div className="pg-category">
      <PageHeading
        title={category.title}
        description={`${category.components.length} components in ${kit.title}.`}
        breadcrumbs={[
          { label: "Components", href: homeHref() },
          { label: kit.title, href: url("kit", kit.id) },
          { label: category.title },
        ]}
      />
      {category.components.map((name) => {
        const entry = entries.get(name);
        return entry ? (
          <ExamplePanel key={name} entry={entry} href={url("component", name)}>
            <PreviewRoot name={name} marked={false} />
          </ExamplePanel>
        ) : null;
      })}
    </div>
  );
}
