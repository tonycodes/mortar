// #201: nested navigation in Sidebar, AppShell and DocsShell. Which disclosures
// are open, and what is marked current. Toggling, remembering and the current
// page moving are in tests/browser/nav-tree.spec.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { html, Sidebar, AppShell, DocsShell } from "./support/render.mjs";

/** Guides > Deploy > Advanced > Rollbacks, and Reference > API. */
const tree = (current) => {
  const page = (label, href, children) => ({
    label,
    href,
    ...(current === href && { current: true }),
    ...(children && { children }),
  });
  return [
    page("Home", "/"),
    page("Guides", "/guides", [
      page("Deploy", "/deploy", [
        page("Advanced", "/advanced", [page("Rollbacks", "/rollbacks")]),
        page("Regions", "/regions"),
      ]),
      page("Domains", "/domains"),
    ]),
    page("Reference", "/reference", [page("API", "/api")]),
  ];
};
/** { label: open } for every disclosure, in order. */
const states = (markup) =>
  Object.fromEntries(
    [
      ...markup.matchAll(
        /<button[^>]*?aria-expanded="(true|false)"[^>]*?aria-label="([^"]+) pages"/g,
      ),
    ].map(([, open, label]) => [label, open === "true"]),
  );
const link = (markup, href) =>
  markup.match(new RegExp(`<a [^>]*href="${href}"[^>]*>`))?.[0] ?? "";

test("the first level is open by default and deeper levels are closed", () => {
  assert.deepEqual(states(html(Sidebar, { navigation: tree() })), {
    Guides: true,
    Deploy: false,
    Advanced: false,
    Reference: true,
  });
});

test("every ancestor of the current page opens, at any depth", () => {
  assert.deepEqual(states(html(Sidebar, { navigation: tree("/rollbacks") })), {
    Guides: true,
    Deploy: true,
    Advanced: true,
    Reference: true,
  });
  // A current parent shows its own pages too.
  assert.equal(
    states(html(Sidebar, { navigation: tree("/deploy") })).Deploy,
    true,
  );
});

test("defaultOpenItems replaces the first-level default, and the current page still shows", () => {
  assert.deepEqual(
    states(html(Sidebar, { navigation: tree(), defaultOpenItems: [] })),
    { Guides: false, Deploy: false, Advanced: false, Reference: false },
  );
  assert.deepEqual(
    states(
      html(Sidebar, {
        navigation: tree("/regions"),
        defaultOpenItems: ["/advanced"],
      }),
    ),
    { Guides: true, Deploy: true, Advanced: true, Reference: false },
  );
});

test("openItems is exactly what is open", () => {
  assert.deepEqual(
    states(
      html(Sidebar, {
        navigation: tree("/rollbacks"),
        openItems: ["/reference"],
        defaultOpenItems: ["/guides"],
      }),
    ),
    { Guides: false, Deploy: false, Advanced: false, Reference: true },
  );
});

test("an item is named by its id, its href, or its labels when it has no page", () => {
  const navigation = [
    { label: "One", href: "/same", id: "one", children: tree() },
    {
      label: "Team",
      href: "#",
      children: [
        { label: "People", href: "", children: [{ label: "A", href: "/a" }] },
      ],
    },
  ];
  const markup = html(Sidebar, {
    navigation,
    openItems: ["one", "Team/People"],
  });
  assert.equal(states(markup).One, true);
  const titles = [
    ...markup.matchAll(
      /<button[^>]*class="m-nav-parent"[^>]*aria-expanded="(true|false)"[^>]*>.*?(Team|People)</g,
    ),
  ].map(([, open, label]) => [label, open]);
  assert.deepEqual(titles, [
    ["Team", "false"],
    ["People", "true"],
  ]);
});

test("a parent's title links to its page, with its own button for the pages under it", () => {
  const markup = html(Sidebar, { navigation: tree() });
  const group = markup.match(
    /<div class="m-nav-group"[^>]*><div class="m-nav-group-head"><a href="\/guides">.*?Guides<\/a><button type="button" class="m-nav-toggle" aria-expanded="true" aria-controls="([^"]+)" aria-label="Guides pages">/,
  );
  assert.ok(group, markup);
  assert.ok(
    markup.includes(`<div id="${group[1]}" class="m-nav-children">`),
    markup,
  );
  // Its page is linked once, not repeated as the first link inside.
  assert.equal(markup.match(/href="\/guides"/g).length, 1);
  // A closed one keeps its pages out of reach.
  assert.match(markup, /class="m-nav-children" hidden=""/);
});

test("a parent without a page is one button", () => {
  const markup = html(Sidebar, {
    navigation: [
      { label: "Team", href: "#", children: [{ label: "A", href: "/a" }] },
    ],
  });
  assert.match(
    markup,
    /<button type="button" class="m-nav-parent" aria-expanded="true" aria-controls="[^"]+">/,
  );
  assert.doesNotMatch(markup, /href="#"/);
  assert.doesNotMatch(markup, /m-nav-toggle/);
});

test("only the current page has aria-current; a parent is marked as holding it", () => {
  const child = html(Sidebar, { navigation: tree("/rollbacks") });
  assert.equal(child.match(/aria-current/g).length, 1);
  assert.match(link(child, "/rollbacks"), /aria-current="page"/);
  // Guides, Deploy and Advanced hold it; Reference does not.
  assert.equal(child.match(/data-holds-current="true"/g).length, 3);

  const parent = html(Sidebar, { navigation: tree("/guides") });
  assert.equal(parent.match(/aria-current/g).length, 1);
  assert.match(link(parent, "/guides"), /aria-current="page"/);
  assert.doesNotMatch(parent, /data-holds-current/);
});

test("a parent flagged current by prefix matching gives way to the page inside it", () => {
  const [home, guides, reference] = tree("/domains");
  const markup = html(Sidebar, {
    navigation: [home, { ...guides, current: true }, reference],
  });
  assert.equal(markup.match(/aria-current/g).length, 1);
  assert.match(link(markup, "/domains"), /aria-current="page"/);
});

test("AppShell and DocsShell follow the same model, in groups too", () => {
  const groups = [{ label: "Docs", items: tree("/rollbacks") }];
  const all = { Guides: true, Deploy: true, Advanced: true, Reference: true };
  const docs = { brand: "B", navigation: groups, children: "x" };
  const app = { brand: "B", navigation: [], sections: groups, children: "x" };
  assert.deepEqual(states(html(DocsShell, docs)), all);
  assert.deepEqual(states(html(AppShell, app)), all);
  const only = { ...all, Deploy: false, Advanced: false, Reference: false };
  for (const [shell, props] of [
    [DocsShell, docs],
    [AppShell, app],
  ])
    assert.deepEqual(
      states(html(shell, { ...props, openItems: ["/guides"] })),
      only,
    );
});
