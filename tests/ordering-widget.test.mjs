// Static markup of the ordering-widget components: QuantityStepper, MenuList,
// LauncherBar, the compact ShoppingCart layout and Tabs in filter mode.
// Behaviour (focus, contained overlays, shadow roots) is covered in
// tests/support/probes.mjs, tests/browser/controls.spec.mjs and
// tests/browser/shadow-root.spec.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import {
  Button,
  h,
  html,
  Input,
  LauncherBar,
  MenuList,
  QuantityStepper,
  SegmentedControl,
  ShoppingCart,
  Tabs,
} from "./support/render.mjs";

const noop = () => {};
const count = (markup, pattern) => markup.match(pattern)?.length ?? 0;

test("QuantityStepper is a named group of two buttons around an announced value", () => {
  const markup = html(QuantityStepper, {
    label: "Tickets",
    value: 2,
    onChange: noop,
  });
  assert.match(
    markup,
    /^<div data-m-component="QuantityStepper" class="m-quantity-stepper" role="group" aria-label="Tickets">/,
  );
  assert.match(markup, /aria-label="Decrease Tickets"/);
  assert.match(markup, /aria-label="Increase Tickets"/);
  assert.match(
    markup,
    /<span class="m-quantity-value" role="status" aria-atomic="true">2<\/span>/,
  );
  // Both buttons are in the tab order and neither is at a limit.
  assert.doesNotMatch(markup, /tabindex|aria-disabled|data-size|type="hidden"/);
});

test("QuantityStepper marks a button at its limit aria-disabled, not disabled", () => {
  const atMin = html(QuantityStepper, {
    label: "Guests",
    value: 1,
    min: 1,
    max: 4,
    onChange: noop,
  });
  assert.match(atMin, /aria-label="Decrease Guests" aria-disabled="true"/);
  assert.doesNotMatch(atMin, /aria-label="Increase Guests" aria-disabled/);
  assert.doesNotMatch(atMin, / disabled=""/);
  const atMax = html(QuantityStepper, {
    label: "Guests",
    value: 4,
    min: 1,
    max: 4,
    onChange: noop,
  });
  assert.match(atMax, /aria-label="Increase Guests" aria-disabled="true"/);
  // The default minimum is 0.
  assert.match(
    html(QuantityStepper, { label: "Guests", value: 0, onChange: noop }),
    /aria-label="Decrease Guests" aria-disabled="true"/,
  );
});

test("QuantityStepper takes size, name, disabled, id and className", () => {
  const markup = html(QuantityStepper, {
    label: "Tickets",
    value: 3,
    onChange: noop,
    size: "sm",
    name: "tickets",
    disabled: true,
    id: "tickets",
    className: "mt-4",
  });
  assert.match(markup, /^<div id="tickets" data-m-component="QuantityStepper"/);
  assert.match(markup, /class="m-quantity-stepper mt-4"/);
  assert.match(markup, /data-size="sm"/);
  assert.match(markup, /data-disabled="true"/);
  assert.equal(count(markup, /<button[^>]* disabled=""/g), 2);
  assert.match(markup, /<input type="hidden" name="tickets" value="3"\/>/);
});

const tabs = [
  { id: "all", label: "All" },
  { id: "mains", label: "Mains", count: 2 },
];

test("Tabs in filter mode point every tab at one element and render no panels", () => {
  const markup = html(Tabs, {
    label: "Menu sections",
    value: "mains",
    onChange: noop,
    controls: "dishes",
    items: tabs,
  });
  assert.equal(count(markup, /role="tab"/g), 2);
  assert.equal(count(markup, /aria-controls="dishes"/g), 2);
  assert.doesNotMatch(markup, /role="tabpanel"/);
  assert.match(markup, /aria-selected="true"[^>]*tabindex="0"/);
});

test("Tabs without controls keep one panel per tab", () => {
  const markup = html(Tabs, {
    label: "Sections",
    value: "all",
    onChange: noop,
    items: tabs.map((tab) => ({ ...tab, content: tab.label })),
  });
  assert.equal(count(markup, /role="tabpanel"/g), 2);
  assert.doesNotMatch(markup, /aria-controls="dishes"/);
});

const image = { src: "/a.png", alt: "" };
const groups = [
  {
    id: "pizza",
    label: "Pizza",
    items: [
      {
        id: "margherita",
        name: "Margherita",
        description: "Tomato and basil.",
        price: "£9.50",
        badge: "Vegetarian",
        image,
        quantity: 2,
      },
      { id: "nduja", name: "Nduja", price: "£12.00" },
    ],
  },
  {
    label: "Desserts",
    items: [
      {
        id: "tiramisu",
        name: "Tiramisu",
        price: "£6.00",
        badge: "Sold out",
        disabled: true,
      },
    ],
  },
];

test("MenuList renders labelled sections whose rows are add buttons", () => {
  const markup = html(MenuList, { label: "Menu", groups, onAdd: noop });
  assert.match(
    markup,
    /^<div data-m-component="MenuList" class="m-menu-list" role="group" aria-label="Menu">/,
  );
  assert.match(
    markup,
    /<section id="pizza"><h3 id="([^"]+)" class="m-menu-list-heading">Pizza<\/h3><ul aria-labelledby="\1">/,
  );
  assert.equal(count(markup, /<section/g), 2);
  assert.equal(count(markup, /class="m-menu-list-add"/g), 3);
  assert.match(
    markup,
    /<span class="m-sr-only">Add Margherita<\/span><span aria-hidden="true">Margherita<\/span><span class="m-menu-list-badge">Vegetarian<\/span>/,
  );
  assert.match(markup, /<span class="m-product-price">£9\.50<\/span>/);
  // Only the row with an image has an image box.
  assert.equal(count(markup, /class="m-menu-list-image"/g), 1);
});

test("MenuList shows a quantity badge, and a remove-one button only with onRemove", () => {
  const without = html(MenuList, { label: "Menu", groups, onAdd: noop });
  assert.match(without, /<li data-item="margherita" data-selected="true">/);
  assert.match(
    without,
    /<span class="m-menu-list-quantity"><span aria-hidden="true">2<\/span><span class="m-sr-only"> 2 in basket<\/span><\/span>/,
  );
  assert.equal(count(without, /class="m-menu-list-quantity"/g), 1);
  assert.doesNotMatch(without, /m-menu-list-remove/);
  const withRemove = html(MenuList, {
    label: "Menu",
    groups,
    onAdd: noop,
    onRemove: noop,
  });
  assert.equal(count(withRemove, /class="m-menu-list-remove"/g), 1);
  assert.match(withRemove, /aria-label="Remove one Margherita"/);
});

test("MenuList keeps a disabled row focusable and drops its Add prefix", () => {
  const markup = html(MenuList, { label: "Menu", groups, onAdd: noop });
  assert.match(
    markup,
    /<button type="button" class="m-menu-list-add" aria-disabled="true">(?:(?!<\/button>).)*Tiramisu<span class="m-menu-list-badge">Sold out<\/span>/,
  );
  assert.doesNotMatch(markup, /Add Tiramisu/);
  assert.doesNotMatch(markup, / disabled=""/);
});

test("MenuList takes headingLevel, skips empty groups and shows an empty state", () => {
  const markup = html(MenuList, {
    label: "Menu",
    headingLevel: 2,
    groups: [...groups, { label: "Drinks", items: [] }],
    onAdd: noop,
    id: "menu",
    className: "mt-4",
  });
  assert.match(
    markup,
    /^<div id="menu" data-m-component="MenuList" class="m-menu-list mt-4"/,
  );
  assert.equal(count(markup, /<h2 /g), 2);
  assert.doesNotMatch(markup, /Drinks/);
  const empty = html(MenuList, {
    label: "Menu",
    groups: [{ label: "Drinks", items: [] }],
    onAdd: noop,
    empty: { title: "No dishes match" },
  });
  assert.match(empty, /No dishes match/);
  assert.doesNotMatch(empty, /<section/);
});

test('MenuList images="wide" is marked on the root, and the default is not', () => {
  assert.match(
    html(MenuList, { label: "Menu", groups, onAdd: noop, images: "wide" }),
    /class="m-menu-list" data-images="wide"/,
  );
  assert.doesNotMatch(
    html(MenuList, { label: "Menu", groups, onAdd: noop }),
    /data-images/,
  );
});

const lines = [
  { id: "a", name: "Margherita", price: "£19.00", quantity: 2, image },
  { id: "b", name: "Garlic bread", price: "£4.50", quantity: 1 },
];

test("ShoppingCart compact layout uses a stepper per line and no select or Remove button", () => {
  const markup = html(ShoppingCart, {
    items: lines,
    layout: "compact",
    onQuantityChange: noop,
    onRemove: noop,
  });
  assert.match(
    markup,
    /^<ul data-m-component="ShoppingCart" class="m-cart" data-layout="compact"/,
  );
  assert.equal(count(markup, /data-m-component="QuantityStepper"/g), 2);
  assert.match(markup, /aria-label="Quantity, Margherita" data-size="sm"/);
  assert.doesNotMatch(markup, /<select|m-cart-remove/);
  // Stepping below 1 removes the line, so − is live at quantity 1.
  assert.doesNotMatch(
    markup,
    /aria-label="Decrease Quantity, Garlic bread" aria-disabled/,
  );
});

test("ShoppingCart lines without href or image render plain names and no image box", () => {
  for (const layout of ["list", "compact"]) {
    const markup = html(ShoppingCart, {
      items: lines,
      layout,
      onQuantityChange: noop,
      onRemove: noop,
    });
    assert.equal(count(markup, /class="m-product-image"/g), 1, layout);
    assert.doesNotMatch(markup, /<a /, layout);
    assert.match(
      markup,
      /<h3 class="m-cart-item-title">Garlic bread<\/h3>/,
      layout,
    );
  }
});

test("LauncherBar is a named region with a mounted status line and actions", () => {
  const markup = html(LauncherBar, {
    label: "Order online",
    title: "Open until 10pm",
    description: "Northwind Kitchen",
    actions: "ACTIONS",
  });
  assert.equal(
    markup,
    '<section data-m-component="LauncherBar" class="m-launcher-bar" aria-label="Order online"><div class="m-launcher-bar-text" role="status"><strong>Open until 10pm</strong><span>Northwind Kitchen</span></div><div class="m-actions">ACTIONS</div></section>',
  );
});

test("LauncherBar takes icon, tone, position, id and className", () => {
  const markup = html(LauncherBar, {
    label: "Order",
    title: "Open",
    icon: "ICON",
    tone: "inverse",
    position: "static",
    id: "launcher",
    className: "mt-4",
  });
  assert.match(
    markup,
    /^<section id="launcher" data-m-component="LauncherBar" class="m-launcher-bar mt-4" aria-label="Order" data-tone="inverse" data-position="static">/,
  );
  assert.match(
    markup,
    /<span class="m-launcher-bar-icon" aria-hidden="true">ICON<\/span>/,
  );
  assert.doesNotMatch(markup, /m-actions/);
});

const tagged = [
  {
    label: "Pizza",
    items: [
      {
        id: "margherita",
        name: "Margherita",
        price: "£9.50",
        description: "Tomato and basil.",
        quantity: 2,
        tags: [
          { label: "Vegetarian", tone: "success" },
          { label: "Contains gluten", tone: "warning" },
          { label: "Wood-fired", tone: "neutral" },
          { label: "House" },
        ],
        note: "820 kcal",
      },
      { id: "plain", name: "Plain", price: "£7.00", tags: [] },
    ],
  },
];

test("MenuList tags are chips inside the row, toned only when not neutral", () => {
  const markup = html(MenuList, { label: "Menu", groups: tagged, onAdd: noop });
  assert.equal(count(markup, /class="m-menu-list-tags"/g), 1);
  assert.match(
    markup,
    /<span class="m-menu-list-description">Tomato and basil\.<\/span><span class="m-menu-list-tags"><span class="m-menu-list-tag" data-tone="success">Vegetarian<\/span> <span class="m-menu-list-tag" data-tone="warning">Contains gluten<\/span> <span class="m-menu-list-tag">Wood-fired<\/span> <span class="m-menu-list-tag">House<\/span> <\/span>/,
  );
  // Tags are part of the add button, so they are read with the row.
  assert.match(
    markup,
    /<button type="button" class="m-menu-list-add">(?:(?!<\/button>).)*Contains gluten/,
  );
  // images="wide" changes no markup: tags are there at every width.
  assert.equal(
    count(
      html(MenuList, {
        label: "Menu",
        groups: tagged,
        onAdd: noop,
        images: "wide",
      }),
      /class="m-menu-list-tag"/g,
    ),
    4,
  );
});

test("MenuList note is one muted line between the tags and the price", () => {
  const markup = html(MenuList, { label: "Menu", groups: tagged, onAdd: noop });
  assert.match(
    markup,
    /<\/span> <\/span><span class="m-menu-list-note">820 kcal<\/span><span class="m-product-price">£9\.50<\/span>/,
  );
  assert.equal(count(markup, /class="m-menu-list-note"/g), 1);
});

test("MenuList onDetails adds a separate details button to every row", () => {
  const without = html(MenuList, {
    label: "Menu",
    groups: tagged,
    onAdd: noop,
  });
  assert.doesNotMatch(without, /m-menu-list-details/);
  const markup = html(MenuList, {
    label: "Menu",
    groups: tagged,
    onAdd: noop,
    onRemove: noop,
    onDetails: noop,
  });
  assert.equal(count(markup, /class="m-menu-list-details"/g), 2);
  // After the add button, never inside it, and before the remove button.
  assert.match(
    markup,
    /<\/button><button type="button" class="m-menu-list-details" aria-label="Details, Margherita"><svg[^>]*aria-hidden="true"(?:(?!<\/button>).)*<\/button><button type="button" class="m-menu-list-remove"/,
  );
  assert.doesNotMatch(
    markup,
    /class="m-menu-list-add">(?:(?!<\/button>).)*m-menu-list-details/,
  );
});

test("MenuList labels can be translated", () => {
  const markup = html(MenuList, {
    label: "Carte",
    groups: tagged,
    onAdd: noop,
    onRemove: noop,
    onDetails: noop,
    addLabel: (name) => `Ajouter ${name}`,
    removeLabel: (name) => `Retirer une ${name}`,
    detailsLabel: (name) => `Détails, ${name}`,
    quantityLabel: (n) => `${n} dans le panier`,
  });
  assert.match(markup, /<span class="m-sr-only">Ajouter Margherita<\/span>/);
  assert.match(markup, /aria-label="Retirer une Margherita"/);
  assert.match(markup, /aria-label="Détails, Margherita"/);
  assert.match(markup, /<span class="m-sr-only"> 2 dans le panier<\/span>/);
  assert.doesNotMatch(markup, /Add |Remove one|Details,|in basket/);
});

test("QuantityStepper button names can be translated", () => {
  const markup = html(QuantityStepper, {
    label: "Quantité",
    value: 2,
    onChange: noop,
    decreaseLabel: "Diminuer la quantité",
    increaseLabel: "Augmenter la quantité",
  });
  assert.match(markup, /aria-label="Diminuer la quantité"/);
  assert.match(markup, /aria-label="Augmenter la quantité"/);
  assert.doesNotMatch(markup, /Decrease|Increase/);
});

test("ShoppingCart quantity labels can be translated in both layouts", () => {
  const items = [{ id: "a", name: "Pizza", price: "£9", quantity: 2 }];
  const props = {
    items,
    onQuantityChange: noop,
    onRemove: noop,
    quantityLabel: (name) => `Quantité, ${name}`,
    decreaseLabel: (name) => `Une ${name} de moins`,
    increaseLabel: (name) => `Une ${name} de plus`,
  };
  const compact = html(ShoppingCart, { ...props, layout: "compact" });
  assert.match(compact, /role="group" aria-label="Quantité, Pizza"/);
  assert.match(compact, /aria-label="Une Pizza de moins"/);
  assert.match(compact, /aria-label="Une Pizza de plus"/);
  assert.doesNotMatch(compact, /Quantity,|Decrease|Increase/);
  const list = html(ShoppingCart, props);
  assert.match(
    list,
    /<label class="m-sr-only" for="[^"]+">Quantité, Pizza<\/label>/,
  );
  // Defaults are unchanged.
  const plain = html(ShoppingCart, {
    items,
    onQuantityChange: noop,
    onRemove: noop,
    layout: "compact",
  });
  assert.match(plain, /aria-label="Decrease Quantity, Pizza"/);
});

test("MenuList columns={2} is marked on the root, and the default is not", () => {
  assert.match(
    html(MenuList, { label: "Menu", groups, onAdd: noop, columns: 2 }),
    /class="m-menu-list" data-columns="2"/,
  );
  assert.doesNotMatch(
    html(MenuList, { label: "Menu", groups, onAdd: noop, columns: 1 }),
    /data-columns/,
  );
});

test('MenuList density="compact" gives every row a tile and one summary line', () => {
  const markup = html(MenuList, {
    label: "Menu",
    groups: tagged,
    onAdd: noop,
    density: "compact",
  });
  assert.match(markup, /class="m-menu-list" data-density="compact"/);
  // A tile on both rows; with no image it shows the first letter.
  assert.equal(count(markup, /class="m-menu-list-image"/g), 2);
  assert.equal(
    count(
      markup,
      /<span class="m-menu-list-image"><span class="m-menu-list-initial" aria-hidden="true">[MP]<\/span><\/span>/g,
    ),
    2,
  );
  // Tags first, as plain text, then the description: no chips.
  assert.match(
    markup,
    /<span class="m-menu-list-summary">Vegetarian, Contains gluten, Wood-fired, House · Tomato and basil\.<\/span>/,
  );
  assert.doesNotMatch(markup, /m-menu-list-tag"|m-menu-list-description/);
  // The price is at the end of the row with the note under it.
  assert.match(
    markup,
    /<span class="m-menu-list-end"><span class="m-product-price">£9\.50<\/span><span class="m-menu-list-note">820 kcal<\/span><\/span>/,
  );
  // A row with neither tags nor description has no summary line.
  assert.equal(count(markup, /class="m-menu-list-summary"/g), 1);
  // The default density is unmarked and keeps its chips.
  const plain = html(MenuList, { label: "Menu", groups: tagged, onAdd: noop });
  assert.doesNotMatch(
    plain,
    /data-density|m-menu-list-summary|m-menu-list-end/,
  );
});

test('ShoppingCart stepper="start" leads each compact line with a plain stepper', () => {
  const items = [
    { id: "a", name: "Pizza", meta: "Extra basil", price: "£9", quantity: 2 },
  ];
  const props = { items, onQuantityChange: noop, onRemove: noop };
  const start = html(ShoppingCart, {
    ...props,
    layout: "compact",
    stepper: "start",
  });
  assert.match(
    start,
    /class="m-cart" data-layout="compact" data-stepper="start"[^>]*><li><div data-m-component="QuantityStepper" class="m-quantity-stepper" role="group" aria-label="Quantity, Pizza" data-size="sm" data-variant="plain">/,
  );
  assert.match(start, /<p class="m-product-price">£9<\/p><\/li>/);
  const end = html(ShoppingCart, { ...props, layout: "compact" });
  assert.doesNotMatch(end, /data-stepper|data-variant/);
  assert.match(end, /<\/div><\/li>/);
  // The list layout ignores it.
  assert.doesNotMatch(
    html(ShoppingCart, { ...props, stepper: "start" }),
    /data-stepper/,
  );
});

test('QuantityStepper variant="plain" is marked on the root', () => {
  const props = { label: "Tickets", value: 1, onChange: noop };
  assert.match(
    html(QuantityStepper, { ...props, variant: "plain" }),
    /data-variant="plain"/,
  );
  assert.doesNotMatch(html(QuantityStepper, props), /data-variant/);
});

test('Tabs countTone="accent" is marked on the tablist', () => {
  const props = {
    label: "Sections",
    value: "a",
    onChange: noop,
    items: [{ id: "a", label: "All", count: 3, content: "x" }],
  };
  assert.match(
    html(Tabs, { ...props, countTone: "accent" }),
    /role="tablist" aria-label="Sections" data-count-tone="accent"/,
  );
  assert.doesNotMatch(html(Tabs, props), /data-count-tone/);
});

test("Input labelHidden keeps the label for assistive technology only", () => {
  const hidden = html(Input, { label: "Search the menu", labelHidden: true });
  assert.match(
    hidden,
    /<label for="([^"]+)" class="m-sr-only">Search the menu<\/label>/,
  );
  assert.doesNotMatch(hidden, /labelhidden/i);
  assert.match(
    html(Input, { label: "Email" }),
    /<label for="[^"]+">Email<\/label>/,
  );
});

test('SegmentedControl layout="fill" is marked on the root', () => {
  const props = {
    label: "How you get it",
    value: "a",
    onChange: noop,
    options: [
      { value: "a", label: "Collection" },
      { value: "b", label: "Delivery" },
    ],
  };
  assert.match(
    html(SegmentedControl, { ...props, layout: "fill" }),
    /class="m-segmented" data-layout="fill" role="group"/,
  );
  assert.doesNotMatch(html(SegmentedControl, props), /data-layout/);
});

test('Button size="xl" is marked on the button, and md is not', () => {
  const xl = html(Button, {
    size: "xl",
    children: [
      h("span", { key: 1 }, "Checkout"),
      h("span", { key: 2 }, "£24.50"),
    ],
  });
  assert.match(
    xl,
    /class="m-button m-button-primary" data-size="xl"><span>Checkout<\/span><span>£24\.50<\/span><\/button>/,
  );
  assert.doesNotMatch(html(Button, { children: "Save" }), /data-size/);
});

test('Input fieldSize="lg" marks the field group, and keeps native size', () => {
  const lg = html(Input, { label: "Search", fieldSize: "lg", size: 12 });
  assert.match(lg, /class="m-input-group" data-size="lg"/);
  assert.match(lg, /<input size="12"/);
  assert.doesNotMatch(lg, /fieldsize/i);
  assert.doesNotMatch(html(Input, { label: "Search" }), /data-size/);
});
