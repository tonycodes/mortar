import test from "node:test";
import assert from "node:assert/strict";
import {
  h,
  html,
  Checkbox,
  Switch,
  RadioGroup,
  Sidebar,
  AppShell,
  Avatar,
} from "./support/render.mjs";

test("Checkbox and Switch keep their markup and add a described option", () => {
  assert.equal(
    html(Checkbox, { label: "Remember me" }),
    '<label data-m-component="Checkbox" class="m-choice"><input type="checkbox"/>Remember me</label>',
  );
  for (const Control of [Checkbox, Switch]) {
    const markup = html(Control, {
      label: "Comments",
      description: "Get notified when someone comments.",
    });
    const id = markup.match(/<input[^>]*id="([^"]+)"/)?.[1];
    const described = markup.match(/aria-describedby="([^"]+)"/)?.[1];
    assert.ok(id && described, markup);
    assert.match(markup, new RegExp(`<label for="${id}">Comments</label>`));
    assert.match(
      markup,
      new RegExp(
        `<p id="${described}">Get notified when someone comments.</p>`,
      ),
    );
  }
});

test("RadioGroup keeps its list markup and adds grid and swatch layouts", () => {
  const props = {
    label: "Plan",
    name: "plan",
    value: "pro",
    onChange() {},
    options: [
      { value: "starter", label: "Starter" },
      { value: "pro", label: "Pro", description: "For teams" },
    ],
  };
  assert.match(
    html(RadioGroup, props),
    /^<fieldset data-m-component="RadioGroup" class="m-radio-group"><legend>Plan<\/legend>/,
  );
  assert.match(
    html(RadioGroup, { ...props, layout: "grid" }),
    /data-layout="grid"/,
  );
  const swatches = html(RadioGroup, {
    ...props,
    layout: "swatches",
    options: [
      { value: "pink", label: "Pink", swatch: "#f4a6c1" },
      { value: "slate", label: "Slate", swatch: "#475569" },
    ],
  });
  assert.match(swatches, /data-layout="swatches"/);
  assert.match(
    swatches,
    /<span class="m-swatch" aria-hidden="true" style="background:#f4a6c1"><\/span><span class="m-sr-only">Pink<\/span>/,
  );
});

test("RadioGroup options take a picture, a tag and a foot line, spaced for their name; plain options are unchanged", () => {
  const plain = html(RadioGroup, {
    label: "Plan",
    name: "plan",
    value: "pro",
    onChange() {},
    options: [{ value: "pro", label: "Pro", description: "For teams" }],
  });
  assert.match(
    plain,
    /<span><strong>Pro<\/strong><span>For teams<\/span><\/span><\/label>/,
  );
  const rich = html(RadioGroup, {
    label: "Layout",
    name: "layout",
    value: "grouped",
    layout: "grid",
    onChange() {},
    options: [
      {
        value: "grouped",
        label: "Grouped",
        description: "Links in groups.",
        media: h("svg", { viewBox: "0 0 16 10" }),
        badge: "Recommended",
        badgeTone: "accent",
        meta: "Best for: most stores",
      },
    ],
  });
  assert.match(
    rich,
    /<span class="m-radio-media" aria-hidden="true"><svg viewBox="0 0 16 10"><\/svg><\/span>/,
  );
  assert.match(
    rich,
    /<span class="m-radio-title"><strong>Grouped<\/strong> <span class="m-radio-badge" data-tone="accent">Recommended<\/span><\/span> <span>Links in groups.<\/span> <span class="m-radio-meta">Best for: most stores<\/span>/,
  );
});

test("AppShell tabBar: links over their names with counts, then More for the drawer", () => {
  const markup = html(AppShell, {
    brand: "Kitchen",
    navigation: [{ label: "Orders", href: "#orders", current: true }],
    tabBar: {
      items: [
        {
          label: "Orders",
          href: "#orders",
          current: true,
          count: 3,
          countTone: "danger",
        },
        { label: "Menu", href: "#menu" },
      ],
    },
    children: "Body",
  });
  assert.match(markup, /class="m-app-shell" data-tab-bar=""/);
  assert.match(
    markup,
    /<nav class="m-tab-bar" aria-label="Quick links"><a href="#orders" aria-current="page"><span class="m-nav-label">Orders<\/span><span class="m-nav-count" data-tone="danger">3<\/span><\/a><a href="#menu"><span class="m-nav-label">Menu<\/span><\/a><button type="button" aria-haspopup="dialog" aria-expanded="false"><span class="m-nav-icon" aria-hidden="true">/,
  );
  assert.match(
    markup,
    /<span class="m-nav-label">More<\/span><\/button><\/nav>/,
  );
  const named = html(AppShell, {
    brand: "Kitchen",
    navigation: [],
    tabBar: { items: [], label: "Shortcuts", moreLabel: "Everything" },
    children: "Body",
  });
  assert.match(named, /<nav class="m-tab-bar" aria-label="Shortcuts">/);
  assert.match(named, /<span class="m-nav-label">Everything<\/span>/);
  assert.doesNotMatch(
    html(AppShell, { brand: "Kitchen", navigation: [], children: "Body" }),
    /m-tab-bar|data-tab-bar/,
  );
});

test("navigation items with children render as disclosures, open when a child is current", () => {
  const markup = html(Sidebar, {
    navigation: [
      { label: "Dashboard", href: "#d" },
      {
        label: "Projects",
        href: "#projects",
        children: [
          { label: "Design", href: "#design", current: true },
          { label: "Engineering", href: "#eng" },
        ],
      },
      {
        label: "Reports",
        href: "#reports",
        children: [{ label: "Revenue", href: "#revenue" }],
      },
    ],
  });
  assert.match(
    markup,
    /<div class="m-nav-group" data-holds-current="true"><div class="m-nav-group-head"><a href="#projects"><span class="m-nav-marker" aria-hidden="true"><\/span>Projects<\/a><button[^>]*aria-expanded="true"[^>]*>[^]*?<div id="[^"]+" class="m-nav-children"><a href="#design" aria-current="page">/,
  );
  assert.match(
    markup,
    /<div class="m-nav-group"><div class="m-nav-group-head"><a href="#reports">[^]*?Reports<\/a><button/,
  );
  // Plain items and the AppShell default are unchanged.
  assert.match(
    markup,
    /<a href="#d"><span class="m-nav-marker" aria-hidden="true"><\/span>Dashboard<\/a>/,
  );
  assert.doesNotMatch(
    html(AppShell, {
      brand: "B",
      navigation: [{ label: "O", href: "#o" }],
      children: "x",
    }),
    /m-nav-group/,
  );
});

test("Avatar adds extra-small and extra-large sizes", () => {
  assert.match(
    html(Avatar, { name: "Ana Kovač", size: "xs" }),
    /class="m-avatar m-avatar-xs"/,
  );
  assert.match(
    html(Avatar, { name: "Ana Kovač", size: "xl" }),
    /class="m-avatar m-avatar-xl"/,
  );
});
