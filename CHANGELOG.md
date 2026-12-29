# Changelog

Mortar follows [semantic versioning](https://semver.org/). Before 1.0, a minor release may contain breaking changes, and it says so. Each release is published from its `v<version>` tag to [npmjs.com](https://www.npmjs.com/package/@tonycodes-ui/mortar) with npm provenance. Its GitHub release carries the exact archive and a `provenance.json` with the commit and SHA-512 integrity.

## Unreleased

### Breaking

- **Toasts close on their own.** `Toaster` now calls `onDismiss(id)` 5 seconds after a toast appears, so a toast that used to stay until dismissed will leave. Errors (`tone="danger"`) still stay. To keep another toast open, set `duration: Infinity` on its item, or set any number of milliseconds, on errors too. Hovering the stack or moving keyboard focus into it pauses every toast. `Toaster` also shows only the five newest toasts: older ones are held back, still counting down, and show again if there is room. An app that runs its own timers can keep them if they are shorter, or drop them to get the pause.
- **Email components read new theme token names.** This affects you only if you spread an email theme and override a colour by hand, such as `{ ...emailTheme(brand), ink: "#222" }`: overrides of `ink`, `muted` and `line` no longer change the email, and `sunken` no longer changes the page behind the card. Pass the colour in the palette instead: `emailTheme(brand, { text: "#222" })`. The new names are `heading` and `text` (were `ink`), `mutedText` (`muted`), `border` (`line`) and `background` (`sunken`). The old names are still on the theme, with the same values. TypeScript code that builds an `EmailTheme` object by hand must add the new fields. Emails themed with `emailTheme(brand)` are unchanged.

### Added

- **`Workbench`** (Application › Lists and tables): a grouped list with the picked item's detail beside it, for queues, inboxes and review screens. Each row has a title, an optional second line, a trailing slot and an optional link, and the current one is marked `aria-current`. The detail has a title, a trailing slot, actions and any content. From 1024px the list stays in view and scrolls on its own. Below that the detail sits under the list: picking a row moves to it, and a "Back to list" button returns to that row. Set `--m-sticky-top` to the height of a fixed app header.
- **`Kanban`** (Application › Lists and tables): a board of labelled columns of item cards, such as Ready, In progress, Blocked and Done. Each column has a count, an optional description, a quiet empty state, optional semantic `tone` dot and `active` flag, and controlled collapsing with a one-line summary and a Show / Collapse button. Each card has an eyebrow, a title that is its only button (`onSelect`) or link (`href`, which wins over `onSelect`), a description, status badges, optional `assignee` (Mortar `Avatar`, name, `provider`, `model` and accessible `active` status), meta and actions beside the title. Arrow keys move between cards and columns, and every title stays in the tab order. `layout="scroll"` (the default) scrolls the board sideways and stacks under 640px; `layout="stack"` always stacks. Cards follow the brand's surface preset, like `Card`. There is no drag and drop. Opt in to scroll-invariant FLIP card gliding with `flip`, and to Three.js 2D WebGL move ribbons, ripples and active-card auras with `fx` (`"subtle" | "expressive" | "minimal"`) and `fxLoader={loadThreeKanbanFx}` from `@tonycodes-ui/mortar/kanban-fx` (optional peer dependency `three`).
- **Declarative `KanbanSpec` and `mortarSpecRegistry` (`@tonycodes-ui/mortar/spec`)**: `SurfaceRenderer` now defaults `registry` to `mortarSpecRegistry` (including `KanbanSpec` and core Mortar primitives), translating JSON `selectAction`, `toggleAction` and `actions` descriptors to `onAction` with zero dead controls when `onAction` is omitted.
- **`Billing` email template**: an invoice that is still due, with its number, period, summary, due date and a pay button. `Receipt` stays the template for a paid order.
- **Email `cardShape`**: `cardShape="square"` on `EmailShell` and every email template gives the message card square corners. The default stays `rounded`, with its HTML and plain text unchanged.
- **Email palette**: `emailTheme(brand?, palette?)` takes an app's named email colours (`primary`, `primaryHover`, `onPrimary`, `link`, `heading`, `text`, `mutedText`, `border`, `background`, `surface`, `accent`), which win over the brand. `primaryHover` shows only in web previews, such as the playground's email preview. See [Transactional email](https://github.com/tonycodes/mortar/blob/main/docs/email.md#an-apps-palette).
- **Square email buttons**: `EmailButton` `shape="square"`, or `buttonShape="square"` on `EmailShell` and every email template. A button's own `shape` wins, and `rounded` stays the default.
- **`Welcome` email template**: the first email to a new account, with a message, the main next step, an optional expiry and other links with their URLs shown. Its footer says the address was used to sign up.
- **Bigger email titles**: `EmailHeading` `size="lg"`, or `headingSize="lg"` on `EmailShell` and every email template, makes the title 28px. A heading's own `size` wins, 24px stays the default, and section headings don't change.
- **`EmailInlineCode`**: a short piece of code inside an `EmailText` sentence, such as a slug, an ID or a command. Long values wrap, and it reads left to right in right-to-left emails too.
- **Top bars: a brand menu, a Browse panel, segmented sections and a search after the brand**, all opt-in with default markup unchanged.
  - `Navbar` and `StackedShell` `brandMenu` (`{ label, header?, items }`, as AppShell's): the brand opens a menu instead of linking home, such as a list of locations, marked by up/down chevrons.
  - `Navbar` and `StackedShell` `browse` (`{ label?, icon?, sections }`): a button before the actions that opens every page in labelled columns, in a panel across the full width of the bar, under it, as in a command bar. Tab moves from the button into the panel; Escape (focus back on the button), a press outside the bar or a link close it.
  - `TabNav` `variant="segmented"`: the links in a sunken track with the current one raised, like a SegmentedControl. `StackedShell` `sections` take `variant` (`"pills"`, the default, or `"segmented"`).
  - `search.align="start"` (bar only): the field follows the brand, as in a two-row header, instead of sitting centred.
- **AppShell `tabBar` and RadioGroup cards with a picture**, both opt-in with default markup unchanged.
  - AppShell `tabBar` (`{ items, label?, moreLabel? }`): on narrow screens, the busiest links along the bottom of the screen, each an icon over its name with its count on the icon's corner, then a More button that opens the navigation drawer. It sits at the foot of the main column and sticks to the bottom while the page scrolls, so it never covers the end of the page, and it clears the home indicator (`safe-area-inset-bottom`). Wide screens never show it. The drawer returns focus to whichever button opened it.
  - RadioGroup options take `media` (a picture across the top of the card, such as a thumbnail of the option; decorative), `badge` (a short tag beside the label, such as Recommended) with `badgeTone="accent"`, and `meta` (a line at the foot of the card, such as who the option suits). With `media` the radio sits in the card's corner and cards in a row line up their foot lines.
- **AppShell sidebars: a panel, pins and a filter**, all opt-in with default markup unchanged.
  - `sidebar="panel"`: a rail of the sections, each with its icon, beside a panel of the open section's links with their descriptions, as in a two-panel sidebar. A rail button opens its section; the section holding the current page opens, and opens again when the current page moves to another. `railFooter` goes at the foot of the rail, `footer` at the foot of the panel. Narrow screens list every section in the drawer.
  - Sections take `icon`, `description` and `content` (`NavigationSection`), for the panel's rail and heading, and content after its links, such as a setup checklist.
  - `pins` (`{ pinned, onChange, label?, hint?, empty?, restLabel? }`): the pinned links first, then every other link by group under a disclosure with a count ("All tools"). Each link has a star button (`aria-pressed`) that pins or unpins it; the star shows on hover and focus, and always when pinned or on touch screens.
  - `filter` (`{ label?, empty? }`): a "Find a page" field under the brand that narrows the links in place as you type, in place of the search field. "/" focuses it, Escape clears it, and a status announces when nothing matches. With `search` too, Cmd/Ctrl+K still opens the search.
- **Top bars for application layouts**, all opt-in with default markup unchanged.
  - `Navbar` and `StackedShell` `search` (`{ label?, onOpen, display? }`): a magnifier button before the actions (`display="icon"`, the default), which stays in the bar on narrow screens, or a wide field between the links and the actions (`display="bar"`), centred when there are no links. Both open your search on Cmd/Ctrl+K too.
  - `Navbar` and `StackedShell` `context`: content beside the brand, such as `Breadcrumbs`, for a command bar.
  - `StackedShell` `sections`: the app's sections as pills at the start of the row under the bar, then a rule and `tabs`, the open section's pages, as in a two-row header.
  - A Navbar group's items can set `section`: the menu then lists them under their headings in columns side by side, such as a More menu with a column per area. Sections stack on narrow screens.
  - `Dropdown` `columns`: the sections side by side, each under its heading, such as a Browse menu of every page. They stack on narrow screens.
  - `ActionLink` `icon` and `count`: a decorative icon before the label and a small count after it, such as "Go live" with its steps left. The count is part of the accessible name ("Go live 2").
- **One page column for both application shells.** `AppShell` `width` (`md`, `lg`, `xl` or `full`, default `full`, so nothing changes until you set it) centres the page at StackedShell's widths, so an app can switch between a sidebar and a top bar without its pages changing width or alignment. Two tokens an app can set: `--m-page-width` is the `lg` width of AppShell, StackedShell and `Container` (default 1280px), and `--m-page-gutter` is the page's side padding in both shells at every width (by default 28px in AppShell, 20px on narrow screens, and 24px in StackedShell, as before).
- **`CommandPalette` and `SearchDialog` `portal`**: `portal="contained"` keeps the palette inside the nearest `ThemeProvider scope="container"`, as on Modal and SlideOver, so an app whose Mortar styles apply only inside its container gets the palette in its own theme. The default stays `document`.
- **AppShell `brandMenu`**: the brand row opens a menu instead of linking home, such as a list of locations with the current one ticked and an "Add a location" item. It shows up/down chevrons and keeps the brand's mark, name and workspace. The rail still shows only the mark, and the narrow-screen drawer gets the same menu.
- **AppShell `search`**: a search field under the brand (`SearchTrigger` with a magnifier) that opens your search, also on Cmd/Ctrl+K. In the rail it is an icon whose name shows beside it on hover. On narrow screens it is an icon in the header.
- **AppShell `callout`**: content between the search field and the links, such as a setup progress card. It is hidden in the rail and shown at the top of the narrow-screen drawer.
- **AppShell `collapsibleSections`**: group titles become buttons (`aria-expanded`) that show or hide their links. `collapsedSections` with `onCollapsedSectionsChange` controls them, or `defaultCollapsedSections` sets where they start. Groups don't collapse in the rail or the drawer.
- **`countTone`** on navigation links (`accent` or `danger`), for AppShell, Sidebar, Navbar and TabNav counts: accent for something to do, such as setup steps left, and danger for something waiting on you, such as new orders. A toned count keeps its colour on the current link and in the rail.
- **`Dropdown` `trigger` and `side`**: `trigger` puts your own content, such as an avatar with a name, in a plain full-width row, with `label` as its accessible name. `side="top"` opens the menu above the trigger, as from a sidebar's footer.
- **`SearchTrigger` `icon`**: a decorative icon before the label. The label now has its own `m-search-label` class.
- **`AppShell` `title`**: the current page's name for the narrow-screen header, which then reads like an app's title bar. Unlike `header`, it never shows a header on wide screens, so an app without breadcrumbs gets no header bar there.
- **`ThemeProvider` `portal="contained"`** (container scope only): menus, listboxes, popovers and navigation flyouts open in the container's overlay host instead of an element at the end of the body. Use it when an app's Mortar styles apply only inside the container, such as a stylesheet scoped to the app's Mortar root. The default stays `document`, which never lets a clipped container cut an overlay off.
- **AppShell for product dashboards**, all opt-in with default markup unchanged.
  - `banner` puts content across the top, above the sidebar and the page, such as a trial or support-access notice. The sidebar is now sticky in the shell's first grid column instead of fixed to the viewport, so a banner scrolls away rather than being covered; without a banner the shell looks the same.
  - `switcher` (also on `Sidebar`) is a slot under the brand for a workspace or location switcher.
  - `collapsible` adds a button at the bottom of the sidebar that collapses it to a 64px icon rail; `collapsed` and `onCollapsedChange` control it, or `defaultCollapsed` sets where it starts. In the rail, link names stay the links' accessible names and show as a label beside the link on hover and keyboard focus (hoverable, and Escape hides them); counts become badges, group titles become dividers, a disclosure becomes its parent's link (current when a page under it is), and the switcher is hidden. `collapseLabel` and `expandLabel` translate the button. The narrow-screen drawer is never a rail.
  - Closing the narrow-screen drawer returns focus to its menu button, also where a click does not focus a button (Safari).
  - `label` names the navigation landmark (default "Primary", as on `Sidebar`), and `menuLabel` sets the narrow-screen button's text (default "Menu").
  - `portal="contained"` keeps the narrow-screen navigation drawer inside the nearest `ThemeProvider scope="container"`, as on Modal and SlideOver, so an app whose Mortar root is a container gets the drawer in its own theme.
- **`QuantityStepper`** (Foundation › Form controls): a compact − value + control for a quantity that is only nudged, such as a basket line. Unlike NumberInput it has no text box or visible label: both buttons are in the tab order, are `aria-disabled` at a limit so focus is never lost, and the value is announced from a status region. Takes `min` (default 0), `max`, `step`, `size` (`sm` or `md`), `name` and `disabled`. On touch screens both sizes' buttons are the 44px touch target.
- **`MenuList`** (Ecommerce › Cart and checkout): a menu of things to order. Sections have sticky headings (`--m-sticky-top` offsets them under a fixed header) and each row is one button that adds one on tap, with an optional image (a missing or failed image shows the placeholder in the same box), `description`, `price` and `badge`. A row in the basket shows its `quantity`, and with `onRemove` a "Remove one" button; when that button goes, focus moves to the row's add button. `disabled` rows stay focusable and ignore activation. A group's `id` lets category tabs target it. `images="wide"` drops the row images and their column, and keeps one line of description, while the menu is narrower than 480px. An item's `tags` (`{ label, tone?: "neutral" | "success" | "warning" }[]`) are chips under the description for dietary notes and allergens, and stay visible at every width; `note` is one muted line, such as calories. `onDetails` adds a separate details button to each row. `addLabel`, `removeLabel`, `detailsLabel` and `quantityLabel` translate the built-in names.
- **`MenuList` `columns={2}`** lays each section's rows out in two columns while the menu itself is at least 720px wide; headings stay full width and sticky.
- **`SlideOver` `headerActions` and `padding="none"`.** `headerActions` puts content on the title row between the title and the close button, such as a search field; in a header narrower than 480px it takes its own row under the title. `padding="none"` removes the body's padding and scrolling so the content can be its own layout, such as two columns that scroll separately.
- **Ordering variants**, all opt-in with default markup unchanged.
  - `MenuList` `density="compact"`: a dense row with a 56px tile on every row (the photo, or the name's first letter), the tags and description on one ellipsised line with the tags first as plain text, the price at the end with `note` under it, an accent quantity badge, and outlined 44px details and remove buttons. Section headings are small uppercase labels.
  - `ShoppingCart` `stepper="start"` (with `layout="compact"`): an order line with a borderless stepper first, then the name with `meta` under it on one line each, then the price. `QuantityStepper` `variant="plain"` is that borderless stepper.
  - `Tabs` `countTone="accent"` draws counts as a badge on the brand's accent fill.
  - `SlideOver` `closeVariant="labelled"` is a 44px-high outlined close button that shows `closeLabel` as text before the icon.
  - `Input` `labelHidden` hides the label visually and keeps it as the accessible name.
  - `SegmentedControl` `layout="fill"` spans its container with equal-width, 40px-high options.
- **`SlideOver` slides in and out in both portals, and says when it has gone.** The panel enters from its edge in the new `--m-duration-panel` (280ms) with the new `--m-ease-enter`, a strong ease-out, and leaves in `--m-duration-slow` (200ms) with the new `--m-ease-leave`, which speeds up as it goes; the backdrop fades on the same timing. A contained dialog (`portal="contained"`: SlideOver, Modal and ConfirmDialog) now stays mounted, inert and marked `data-leave`, until it has eased out, instead of vanishing. `onAfterClose` is called once the panel has gone, or at once under reduced motion, so an app whose close changes the route can set `open` to false and navigate there. Under reduced motion every duration is `0ms` and nothing moves.
- **`SlideOver` `descriptionPlacement="inline"`** puts the description on the title row after the title, before `headerActions`; in a header narrower than 480px it is hidden there. A contained SlideOver's description is now also its accessible description.
- **`Button` `size="xl"`**: a 56px, 16px bold action for a full-width primary button; two plain spans as children, such as "Checkout" and a total, are set at either end. **`Input` `fieldSize="lg"`**: a 44px field with 14px text (named apart from the native `size` attribute). The price in `MenuList` `density="compact"` is 14px.
- **`shape="crisp"`**: a radius scale half of `soft` (1, 2, 4, 6 and 8px), between `square` and `soft`, for a ThemeProvider or a brand's `shape`.
- **Labels for translation.** `SlideOver` `closeLabel` (default "Close panel"); `QuantityStepper` `decreaseLabel` and `increaseLabel`; `ShoppingCart` `quantityLabel`, `decreaseLabel` and `increaseLabel` (functions of the line's name). Defaults are today's English. A bottom `SlideOver` narrower than 480px hides its description visually; it still describes the dialog.
- **`LauncherBar`** (Application › Forms and settings): a bar fixed along the bottom edge with a status line (`title`, `description`, announced when they change), an optional `icon` and `actions`, for the closed state of something that opens over the page, such as an embedded ordering widget. `tone="inverse"` reverses it and `position="static"` leaves it in the page flow. A bar narrower than 480px keeps the status line and the actions and hides `description`. The fixed bar clears the device's bottom safe area.
- **`ShoppingCart` `layout="compact"`**: one tight row per line with a QuantityStepper, for a narrow order column or basket panel; stepping below 1 removes the line, and focus moves to the next line's stepper. `CartItem` `href` and `image` are now optional in both layouts: a line without them has a plain name and no image column. Default markup is unchanged.
- **`SlideOver` as a bottom sheet.** `side="bottom"` anchors the panel to the bottom edge across the full width, where `size` sets its height; `size="full"` covers the whole page or container on either side. `header` adds content under the title row that stays in place while the body scrolls, such as Tabs or a search field. All three work with `portal="contained"`. A contained panel is never wider than its host. A bottom sheet's footer (or its body when there is no footer) clears the device's bottom safe area.
- **`ConfirmDialog` `portal="contained"`**, as on Modal and SlideOver, keeps the confirmation inside the nearest `ThemeProvider scope="container"`. With one contained dialog open over another, only the top one answers Escape and Tab.
- **`Tabs` filter mode.** `controls` names the one element every tab controls, such as a list the tabs filter; items then need no `content` and no panels are rendered. `content` is now optional on items.
- **Shadow root support for embedded widgets.** The scale tokens (spacing, radius, control height, z-index, motion) are declared on `:root, :host`, so they resolve when the stylesheet is loaded inside a shadow root. Contained dialogs read focus from their own root, so the focus trap and focus return work there, and Tabs arrow keys find their tabs inside a shadow root. `tests/browser/shadow-root.spec.mjs` checks a widget in a shadow root on a page with hostile styles; "Embedding in a shadow root" in docs/theming.md lists what works and what does not (menus and other body-portalled overlays are unstyled there).
- **`SafeArea`** (Foundation › Layout) and safe-area utilities for notched phones and installed apps ([#259](https://github.com/tonywritescode/mortar/issues/259)). `--m-safe-top`, `--m-safe-right`, `--m-safe-bottom` and `--m-safe-left` are `env(safe-area-inset-*, 0px)`. `.m-safe-area-t`, `.m-safe-area-r`, `.m-safe-area-b` and `.m-safe-area-l` pad that edge, and `SafeArea` applies them (`edges`, every edge by default). `standalone` adds `.m-safe-area-standalone`, which pads the top only in `display-mode: standalone`, so a sticky header clears the status bar in an installed app and stays flush in a browser tab. With no inset the utilities add no padding. A bottom `Banner` reads `--m-safe-bottom` instead of calling `env()` itself. Set `viewport-fit=cover` on the viewport so a device reports the insets.
- **`PrintRoot`** (Foundation › Layout): prints one region of the page and hides the rest, for a receipt, invoice or ticket. On screen it is an ordinary flow container. Under `@media print` the shell, navigation and toasts are hidden, and each active root is moved to the page on a white sheet (the brand's light paper, when it sets one) with dark ink, in both appearances. `pageSize` sets `@page` size (`"A4"`, `"80mm"`, `"A4 portrait"`); anything that is not a page size is ignored. `active` defaults to true. When several roots are mounted, set `active={false}` on the ones that should stay with the hidden page; active roots print in document order, and the last `pageSize` wins ([#260](https://github.com/tonywritescode/mortar/issues/260)).
- **Modal description and rich titles** ([#160](https://github.com/tonywritescode/mortar/issues/160)). `title` accepts a `ReactNode`, so a heading can include a badge or short meta, and a string title still works. The dialog is named by that heading (`aria-labelledby`) for both the page portal and `portal="contained"`, including when the title is a node. `description` is the subtitle under the title (phrasing content: text, links, emphasis) and is linked with `aria-describedby`. Omitting it leaves the previous heading markup. `size` is unchanged.
- **`TimeSlots`** (Foundation › Form controls): times to choose from in a booking form, such as the free slots on the day a DatePicker chose, as a grid of native radios. Values are `HH:MM` on a 24-hour clock, and labels follow `locale` (12- or 24-hour). Booked slots (`disabled`) are shown struck through and skipped by the arrow keys. `loading` shows placeholders and announces "Loading times…" while a day's availability is fetched, and `empty` is shown and announced when a day has none. Takes `name`, `hint`, `error`, `required` and `disabled`.
- **`NumberInput`** (Foundation › Form controls): a number field with − and + buttons for seats, quantities and limits. It is a WAI-ARIA spin button: Up and Down change it by `step`, Page Up and Page Down by ten steps, Home and End go to `min` and `max`, and typed text is clamped and snapped when committed. `prefix` and `suffix` add static text such as a currency or unit, and the suffix is read with the value. The buttons keep focus on the input and are `aria-disabled` at a limit, so focus is never lost. Takes `name`, `hint`, `error`, `required` and `disabled`.
- **`Rating`** (Foundation › Form controls): a star rating someone sets in review and feedback forms, built as a group of native radios, so arrow keys, forms (`name`) and screen readers behave as they do for any radio group. `max` sets the number of stars (default 5), and `labels` names each level, such as "Poor" to "Excellent". Pointing at a star previews it. Empty stars are outlined and chosen ones solid, so the state keeps 3:1 contrast. Takes `hint`, `error`, `required` and `disabled`, with the message under the legend as for RadioGroup.
- **`MultiSelect`** (Foundation › Form controls): a searchable select for several values, shown as removable chips below the input, for labels, assignees and dashboard filters. The list stays open while choosing, Backspace in an empty input removes the last value, and each chip has a Remove button. `creatable` offers typed text that matches no option as `Add "text"`, for tags or email addresses. Additions and removals are announced through a status region mounted from the start. It takes `value`/`onChange(value[])`, `name` (one hidden input per value), `empty`, `hint`, `error`, `required` and `disabled`.
- **Motion.** Overlays and controls ease between states instead of snapping, from new tokens `--m-duration-fast` (120ms), `--m-duration` (160ms), `--m-duration-slow` (200ms) and `--m-ease`. Modal and ConfirmDialog fade the backdrop and fade and slightly scale the panel; SlideOver and the mobile navigation drawer slide from their edge; Dropdown menus, Listbox and Combobox options, flyouts, Popover, the data grid's column picker and CommandPalette fade in with a small offset, and Tooltip's fade reads the same tokens. Each leaves quicker than it enters and stays mounted until it has left, through Headless UI's `transition` prop; focus moves in on open and returns to the opener on close as before. Toaster eases a new toast in, and keeps a dismissed one briefly, inert and hidden from assistive technology, while it fades out. Buttons, fields, select, Checkbox, Switch, the Slider thumb, tabs, SegmentedControl, pagination, chips and navigation links ease colour, background, border and shadow; the focus ring stays instant. Under `prefers-reduced-motion: reduce` every duration is `0ms` and the shared reduced-motion rule removes every transition, so overlays open and close at once. Static rendering is unchanged. See "Scales" in docs/theming.md.
- **`DatePicker`** and **`DateRangePicker`** (Foundation › Form controls): form fields that open a month calendar in a non-modal dialog, for booking dates, due dates and dashboard filters. Values are `YYYY-MM-DD` strings (a range is `{ start, end }`), free of time zones. The trigger is named by the label and the chosen date. The grid follows the WAI-ARIA date picker pattern: arrows by day and week, Home/End, PageUp/PageDown by month (with Shift, by year), Enter or Space to choose; focus returns to the trigger. `min`, `max` and `unavailable(date)` limit the choice, `weekStart` (Monday by default) and `locale` set the calendar, and `name` (`startName`/`endName` for a range) submits hidden inputs. DateRangePicker takes `presets` such as "Last 7 days", names its start and end days, and says which end to choose next. A Clear button appears when the field isn't required. Calendar's internal date helpers move to a shared module; its markup is unchanged.
- **`FileUpload`** (Foundation › Form controls): a drop zone with a choose button for attachments, documents and profile photos. The native file input is the control, so keyboard, screen readers, `required` and form submission (`name`) work as usual; the zone shows its focus and opens the picker on click. `accept` (extensions, MIME types, `type/*`) and `maxSize` are checked for dropped and chosen files alike, and rejected files are named in a visible message. `multiple` adds to the list instead of replacing it. Chosen files are listed with their size and a remove button; removing one moves focus to the next. Additions, removals and rejections are announced through a status region mounted from the start. It takes `files`/`onChange` (controlled), `hint`, `error` and `disabled`.
- **`Skeleton`** (Foundation › Feedback and overlays): placeholder shapes while a dashboard panel, list or card loads. `variant` is `text` (default; `lines` of body text, the last of several shorter), `block` (a chart, image or panel) or `circle` (an avatar); `width` and `height` take CSS lengths. The shapes are hidden from assistive technology and `label` (default "Loading") is read in their place; pass `label=""` to all but one skeleton in a group. The shimmer stops under reduced motion, and shapes keep an outline in forced colours.
- **`Accordion`** (Foundation › Layout): a group of collapsible sections for settings groups, advanced options, filters and long help; a single item makes a lone collapsible section. Each item is a heading (`headingLevel`, default 3) wrapping a button with `aria-expanded`. Enter or Space toggles it, and Up, Down, Home and End move between headers. By default opening one item closes the others; `multiple` lets several stay open. It takes `value`/`onChange` (controlled) or `defaultValue`. `variant="cards"` sets each item as a content card that follows the brand's `surface`. Closed panels use `hidden="until-found"`, so the browser's find-in-page opens the item that holds a match.
- **`Carousel`** (Marketing › Content and showcase): slides in a scroll-snapping row for testimonials, product images and logo strips, following the WAI-ARIA APG carousel pattern. The root is a region with `aria-roledescription="carousel"` named by `label`; each slide is a group with `aria-roledescription="slide"` labelled "N of M". Previous and next buttons wrap around, `pickers` adds a button per slide position, and swiping, trackpad scrolling and the keyboard all work. Every slide is laid out at once, so moving never changes the height. `perView` (1–4) shows several slides on wide screens and fewer on narrow ones. Autoplay is off by default; `autoplay` (milliseconds) adds a pause button, pauses while the pointer or focus is inside, and stays off under `prefers-reduced-motion`.
- **`Slider`** (Foundation › Form controls): a number, or a range with two thumbs, for price filters and pricing calculators. Pass a `[low, high]` `value` or `defaultValue` for a range; `onChange` receives the same shape. Also `min`, `max`, `step`, `formatValue` (the text beside the label and each thumb's `aria-valuetext`, such as a price), `thumbLabels` (the range thumbs' accessible names), `disabled`, `hint`, `error` and `name` (hidden inputs for a form). Each thumb follows the APG slider pattern: arrow keys, Page Up and Page Down (a tenth of the range), Home and End, a visible focus ring, and horizontal keys and dragging that follow the writing direction. The track is `--m-sunken` and the fill `--m-primary`; a square brand `shape` squares the thumb and track, and on coarse pointers each thumb's hit area is at least `--m-touch-target`.
- **An icon convention: Lucide.** Products built with Mortar use one icon library, `lucide-react`, so sites built by different agents don't each pick their own. It is an optional peer dependency, like `@react-email/components` and `@tanstack/*`: Mortar never imports or installs it, and it exports no icon set of its own. Pass a Lucide icon with no props to any icon slot (`icon`, `leadingIcon`, `trailingIcon`, an item's `icon`); the slot sizes it from `--m-icon`, colours it with `currentColor` and keeps it `aria-hidden`. Build packets carry the install line and the convention as `icons`, and `mortar packet` prints them. The agent guide, the skill, DESIGN.md and a new "Icons" section in docs/theming.md teach it, including setting one stroke weight with `LucideProvider`. A browser test (`tests/browser/icon-slots.spec.mjs`) renders Lucide icons in every icon slot, in light and dark, and checks their size, colour and alignment.
- **`mortar audit` warns when an app mixes icon libraries** (`icon-libraries`). An app that uses Mortar and imports more than one icon set (Lucide, Heroicons, Tabler, Phosphor, Radix, Feather, Font Awesome, Material, the `react-icons` sets and others) gets one warning per set, at its first import. Type-only imports, strings and emails are not counted.
- **`Tooltip`** (Foundation › Feedback and overlays): a short label beside a control on hover and keyboard focus, such as the name of an icon-only button. It shows after `delay` (300ms) on hover and at once on keyboard focus, stays while the pointer is over the trigger or the tooltip, and Escape dismisses it (WCAG 1.4.13). It describes its trigger (`aria-describedby`) unless the trigger is already named by the same text, so an icon-only Button isn't read twice. `placement` is `top` or `bottom` and flips when there is no room; it shifts back on screen near the edges. Reversed ink and paper keep full contrast in every appearance and inside inverse bands.
- **`Popover`** (Foundation › Feedback and overlays): a button that opens a small, non-modal panel anchored to it, for filters, display options, details or a short form. Focus moves into the panel when it opens; Escape or a click outside closes it and returns focus to the button. `children` may be a function of `{ close }`, so an Apply button can close it. Also `title` (names the panel), `variant`, `icon`, `iconOnly` and `align`. The test helper `accessibility()` takes `exclude` selectors; the Popover probe uses it only for Headless UI's focus sentinels.
- **Section layouts** for structural variety between products. All are optional, and default markup is unchanged.
  - `FeatureGrid` `variant="cards"` sets each item as a content card that follows the brand's `surface` (`data-variant="cards"`).
  - `FeatureSection` `layout="stacked"` centres the copy above a full-width preview (`data-layout="stacked"`); `reverse` and `offset` apply to the default split.
  - `CallToAction` `layout="inline"` is a compact band with the copy at the start and the actions at the end, wrapping under each other on narrow screens (`data-layout="inline"`). `media` still makes the split layout.
  - `Testimonial` `align="start"` reads the quote and attribution from the start edge (`data-align="start"`).
  - The agent skill and guide tell agents to vary section layouts per product as well as the look.
- **Brand shape and surface** ([#234](https://github.com/tonywritescode/mortar/pull/234)). A brand, or ThemeProvider, chooses a `shape` (`square`, `soft`, `round` or `pill`) and a `surface` (`bordered`, `raised` or `flat`), so products built from the same kit need not share one silhouette. Shape presets set the whole radius scale, and `pill` also fully rounds buttons, fields, select, segmented controls, pill tabs and pagination (`--m-radius-control`); the remaining fixed in-between corners now scale with `--m-radius`. Surface presets restyle content cards (Card, tables, lists, metric cards, pricing plans, testimonials, link cards, the contact form) through `--m-card-border`, `--m-card-fill` and `--m-card-shadow`; dialogs, menus and toasts keep their floating style, inverse bands use their own recessed fill, and the nearest provider wins. ThemeProvider writes `data-mortar-shape` and `data-mortar-surface`, takes them from its `shape` and `surface` props or `brandTokens`, and throws on any other value. The defaults (`soft`, `bordered`) render exactly as before. The brand builder sets both, any playground page takes `?shape=` and `?surface=`, and build packets tell agents to choose them per product. See "Shape and surface" in docs/theming.md.
- **Heading emphasis on section components, and brand emphasis fonts.** Section, HeaderSection, ContentSection, FeatureSection, ProcessSteps, ContactSection and CallToAction take Hero's `emphasis`: the first occurrence of the phrase in the title renders as `<em class="m-emphasis">` inside the one heading, and a phrase not in the title is ignored. They share Hero's heading helper. New optional brand fonts `fonts.emphasis` (a font-family list) and `fonts.emphasisStyle` (`normal` or `italic`), as `--m-brand-font-emphasis` and `--m-brand-font-emphasis-style`, set the phrase's font and style, for example a serif italic accent. Without them the phrase stays upright in the heading's font and the link colour, as Hero's did.
- **Richer FeatureGrid cards.** Items (`FeatureGridItem`) take optional `eyebrow`, `meta`, `href` (links the title, with the kit's visible focus ring), `footer` and `actions` (text links), for case-study and project cards. Items without them render the same markup as before.
- **Hero image captions.** A Hero `images` tile may be `{ image, caption }`; it renders as a `<figure>` with the caption under the image. Plain nodes render as before.
- **Brand text and line colours.** `ink`, `secondary`, `muted`, `line` and `lineStrong` join the brand contract (`--m-brand-{l,d}-ink`, `-secondary`, `-muted`, `-line`, `-line-strong`), so a brand with a warm or tinted page can set matching text, such as cream ink on a slate dark page. Each is optional and defaults to today's value, in the live tokens and in the inverse band, so existing brands render unchanged. `brandToCss`, `brandToStyle`, `registerBrand` and ThemeProvider `brandTokens` validate them like the other colours, and derived hover and active colours mix towards the brand's ink. The brand builder adds a "text and lines" group and checks text and secondary text on page, surface and sunken as well as muted text. `tests/tone-contrast.test.mjs` adds a warm brand that sets all five. See "Text and lines" in docs/theming.md.
- **`PlanComparison` long-form comparisons** (Marketing › Pricing), for an "us vs them" table with sentence-length values.
  - `align="start"` start-aligns values and headers and tops each row, instead of centring them (`data-align="start"`).
  - A value can be `{ included, text }`: a ✓ or ✗ mark before the text. The mark is hidden from assistive technology and the cell reads "Included: …" or "Not included: …", as boolean cells read "Included" and "Not included". The new `ComparisonValue` type names the cell union.
  - `featuredTone="accent"` tints the featured column with the brand's `--m-selected` colour and puts its header in the link colour (`data-featured-tone="accent"`). `tests/tone-contrast.test.mjs` now checks ink, secondary and link text at 4.5:1 on the selected tint, in light and dark, for every test brand.
  - A group's `label` is optional; a group without one renders no group header row.
  - `layout="flush"` drops the section's padding, top rule and width cap, and the first column's start padding, so the table lines up with a page column that sets its own width (`data-layout="flush"`).
  - The table is now named by the section title (`aria-labelledby`), and the scroll region contains its cells' screen-reader text, which could widen the page on a phone.
  - The playground's PlanComparison example has a `long` state showing the long form.
- **SwiftUI settings and editor forms** ([#123](https://github.com/tonycodes/mortar/issues/123)). `MortarForm` is a scrolling, readable-width page on Mortar's paper with pinned actions, for navigation destinations and sheets on iPhone, iPad and Mac. `MortarFormSection` (SettingsSection), `MortarTextEditor` (TextArea), `MortarPicker` (Select) and `MortarField`, which wraps any control such as a `DatePicker`, share the text field's label, required marker, hint, error and VoiceOver reading. Mac tests open and close a form with text and secure fields in a split view's detail and in a fixed-size sheet, and fail if layout doesn't settle. Those tests run on GitHub's `macos-15` and `macos-26` runners, including a resize of the actions at the largest text size. The actions choose that row or stack from the width they're offered, rather than `ViewThatFits`.
- **SwiftUI conversation and composer** ([#122](https://github.com/tonycodes/mortar/issues/122)). `MortarCommentComposer` is a compact composer that grows with its text, with an attachment action, Send or Stop while a reply streams, an optional character count, Command-Return to send and an external focus binding. `MortarConversation` shows messages in a readable column with Markdown, roles, inline choices and failed and streaming states, and pins the composer underneath. VoiceOver reads each bubble as the speaker and the prose, not the Markdown source, and each link is an action on that bubble. Their manifests (CommentComposer, ChatPreview) name them under `platforms.swiftui`; a manifest may now name one native platform before the other has the component.
- **`ChatThread` and `ChatComposer`** (Application › Chat and messaging): a live conversation pattern, the interactive counterpart of the static `ChatPreview`.
  - `ChatThread` is a focusable `role="log"` named by `label`. Each message shows a decorative `Avatar`, the author's name, an optional role ("· AI assistant") and a `<time>`. The viewer's own messages (`own`) align to the end. `content` is a slot for rendered Markdown. `status: "streaming"` shows a responding indicator until text arrives and keeps the log `aria-busy`, so a screen reader announces the finished reply instead of each token. `status: "error"` shows `error` inline with a Retry button when `onRetry` is set. `choices` and `onSelect` add quick answers under the latest message from someone else. The view stays pinned to the newest message as messages arrive or grow, unless the reader has scrolled up; then "Jump to latest" brings it back. Also `empty`, `choicesLabel`, `retryLabel`, `respondingLabel`, `latestLabel`, `id` and `className`.
  - `ChatComposer` is a labelled textarea that grows with its text, with an attach-files icon button (`onAttach(files)`, `accept`) and a send icon button. Enter sends the trimmed text, Shift+Enter adds a line, and an Enter that ends an IME composition is left to the input method. `disabled` blocks typing, attaching and sending; `loading` keeps the text editable but blocks sending while a reply streams. `suggestions` adds starter-prompt chips, which send themselves unless `onSelect` is given. Also `attachments`, `hint`, `error`, `labelVisible` and the label props.
- **`TextArea` `mono`**: monospace text for editing Markdown or code. It sets `data-mono="true"` on the textarea; without it the markup is unchanged.
- **SwiftUI app shell: groups, counts and an account footer** ([#121](https://github.com/tonycodes/mortar/issues/121)). `MortarAppShell` takes labelled `sections` (`MortarNavigationGroup`), a `count` per item, an optional brand and a sidebar `footer` for the app's account menu. Mortar draws the sidebar's selection, surface, spacing and keyboard focus ring. Changing destination now starts that destination's own navigation stack, so a screen pushed under one destination no longer stays on top of the next. The shell's type gains a `Footer` parameter, so code that names `MortarAppShell<Value, Content>` explicitly now names `MortarAppShell<Value, EmptyView, Content>`. Destination values must be unique across items and sections (debug builds assert), and a group keeps its identity by its items' values or an explicit `id:`. New Mac tests host the shell in a real window, in light and dark, narrow and wide.
- **`npm run check` validates manifest `platforms`** ([#95](https://github.com/tonycodes/mortar/issues/95)). Rule M011 rejects unknown platform keys and non-`Mortar…` type names, and, when `native/` is present, a declared SwiftUI or Compose type that the native sources do not define. `search_components` results include `platforms`.
- **Repository automation, slice 1 of [#62](https://github.com/tonycodes/mortar/issues/62).** Dependabot for npm and GitHub Actions (weekly, grouped; no auto-merge), issue forms for bug / component / theming / docs, CodeQL and dependency-review workflows, a weekly health check that opens an issue on failure, and proposed labels in `.github/LABELS.md`. Still open for a later slice: dependency auto-merge, release-please / Changesets, Claude Code Action, Scorecard, and the maintainer policy decisions listed on #62.
- **Contained overlay portals for embedded widgets** ([#101](https://github.com/tonycodes/mortar/issues/101)). `ThemeProvider scope="container"` mounts an overlay host inside its wrapper. Modal and SlideOver accept `portal="contained"` to render into that host with local backdrop bounds, focus trapping, Escape handling and the container's theme, without covering unrelated host-page controls. The default `portal="document"` is unchanged. Menus and listboxes still use the existing body-level theme portal so they are not clipped.
- **`mortar audit` flags ancestor CSS that restyles Mortar controls** (`ancestor-override`, [#107](https://github.com/tonycodes/mortar/issues/107)). An obvious local selector such as `.toolbar button` that sets background, border, typography or radius, and reaches a Mortar control under a matching host ancestor in the JSX, is an error. Layout-only rules (margin, display, flex, gap, …) and the same selector over a native control (with Mortar used elsewhere) are not flagged. Nested or ambiguous selectors stay a manual review.
- **`mortar audit` flags mis-migrated Input adornments** (`input-static-action`, `input-absolute-adornment`, [#104](https://github.com/tonycodes/mortar/issues/104)). Static text in `Input` `action` should be `prefix`/`suffix`; an absolutely positioned decorative sibling next to a labeled `Input` should be `leadingIcon`/`trailingIcon`. The Input contract and DESIGN.md document that `action` is for an attached control, not generic end content. A browser fixture checks that icons and suffixes align with the text box, not the label.
- **`mortar audit` flags block elements in phrasing-only slots** (`invalid-phrasing`, [#102](https://github.com/tonycodes/mortar/issues/102)). `Banner` `children` and `AuthLayout` `description` are rendered inside a `<p>`, so a nested `<div>`, `<p>`, heading or similar is invalid HTML. Contracts list these as `phrasingSlots` and say they are phrasing-only; the audit reports obvious block JSX in them. Keep announcements and auth descriptions as text, links or emphasis; use `Section` for full marketing blocks.
- **`mortar audit` `legacy-package` rule** ([#65](https://github.com/tonycodes/mortar/issues/65)). Flags imports and `package.json` dependencies of the retired private-registry package (see Migration). The message says to install and import `@tonycodes-ui/mortar`. A leftover `node_modules` tree for the old name does not count as installing the public package.
- **Mortar for Jetpack Compose is published to GitHub Packages** ([#95](https://github.com/tonycodes/mortar/issues/95)), as `codes.tony:mortar` at each release's version, from `https://maven.pkg.github.com/tonycodes/mortar`. A new workflow publishes after each release of main, at its tag, with the run's own `GITHUB_TOKEN`. See [Native apps](docs/native.md).
- **Native equivalents in manifests and agent tools** ([#95](https://github.com/tonycodes/mortar/issues/95)). The 15 components with SwiftUI and Compose versions declare them as `platforms` in their manifests and the catalogue. `get_component` shows them under `native` with their imports; a build packet for an iOS, iPadOS or Android brief adds `get_guide native` and a `native` section listing them; the agent skill and MCP instructions point native apps at the libraries.
- **Seven more native components** ([#95](https://github.com/tonycodes/mortar/issues/95)) in SwiftUI and Jetpack Compose: `MortarCheckbox`, `MortarRadioGroup`, `MortarSegmentedControl`, `MortarProgressBar`, `MortarDivider`, `MortarStackedList` and `MortarAppShell`, which adapts its navigation to the screen: a tab bar or bottom bar on phones, a navigation rail on medium Android windows, and a sidebar on iPad, Mac and tablets. Snapshot references for each, and entries in the playground's Native gallery.
- **Playground: Native gallery and Email preview.** `?page=native` shows each core component on the web beside its SwiftUI and Jetpack Compose snapshot references, in light, dark and large text. `?page=email` renders every email template with `renderEmail` at 375 and 600px, in three brands, beside its plain-text part. Both pass axe in light and dark at phone and desktop widths, and the email HTML is checked with them.
- **Mortar for Jetpack Compose** ([#95](https://github.com/tonycodes/mortar/issues/95)): an Android library in `native/android` for API 24 and later. `MortarTheme` provides a `MortarBrand`'s palettes, fonts and density, and `MortarButton`, `MortarBadge`, `MortarCard`, `MortarTextField`, `MortarSwitch`, `MortarAvatar`, `MortarNotice` and `MortarEmptyState` match the SwiftUI components. Paparazzi snapshot tests run in CI. Not yet published to a Maven repository. See [Native apps](docs/native.md).
- **Mortar for SwiftUI** ([#95](https://github.com/tonycodes/mortar/issues/95)): a Swift package (`Package.swift` at the repo root) for iOS 17, iPadOS 17 and macOS 14. `MortarTheme` carries a brand's palettes, fonts and density through the environment, and `MortarButton`, `MortarBadge`, `MortarCard`, `MortarTextField`, `MortarSwitch`, `MortarAvatar`, `MortarNotice` and `MortarEmptyState` mirror the web components, with button and toggle styles for plain SwiftUI controls. Snapshot tests run on an iOS simulator in CI. See [Native apps](docs/native.md).
- **Native tokens** for the coming SwiftUI and Jetpack Compose libraries ([#95](https://github.com/tonycodes/mortar/issues/95)). `MortarTokens.swift` and `MortarTokens.kt` hold the neutral light and dark palettes, densities and scales, generated from `tokens.css` by `npm run native:tokens`, and a test fails when they drift. Nothing changes in the npm package's API. See [Native apps](docs/native.md).
- **Transactional email** (`@tonycodes-ui/mortar/email`, [#91](https://github.com/tonycodes/mortar/issues/91)), built on React Email, which becomes an optional peer dependency (`@react-email/components`). The app entry point doesn't load it.
  - `emailTheme(brand?)` resolves a `BrandDefinition` to literal light-appearance colours and font stacks, as `tokens.css` does. Derived tints are computed in JS, and `oklch()`, `oklab()`, `hsl()` and `rgb()` convert to hex.
  - `EmailShell`, `EmailHeading`, `EmailText`, `EmailButton`, `EmailLink` and `EmailCode` lay out in tables, with spacing on cells so Outlook for Windows keeps it.
  - `renderEmail` returns the HTML and its plain-text alternative.
  - `EmailCallout` (Mortar's tones), `EmailDivider` and `EmailSummary` (receipt items, cost lines and total, read as rows in plain text). The callout and summary follow the shell's `dir`.
  - Templates: `VerifyEmail` (a code, a link or both), `MagicLink`, `PasswordReset`, `Invite`, `Receipt` and `Notification`. Each says why it was sent. See [Transactional email](docs/email.md).
  - Agents: `get_guide email`. A build packet for a brief about emails (receipt, invite, password reset emails…) adds the guide and an `email` section with the import and install. `mortar audit` treats `@tonycodes-ui/mortar/email` as public, checks its named imports, and adds `email-app-import` (an app component or `styles.css` in an email, naming the email component to use) and `email-peer-missing` (no `@react-email/components`). Raw tables in emails are not reported, and an email-only service isn't asked for app styles or a ThemeProvider.
  - Visual baselines for every template at 375 and 600px.
- **DataTable column priority and pinning for narrow screens** ([#77](https://github.com/tonycodes/mortar/issues/77)). `priority: "medium"` hides a column when the table is narrower than 480px and `priority: "low"` below 768px. This is the table's own width (a container query), so a table in a narrow panel collapses as it would on a phone. The first column always shows. A table with priorities keeps its truncated columns shrinking on narrow screens (down to 5rem) so the remaining columns fit instead of scrolling. `pin: "end"` keeps a column, such as row actions, at the trailing edge while the table scrolls sideways; its background follows the row's stripe, hover and selection. Tables without these props are unchanged.
- **`mortar audit` flags raw HTML elements that a Mortar component replaces** (`raw-element`, [#76](https://github.com/tonycodes/mortar/issues/76)). In an app that uses Mortar, a raw `<table>` (use DataTable or Table), `<select>`, `<textarea>`, `<dialog>`, `<progress>` or `<input>` is an error, and a raw `<button>` is a warning. Each finding names the component to use and gives its file and line. Inputs are matched by `type`, so `hidden`, `file`, `range`, `color` and `image` inputs are not reported. HTML inside strings and template literals is ignored, including concise arrow returns, `case` and `throw`, and nested templates inside `${…}`. A backtick quoted inside `${…}` does not hide a later element. The mapping is read from a new `replaces` field on each component's contract in the catalogue, so new components extend it.
- **Top navigation for application screens.** All additions are optional, and default markup is unchanged.
  - **Dropdown groups.** `Navbar` `items` and `StackedShell` `navigation` take a labelled group, `{ label, items }`, beside plain links. A group opens a panel of links (each with an optional description, icon and `current`), using the same flyout as MarketingHeader. A group holding the current page is marked current. On narrow screens it opens inside the folded menu, and choosing a link closes the menu.
  - **Bar tone.** `tone` on Navbar and StackedShell can be `"inverse"` (the other appearance, through the inverse remap) or `"accent"` (the brand's accent fill, or its gradient when it defines one). An accent bar has on-accent links and focus, an inverted primary action and outlined secondary ones. Dropdown panels keep the page's colours.
  - **Page tabs.** StackedShell `tabs` (`{ label, items }`) adds a second row of page tabs under the bar, rendered as a TabNav.
  - **Template.** A new application template, "Dashboard, top navigation" (`?recipe=stacked-dashboard`), composes StackedShell with all three.
- **Fallbacks for images that fail to load** ([#67](https://github.com/tonycodes/mortar/issues/67)). The image objects that GridList (`cover`), ProductList, ProductOverview, ProductQuickView, ShoppingCart and OrderHistory take accept `fallbackSrc` and `fallback`. If `src` fails or is empty, `fallbackSrc` is tried once. If that fails too, or there isn't one, `fallback` (any node) or a placeholder icon fills the image's reserved box, so nothing shifts. The placeholder is named by the image's `alt`, with no duplicate label. Each source is tried at most once, so a broken fallback can't loop, and a new `src` starts over. A broken Avatar photo now shows the avatar's initials or icon, and a broken LogoCloud logo shows the company name.
- **Surfaces in the brand contract.** A brand can set `paper`, `surface` and `sunken` for each appearance (`--m-brand-l-paper|surface|sunken`, `--m-brand-d-paper|surface|sunken`), for example a navy dark page. Omitted, they keep today's values, and inverse bands take them from the other appearance. Mortar's text and status colours stay fixed, so check them against tinted surfaces: the brand builder's contrast table now does ([#59](https://github.com/tonycodes/mortar/issues/59)).
- **Accent gradients.** `accentGradient` per appearance (`--m-brand-{l,d}-accent-gradient`) takes a `linear-`, `radial-` or `conic-gradient()` (or a `repeating-` form) whose stops are colours. It is painted only where a component opts in: Button and ActionLink `variant="accent"`, and `tone="accent"` on CallToAction, Hero and Banner, all with `onAccent` text. Without a gradient these paint the flat accent. The appearance exposes the fill as `--m-accent-fill` (an image, painted over `background-color: var(--m-accent)`) and `--m-inv-accent-fill` for inverse bands. On hover and active the fill takes a white or black wash chosen from the on-accent text (`--m-accent-wash`), so contrast rises instead of falling; browsers without relative colours keep the plain fill. The brand builder checks on-accent text against every stop at rest, hover and active.
- **Heading font.** Headings and component titles (page, section, hero, card, settings, sign-in, auth, post, calendar and stacked-list titles, and prose headings) read `--m-font-heading`. It is unset by default, so headings keep the font they inherit; nothing changes until you set it. A brand can set `fonts: { body, heading }` (`--m-brand-font`, `--m-brand-font-heading`), which apply wherever the brand does, including a container-scoped ThemeProvider. Tailwind gains a `font-heading` utility, and `font-sans` follows a brand's body font.
- `isBrandColour`, `isBrandGradient` and `isBrandFont` in `@tonycodes-ui/mortar/brand` check a value before you save it. Fonts accept bare `var(--name)` entries, as framework font loaders such as `next/font` hand out.
- The brand builder checks strong lines (`--m-line-strong`, control borders) at 3:1 on page, surface and sunken.
- **NetworkIllustration** ([#68](https://github.com/tonycodes/mortar/issues/68)) draws nodes and straight connections supplied as data, in a viewBox that scales to its container. Signals travel along connections that carry one, with a duration per illustration or per connection and an even stagger by default. It is decorative by default (`aria-hidden`). Given a `label`, it is one named image with an optional `description`. Colours are tokens: surface nodes with a strong-line outline, accent nodes and signals, and secondary labels. While signals move, a visible "Pause animation" button controls them, and `paused` with `onPausedChange` makes that choice controlled or shared. Signals stop automatically under `prefers-reduced-motion`, which shows the static drawing with no control, even before scripts run. They also stop while the document is hidden or the drawing is off screen. Returning never overrides the user's pause. `motion="static"` draws the same thing without motion. The animation is illustrative and never announced as live activity. It adds no dependency.
- **Landing-page composition** ([#68](https://github.com/tonycodes/mortar/issues/68)). All additions are optional, and default markup is unchanged.
  - **MarketingPage** frames a public page: a header, a `<main>` that grows to fill the viewport, and a footer. `align="center"` centres a single hero between them. The page is at least the viewport's height, and longer content scrolls rather than clipping.
  - **Hero** `emphasis` marks a phrase of the title as `<em class="m-emphasis">` inside the one heading, in the brand's link colour. The title stays a string, and a phrase that isn't in it is ignored. `note` adds supporting content below the actions, such as a note or a Notice. `wide="copy" | "preview"` gives one split column three fifths of the width.
  - **MarketingHeader** `tagline` shows a short descriptor beside the wordmark, outside the home link. It is hidden at 560px and narrower.
  - **Footer** `layout="inline"` is one compact row of brand, notes, links, copyright and legal links. It wraps without changing reading order. `description` and `columns` are now optional.
- **Split landing template** (`?recipe=split-landing`, [#68](https://github.com/tonycodes/mortar/issues/68)). A one-screen landing page composed only from public components: MarketingPage, a MarketingHeader with a tagline and the consumer's logo in the logo slot, a split Hero with an emphasised title, a Notice as supporting feedback, a NetworkIllustration, and an inline Footer. The CLI and MCP list it with the components it composes. Its browser test checks 320px reflow, 200% zoom, long text, keyboard order and visible focus in both themes, and that the emphasised phrase uses the green brand's link colour in light and dark. It also has a visual baseline.
- **Docs: marketing surfaces and illustrations** ([theming](docs/theming.md#marketing-surfaces-and-illustrations)). Shows which existing tokens a branded landing page and its SVG read (canvas, text, borders, emphasis, accent and focus), and lists the supported extension points and what is not supported. No new tokens: every role already had one. [Mortar for coding agents](docs/agents.md#the-audit) and the agent skill now say that a clean audit is not proof that a page uses only Mortar components.
- **Package metadata for npmjs presentation** ([#63](https://github.com/tonycodes/mortar/issues/63)): `keywords`, `engines.node >= 22` (matching the CLI and CI), and README badges for npm version, provenance, CI and the MIT licence. Repository and bugs URLs were already set. Remaining #63 work (Pages DNS cut-over, retiring the old registry, consumer migrations) is maintainer-side.

### Removed

- **The native kits** ([#231](https://github.com/tonywritescode/mortar/pull/231)). Mortar is web only, React and Tailwind plus email: the SwiftUI package (`Package.swift`, `native/apple`), the Jetpack Compose library (`native/android`, `codes.tony:mortar`), their workflows, `src/native-theme.ts` and `npm run native:tokens`, the `native` guide and the playground's native gallery are removed. The native entries above shipped up to v0.35.0; pin that tag (Swift) or the library version published with it (Compose) to keep using them. `get_component` and build packets no longer return `native`, catalog entries no longer carry `platforms`, and check M011 now rejects a manifest that declares `platforms`. Visual baselines are kept for Linux only, the platform CI compares on, and `test:visual` skips elsewhere. DESIGN.md gains a Scope section: a component or feature ships when a real site, dashboard or email needs it.

### Fixed

- **`SurfaceRenderer` and Kanban handle actions and motion safely.** In a spec, malformed or partial Kanban actions are dropped instead of crashing the surface. The built-in `EmptyState` turns its action into a button, from `{ label, action }` or from an action with `actionLabel`. It and `Button` show no control for an action when `onAction` is missing. Kanban with `motion="static"`, or for a viewer who prefers reduced motion, never draws the active-card aura, including on scroll.
- **Kanban `flip` and `fx`: cards and effects stay in step.** Rendering again part-way through a glide continues from where the card is instead of jumping. At a device pixel ratio of 2 the effect canvases stay the size of the board. With both on, an active card's aura ends up on the card, also when Three.js loads or the board resizes during a glide.
- **ThemeProvider `portal="contained"`: menus and flyouts opened a second time stay inside the container.** Headless UI removes a portal target once its last portal closes, and the next portal appended Mortar's overlay host to `<body>`, outside the container and its scoped styles, so a menu opened again rendered unstyled. The host now keeps a permanent hidden child, so it never empties. Its markup gains `<span hidden>`.
- **A very long malformed colour no longer stalls `emailTheme`.** Brand and palette numbers are now checked in linear time; the colours it accepts are unchanged.
- **AppShell `sidebar="panel"`: an icon logo on the rail sits at 16px**, centred in its 32px tile, as in the other brand spots. It used to stretch to the tile's edges, where the rounded corners clipped it.
- **CommandPalette shows one focus ring.** Its field's `outline: none` lost to the kit-wide `:focus-visible` ring, so a second ring was drawn inside the field's row. The row keeps the ring and the field draws none.
- **DocsShell's drawer styles no longer reach AppShell's drawer.** Both drawers used `.m-mobile-sidebar`, so DocsShell's link, group and current-page rules restyled AppShell's narrow-screen navigation, which then lost its current-page fill. DocsShell's drawer now carries its own `m-docs-drawer` class.
- **AppShell's sidebar keeps its footer in view.** The whole sidebar used to scroll, so with many links the collapse button and the footer (such as an account menu) were below the fold. Only the links scroll now, in the sidebar and in the narrow-screen drawer.
- **A contained dialog hides the rest of its container from assistive technology** while it is open, as a document dialog hides the page. That covers Modal, SlideOver, ConfirmDialog and AppShell's narrow-screen drawer with `portal="contained"`. The container's content, and any contained dialog under the open one, get `aria-hidden` until it closes. The page outside the container is untouched, so an embedded widget's host page stays usable, and live regions (`aria-live`) stay exposed.
- **SlideOver's close button shows its icon.** The × was passed as the button's content, outside an icon slot, so it had no size and the button looked empty. It now uses Button's `icon` slot with `iconOnly`; the accessible name is still "Close panel".
- **Visual polish: inconsistencies found by screenshotting every preview** in light and dark, at 390 and 1280px, with every manifest state. Each fix is central and uses tokens.
  - A disabled Checkbox, Switch or described choice mutes its label and shows a not-allowed cursor, like a disabled field; a disabled Select shows not-allowed instead of a pointer.
  - Listbox and Combobox are 16px on phones like the other fields (so iOS does not zoom on focus), mute their chevron when disabled like Select, and the Combobox chevron lines up with the Listbox and Select chevrons.
  - A disabled ButtonGroup item takes the disabled Button's sunken fill.
  - A Toast keeps at least 160px for its text and wraps its actions under it when they do not fit, instead of squeezing the text to one word a line on phones.
  - CommentComposer shows its error in the danger colour, like every other field error.
  - DataTable and DataGrid: the error notice no longer draws a second border inside the card and takes the loading state's inset; header cells sit on the card's fill, so dark mode no longer shows a black band across the top.
  - MetricGroup values line up across a row when only some metrics have an icon.
  - ProgressSteps `variant="bar"` keeps 8px between neighbouring labels (OrderHistory's "Processing" and "Shipped" ran together on phones).
  - Release and Prose lists show their bullets and numbers again under a host reset such as Tailwind's preflight.
  - PageFeedback's Yes and No buttons are shaped like the secondary Button (strong border, control radius, semibold, sunken hover).
  - The OrderSummary hint link is underlined, so it reads as a link in muted text.
  - Testimonial, LogoCloud, CallToAction and NotFound use the 20px phone gutter the other sections use; the Newsletter title uses heading leading when it wraps; the long-form PlanComparison's empty corner cell no longer takes 14em on phones.
- **MetricGroup centres its icons.** The metrics' `span` rule outranked `.m-metric-icon`, so the icon tile was a block and its icon sat in the top corner, 4px down, instead of the centre. Every icon in a MetricGroup moves to the centre of its tile; no visual baseline renders one.
- **Switch, Checkbox, Input and PasswordInput reject React children** ([#98](https://github.com/tonycodes/mortar/issues/98)). Their types no longer inherit `children` from the native input attributes (the accessible name is `label`), and a leftover child is dropped so it cannot be forwarded onto a void `<input>` and crash React. `mortar audit` reports JSX body children on components with no children slot as `unknown-prop`.
- **`mortar audit` no longer misreads apostrophes in JSX slot text as props** ([#100](https://github.com/tonycodes/mortar/issues/100)). An expression such as `footer={<>Don't have an account?</>}` was treated as if the apostrophe opened a JavaScript string, so the scanner swallowed the rest of the tag and reported false `unknown-prop` findings (`export`, `default`, `App`). Brace skipping now uses the same quote-start rule as string blanking: an apostrophe in JSX text is not a string delimiter.
- **Native buttons default to primary**, as the web Button does. `MortarButton`, `MortarButtonStyle` and `.mortar()` in SwiftUI and `MortarButton` in Compose defaulted to secondary, so a button without a variant looked different on each platform. The Native gallery showed it.
- **Pinned DataTable cells keep the forced-colours highlight.** A selected or hovered pinned cell was specific enough to paint its own background over `Highlight`, so the text stayed `HighlightText` on `--m-selected`. Those backgrounds now sit below the forced-colours rule, and still cover the stripe in ordinary colours.
- **Switch and Checkbox keep keyboard focus when their description comes and goes** ([#78](https://github.com/tonycodes/mortar/issues/78)). A description set in only one state (for example "Showing all 4 keys" when on) swapped the layout and remounted the input, so Space stopped working. Once a choice has had a description or error it keeps the described layout, and focus follows if the layout changes.
- **MetricGroup no longer clips long values on phones** ([#81](https://github.com/tonycodes/mortar/issues/81)). Below 560px metrics still sit two to a row, but a value too wide for half a row (such as "Operational" at 320px) takes a row of its own, and a value wider than the row wraps.
- **SegmentedControl no longer pushes the page sideways** ([#80](https://github.com/tonycodes/mortar/issues/80)). It is never wider than its container: options scroll inside the control, the selected option is scrolled into view on mount and on change, and the focus ring isn't clipped. Apps can drop local overflow wrappers.
- **Accent navbar sunken contrast.** `Navbar` `tone="accent"` sets `--m-sunken` from `--m-accent-wash`, the same direction as an accent button's hover, so current items, avatars and hovers on the bar stay at least 4.5:1. A wash towards the on-accent text dropped the built-in green light bar to 4.2:1.
- **Brand values are checked as colour syntax.** `brandToStyle`, `brandToCss`, `registerBrand` and `brandTokens` accepted any value made of letters, digits and brackets, so `accent: "linear-gradient(…)"` or `url(…)` passed and then failed silently in the browser. A colour is now hex, a colour name (including `transparent` and `currentcolor`), or `rgb()`, `rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, `color()`, `color-mix()`, `light-dark()` or `var()`, with nested functions checked the same way. Anything else throws an error that names the key, such as `dark.accent`.
- **The audit no longer flags brand colours as `raw-colour`.** Colours inside a `brandTokens={…}` value (and a `const` it references in the same file), the arguments of `brandToCss`, `brandToStyle` and `registerBrand`, objects typed as or satisfying `BrandDefinition`, and `--m-brand-*` values are where colours belong. Other colours in the same file are still reported.

### Changed

- **AppShell and Navbar look like an application's navigation**, as order-now's navigation prototype drew it:
  - The sidebar is 260px on the surface colour, lighter than the page, and the icon rail is 68px.
  - The brand is a flat row instead of a raised card. The mark, or a logo given as an icon, sits in a 34px tile on the primary fill. The name is 15px bold, with the workspace under it.
  - Links are 36px rows with a 10px radius and an 18px muted icon. Hover uses the sunken colour, and the current page has the primary fill (ink in a neutral brand) with on-primary text.
  - Group titles are 11px mono capitals, and counts are pills.
  - A line runs across the sidebar above the collapse button, or above the footer when there is none.
  - Navbar's links and group buttons are 36px pills with the same hover and current fill. Its group menus are compact panels of rows (a 16px muted icon, the label and an optional line under it) that open under the start of their button. MarketingHeader keeps its large menus.
  - On a phone, the header names the page in 16px semibold, beside the brand logo as a 30px tile.
  - On wide screens AppShell hides its header when it has neither `header` nor `actions`, where it only repeated the brand.
- **AppShell's narrow-screen header and drawer.** The menu button shows a menu icon, with `menuLabel` as its accessible name, and the brand's logo links home beside it. The drawer's close button shows an icon, named "Close navigation". In AppShell's drawer the brand card names the workspace, so the dialog's title is for screen readers only and the close button sits beside the card. Navbar's menu toggle shows the same icon, with "Menu" as its name.
- **Brands under a strict Content Security Policy are documented** ([#82](https://github.com/tonycodes/mortar/issues/82)). `brandTokens` and `registerBrand` inject an inline `<style>`, which `style-src 'self'` blocks, silently dropping the brand. `docs/theming.md` now shows the CSP-safe path: generate the rule with `brandToCss` at build time, import it after Mortar's styles, and pass ThemeProvider the brand name only. It also covers the options for runtime tenant brands (`'unsafe-inline'`, a hash, or serving each tenant's rule as a stylesheet).
- **`--m-line-strong` in light is `#8b8b90`** (was `#8e8e93`), and `--m-inv-line-strong` in dark with it. The old value was 2.99:1 on the default sunken surface, just under the 3:1 that control borders need.

- **Packages are published to npmjs.com.** Install with a plain `npm install @tonycodes-ui/mortar`; no registry configuration, account or token is needed. Releases are published from GitHub Actions with npm trusted publishing (OIDC, no long-lived token) and `--provenance`, so each version on npmjs.com links to the workflow run and commit that built it.
- **The playground moved to GitHub Pages**, at https://mortar.tony.codes/playground/. The site root links the playground, GitHub, npm and the docs. The package `homepage` points there.
- **Everything is free and in this repository.** The hosted Mortar Cloud preview (agent identities, OAuth MCP connections, hosted audits and planned paid plans) is retired. The kit, docs, playground and agent tooling are MIT licensed here, with no accounts, licence checks, telemetry or hosted service. GitHub maintainer review is the only review gate.

### Migration

Versions up to 0.11 of the private-registry package `@tony-ui/mortar` were published only to the previous owner-hosted registry, `https://git.tony.codes/api/packages/tony/npm/`, which will be retired. New versions are on npmjs.com only. To upgrade, remove the scope override and install from npmjs.com:

```sh
npm config delete @tony-ui:registry --location=project
npm install @tonycodes-ui/mortar@latest
```

A project that must stay on 0.11 or earlier keeps its scope override (`@tony-ui:registry=https://git.tony.codes/api/packages/tony/npm/` in `.npmrc`) while that registry remains available, or installs the archive attached to the version's [GitHub release](https://github.com/tonycodes/mortar/releases).

## Unreleased

### Added

- **Open agent tooling in the package: an MCP server and the `mortar` CLI.** They read the installed version's catalogue, contracts, examples and guides, run locally, work offline and need no account. They add no runtime dependencies. See [Mortar for coding agents](https://github.com/tonycodes/mortar/blob/main/docs/agents.md).
  - `mortar mcp` is a stdio MCP server (`claude mcp add mortar -- npx -y @tonycodes-ui/mortar mcp`) with six tools: `search_components`, `get_component` (props with types and defaults, usage notes, dependencies, marker, tested states and a JSX example), `get_build_packet` (for component names or a free-text brief: the dependency closure, imports, CSS and ThemeProvider setup, design principles, API conventions and matching page templates), `get_guide`, `list_kits` and `audit_app`.
  - `mortar search`, `component`, `packet`, `audit`, `guide` and `kits` give the same answers on the command line, with `--json`.
  - `mortar audit [path]` is a read-only static audit of an application: version range, imports and props that the installed version does not have (with 0.6 rename suggestions), invalid prop values, CSS overriding `.m-*` classes or `[data-m-component]`, raw colours beside Mortar components, a missing `styles.css` import or ThemeProvider, deep imports and local copies of Mortar source. It exits 1 when it finds errors.
  - An agent skill, `skills/mortar/SKILL.md` (`npx mortar skill`), with the workflow defaults: search, packet, compose, audit, and contribute by pull request.
- The package now also ships `AGENTS.md`, `CONTRIBUTING.md`, `TESTING.md` and the guides in `docs/`, which the tools read.

## Unreleased

### Added

- **`ErrorSummary`** (Foundation › Form controls): the problems that stopped a form submitting, listed above the form with a link to each field. Props: `errors` (`{ message; href?; target? }[]`; renders nothing when empty), `title` (default "There is a problem"), `headingLevel` (default 2), `autoFocus` (default true), `submitCount`, `id` and `className`. It is a `role="alert"` region named by its heading with `tabIndex={-1}`: it takes focus when it appears and whenever `submitCount` changes, but not while a fixed field's error clears. A link focuses its field without changing the URL hash; for a group such as a RadioGroup the checked or first radio takes focus, and the label or legend scrolls into view.
- **Checkbox `error`**: the message is announced when it appears (`role="alert"`), the box is `aria-invalid` and `aria-describedby` links the description and the error. `required` adds the decorative `*` after the label, as on Input and Select. Without these props the markup is unchanged.
- **RadioGroup `error`, `hint`, `required` and `id`**: the hint or error sits under the legend and describes the fieldset; with an error each radio is `aria-invalid`, and `required` marks every radio and adds `*` to the legend. Without these props the markup is unchanged.

### Changed

- The sign-up and other auth page templates use `ErrorSummary` and `Checkbox error` instead of a local summary and a hand-wired terms error. The terms checkbox is now `required`.

## 0.11.0 (2026-10-20)

### Added

- **Sign-in and registration building blocks** (Application UI › Sign-in and registration). See [Sign-in and registration flows](https://github.com/tonycodes/mortar/blob/main/docs/auth-flows.md).
  - `AuthLayout`: the page shell for auth screens. It renders the page's `main` and `h1` (`headingLevel`, default 1), with `logo`, `description`, `footer` and `layout="center" | "cards" | "split"`. With `split`, the `aside` sits beside the form; on narrow screens a text aside follows the form and a lone image or video is hidden.
  - `PasswordInput`: a password field with a show/hide toggle (`aria-pressed`, keeps focus), `purpose="current" | "new"` for `current-password`/`new-password` autocomplete, an optional `requirements` checklist (each item met or not met, announced only when the whole set changes) and a `strength` meter.
  - `CodeInput`: a one-time code field. It is one `autocomplete="one-time-code"` input drawn as `length` cells (default 6), so typing, Backspace, paste and autofill behave as in a text field. Digits only, or `alphanumeric`. `onChange(value)` gets the cleaned code; the optional `onComplete(code)` fires when it is full.
  - `ProviderButtons`: one secondary button per sign-in provider, as a `list` or a `grid`, optionally a named group.
- **Page templates** for sign in (card and split screen), sign up, forgot password, check your email, reset password, verify email and two-factor, with validation, error summaries, loading and success states, and resend cooldowns.

### Changed

- **SignInPanel** renders its providers with `ProviderButtons` and its divider with `Divider`. Its props are unchanged. The markup differs in three places: the providers wrapper is `div.m-provider-buttons` (was `div.m-sign-in-providers`); a provider icon is Button's `span.m-button-icon` (was `span.m-sign-in-icon`); the divider is `<div class="m-divider" role="separator" aria-label="or">` (was `<p class="m-sign-in-divider">`); it looks the same.
- The playground's "Forms and settings" category no longer lists SignInPanel; it is in the new "Sign-in and registration" category.

## 0.10.0 (2026-10-20)

### Added

- **Playground brand builder** (`?page=brand`, [open it](https://mortar.tony.codes/playground/?page=brand)): edit a brand's light and dark values, including the optional tokens, and see them live in light, dark and inverse previews with overlays. It reports WCAG contrast for on-primary, hover, active, accent, link and focus as the browser resolves them, exports the CSS rule and the `brandTokens` object, and keeps the brand in the URL so it can be shared. Playground only; the package is unchanged.

### Changed

- **Scale tokens drive component styles:** component font weights now read `--m-weight-*`, and corner radii, letter spacing and line heights that equal a scale value read `--m-radius-*`, `--m-tracking-*` and `--m-leading-*`. At the default token values nothing renders differently. Overriding a token on `:root` or a container now restyles the components inside it. Padding, gaps and margins do not read `--m-space-*` yet. See [Scales](https://github.com/tonycodes/mortar/blob/main/docs/theming.md#scales).

### Fixed

- **Runtime brands that change:** ThemeProvider renders `brandTokens` as an ordinary `<style>` beside its content instead of a hoisted stylesheet. React 19 never removes hoisted styles, so switching back to an earlier set of tokens could show the wrong brand. The stylesheet now updates in place and is removed on unmount. It is still server-rendered.

## 0.9.0 (2026-10-20)

Theming. See [Theming](https://github.com/tonycodes/mortar/blob/main/docs/theming.md).

### Added

- **Brand contract:** a brand declares only `--m-brand-l-*` and `--m-brand-d-*`. Light, dark and inverse sections resolve from it. Hover, active, selected, accent, focus and link derive from `primary` when omitted, so a complete brand can be four values.
- **Runtime brands:** `ThemeProvider` accepts `brandTokens` and any brand name. The brand renders as a hoisted, server-rendered stylesheet that overlays share, and its values are validated so tenant data cannot inject CSS. `@tonycodes-ui/mortar/brand` exports `brandToCss`, `brandToStyle` and `registerBrand`.
- **Scale tokens:** `--m-weight-*`, `--m-tracking-*`, `--m-leading-*`, `--m-space-*`, `--m-radius-xs` and `--m-radius-xl`.
- **Tailwind:** `info`, `secondary`, `selected` and `link` colours, `rounded-m*`, `shadow-float`, `tracking-display|heading|caps`, and font weights that follow the tokens.

### Changed

- **No dark flash:** before `data-mortar-appearance` is set (server rendering, or no JavaScript), Mortar follows the operating system's colour scheme. Set `data-mortar-appearance="light"` on `<html>` to keep the old always-light start.
- **Green in dark mode:** primary buttons use mint `#6ee7b7` with dark text, as green's inverse sections already did, instead of dark green `#047857`. Each brand now has one dark-side primary, and mint has 3:1 or more contrast against the black page where dark green had 2.7:1. Everything else in neutral and green is unchanged.
- **Baseline policy 1.4.0:** M009 now requires brands to declare only the brand contract and each appearance to resolve the accent pair and its inverse.

### Fixed

- **Branded element in a dark page:** a `data-mortar-brand` element inside a dark page without its own `data-mortar-appearance` now resolves dark. Before, it got light-mode accent, focus and link colours.
- **Density in nested containers:** a container nested in a compact or spacious one keeps that density unless it sets its own. `density="comfortable"` now sets the comfortable sizes explicitly, instead of relying on the light appearance to reset them.

## 0.8.0 (2026-10-20)

- **Component marker:** the root element of every exported component now carries `data-m-component="<ExportName>"`, not only the marketing sections. It is a hook for tests and consumers, not for styles. Dialogs mark their dialog root. No other markup changes.
- **Prose:** prose styles now stop at nested component roots (`[data-m-component]`) instead of at any element with an `m-` class, so a utility class such as `m-4` inside prose no longer opts that element out.

### Internal

- **Playground:** page templates load on demand, and React and Headless UI get their own chunks, so the main chunk drops from 821 kB to 320 kB. The published package is unchanged.

## 0.7.0 (2026-10-19)

Additive: no exports removed, no prop types narrowed, and every default renders unchanged.

### Marketing

- **Hero:** a phone mockup (new `MockWindow variant="phone"`), image tiles (`images`) and an angled image (`layout="angled"`).
- **FeatureSection:** an `offset` screenshot. A code example is a composition with `CodeBlock`.
- **BentoGrid:** a section `tone` and tall tiles through the item `rowSpan`.
- **StatGroup:** a `background` image band, and `layout="timeline" | "stepped"`.
- **Pricing:** four tiers, and an `extra` full-width tier band (new `PricingExtra` type).
- **ContentSection:** `stats` and a `testimonial`.
- **NotFound:** a `background` image.
- **MarketingHeader:** `layout="center"`, and `mobileMenu="panel"` for a full-screen menu dialog.
- **Flyout:** `layout="columns" | "full"`.
- **Footer:** `layout="center"` and a `newsletter` row.
- **Banner:** `variant="floating"`, and `placement="bottom"`, which can always be dismissed.
- **Newsletter:** `layout="center"` and `variant="panel"`.
- **ContactSection:** a `media` image and `offices`. The form is optional.
- **TeamGrid:** `layout="large" | "list"`.
- **PostList:** a `featured` post.
- **TestimonialGrid:** `layout="grid"` and a `featured` testimonial.

### Ecommerce and application

- **Calendar:** `agenda`, a small calendar with the selected day's meetings, and `CalendarEvent.media`.
- **ProgressSteps:** `variant="bar"`, and `navigation={false}` for status trackers.
- **OrderHistory:** `Order.progress`.
- **ShoppingCart:** a `summary` slot and `related` products.
- **OrderSummary:** line `hint`.
- **ProductReviews:** `avatars`.
- **ProductList:** `variant="overlay"`.
- **DescriptionList:** `variant="striped"`.
- **StackedList:** an item `meta` column and `chevrons`.

### Fixed

- Dismissing a component no longer drops focus to the page body when the next focusable element is inside a closed `<details>`.

### Internal

- The stylesheet is split into one file per family (foundation, overlays, application, data, calendar, marketing, docs, ecommerce), with one section per component. Rendering is unchanged. `@tonycodes-ui/mortar/styles.css` is still the only entry point.

## 0.6.0 (2026-10-19)

**Breaking.** Every component now follows one set of API conventions ([DESIGN.md](https://github.com/tonycodes/mortar/blob/main/DESIGN.md#api-conventions)). Old prop names were removed rather than aliased. **See [Migrating to 0.6](https://github.com/tonycodes/mortar/blob/main/docs/migrating-to-0.6.md)** for every old → new change.

### Added

- **TabNav:** tabs that are page links.
- **SectionHeading:** a `tabs` row.
- **EmptyState:** `dashed`, `align`, `headingLevel` and starting-point `children`. `description` is optional.
- **Avatar:** an icon `placeholder`, `statusPosition` and `decorative`.
- **Grouping:** Table `groups` and DataTable `groupBy` (sorting stays within each group).
- **MetricGroup:** `trend`, `previous` and `variant="cards"`.
- **GridList:** `details` and split actions.
- **Hero:** `background`.
- **FAQ:** `center` and `grid` layouts.
- **Pricing:** `layout="detailed"`.
- **StatGroup:** descriptions.
- **LogoCloud:** `grid` and `split` layouts.
- **ProductList:** cards with swatches and actions.
- **ProductOverview:** `gallery="grid"`.
- **OrderHistory:** quick actions.
- **Everywhere:** `className` on every component root, `id` on every section-level component, and `headingLevel` (1–6) wherever a heading was hard-coded.
- **Exported types:** `XProps` for each component, plus `HeadingLevel`, `LinkItem` and `ItemGroup`.

### Fixed

- **Themes:** menus, listboxes, popovers and dialogs inside `ThemeProvider scope="container"` keep the container's theme and focus ring. A light container inside a dark page stays light.
- **ThemeProvider:** a nested provider keeps the router adapter, and server rendering no longer causes a hydration mismatch.
- **Focus no longer drops to the page body:**
  - on loading buttons
  - at either end of Pagination
  - when dismissing a Toast, Notice or Banner
  - when removing a FilterChip, cart line or filter
- **Screen readers:**
  - errors on Input, Select, TextArea, Listbox and Combobox are announced
  - status messages use persistent live regions
  - a toast is announced once
  - the composer announces its count only near the limit
- **Tabs:** stay reachable when the value matches no tab, and follow right-to-left arrow keys. CodeTabs supports Home/End.
- **DataTable:** select-all keeps selections made on other pages.
- **Calendar:** switching view shows the current date, it follows a changed `selected` prop, and week event names are spaced.
- **ProductFilters:** Clear all clears every facet.
- **ProductOverview:** the gallery resets when its images change, and the add button submits the form.
- **Pricing:** no longer mixes annual and monthly prices.
- **Accessibility:**
  - PlanComparison reads "Included"/"Not included".
  - MarketingHeader no longer creates duplicate ids.
  - Menu buttons pass label-in-name.
  - Sidebar and DocsShell group labels are no longer headings.
- **CSS:**
  - link colour no longer leaks under the green brand
  - stripes no longer hide selected rows
  - selected states are visible in forced-colours mode
  - component styles no longer leak into slot content
  - tab-panel padding is scoped to Mortar's tabs

### Internal

- **Manifests:** they hold only the hand-written contract. `npm run catalog` generates each entry's version, fingerprints and `contract.propTypes` from TypeScript into `catalog.json`.
- **Baseline policy 1.3.0:** adds M010, which requires manifest dependencies to match what each component renders.
- **Releases:** a merged version bump publishes automatically ([CONTRIBUTING.md](https://github.com/tonycodes/mortar/blob/main/CONTRIBUTING.md)).

## 0.5.0 (2026-10-18)

- **AttachmentList:** file rows with an accessible download link.
- **CallToAction:** `media`.
- **NotFound:** illustration.
- **SignInPanel:** `aside`.
- **MetricGroup:** icons.
- **Toast:** `secondaryAction`.
- **PageHeading:** `meta` and `avatar`.
- **CommandPalette:** item icons.

## 0.4.0

- **Info tone:** `Tone` gains `info`, backed by `--m-info` tokens. Every status tone meets 4.5:1 on every background.
- **Toast:** leading avatars.
- **ActivityFeed:** actors and comments.
- **StackedList:** groups with sticky headings.
- **SlideOver:** `lg` and `xl` sizes.
- **Testimonial:** logo and avatar.
- **TeamGrid:** bios and profile links.
- **Footer:** social links.
- **Fixed:** restored contract docs for Input and AppShell props that were missing from the 0.2.0 and 0.3.0 catalogues.

## 0.3.0

- **Calendar:** week, day and year views, with events gaining start and end times.
- **CommentComposer:** a new component.
- **Dropdown:** icons, descriptions and sections.
- **Button:** sizes and icons.
- **Notice:** actions and dismiss.
- **Tabs:** counts and icons.
- **Pagination:** numbered pages.
- **EmptyState:** icons.
- **Checkbox and Switch:** descriptions.
- **RadioGroup:** cards and swatches.
- **Navigation:** expandable groups.
- **Avatar:** `xs` and `xl` sizes.

## 0.2.0

- **Components:** 107 components across five kits, up from 80. Ecommerce is a new kit.
- **Marketing:** inverse tones, accent tokens, flyouts, and HeaderSection, ContentSection and Banner.
- **Foundation:** Divider, Card, ButtonGroup, MediaObject, Fieldset, Listbox and Combobox.
- **Application:** DescriptionList, GridList, SectionHeading, Breadcrumbs, Sidebar, Navbar, ActionPanel, Calendar and StackedShell.
- **Playground:** browse by kit and category, a Preview/Code switch, and ten page templates.

## 0.1.0

- First release.
