# Visual baseline proposals

Accepted regression references for `npm run test:visual`. Baselines are Linux only (Ubuntu 24.04, as in CI). A PR that changes them proposes new references, which apply only once the maintainer accepts that PR. Required CI compares images and never updates them; see [TESTING.md](../../TESTING.md#visual-baselines).

The first Linux images were rendered on Ubuntu 24.04 by [candidate run 38596920983](https://github.com/tonycodes/mortar/actions/runs/38596920983). They use the committed production playground and default neutral brand.

The nine components and two templates added later (Button, Tabs, TabNav, DataTable, Calendar, Pricing, Hero, ProductOverview, ShoppingCart, `saas-landing`, `cart-page`) were rendered for Linux by [candidate run 39311215642](https://github.com/tonycodes/mortar/actions/runs/39311215642).

The fourteen email images (`email-<template>-375` and `email-<template>-600`, [#91](https://github.com/tonycodes/mortar/issues/91)) render each template from `@tonycodes-ui/mortar/email` as a mail client shows it, light only. The first twelve were rendered by [candidate run 42249173108](https://github.com/tonycodes/mortar/actions/runs/42249173108). The two `welcome` images ([#299](https://github.com/tonycodes/mortar/issues/299)) were rendered by [candidate run 47835334014](https://github.com/tonycodes/mortar/actions/runs/47835334014).

The two `email-billing` images ([#300](https://github.com/tonycodes/mortar/issues/300)) were rendered by [candidate run 47836273222](https://github.com/tonycodes/mortar/actions/runs/47836273222).

The eight `kanban` images ([#321](https://github.com/tonycodes/mortar/issues/321)) show the agent board in light and dark: the board at 1280px (Done collapsed, Blocked empty), the phone stack at 390px, Done expanded, and keyboard focus moved onto a long title. They were rendered by [candidate run 48630869096](https://github.com/tonycodes/mortar/actions/runs/48630869096).

The six `workbench` images ([#334](https://github.com/tonycodes/mortar/pull/334)) show the support queue in light and dark: the list beside the detail at 1280px, the phone stack at 390px, and the detail reached by a keyboard pick on a phone. They were rendered by [candidate run 49559285335](https://github.com/tonycodes/mortar/actions/runs/49559285335).

### AppShell-dark-1280

![AppShell-dark-1280](baselines/linux/AppShell-dark-1280.png)

### AppShell-dark-390

![AppShell-dark-390](baselines/linux/AppShell-dark-390.png)

### AppShell-light-1280

![AppShell-light-1280](baselines/linux/AppShell-light-1280.png)

### AppShell-light-390

![AppShell-light-390](baselines/linux/AppShell-light-390.png)

### ConfirmDialog-dark-1280

![ConfirmDialog-dark-1280](baselines/linux/ConfirmDialog-dark-1280.png)

### ConfirmDialog-dark-390

![ConfirmDialog-dark-390](baselines/linux/ConfirmDialog-dark-390.png)

### ConfirmDialog-light-1280

![ConfirmDialog-light-1280](baselines/linux/ConfirmDialog-light-1280.png)

### ConfirmDialog-light-390

![ConfirmDialog-light-390](baselines/linux/ConfirmDialog-light-390.png)

### DocsShell-dark-1280

![DocsShell-dark-1280](baselines/linux/DocsShell-dark-1280.png)

### DocsShell-dark-390

![DocsShell-dark-390](baselines/linux/DocsShell-dark-390.png)

### DocsShell-light-1280

![DocsShell-light-1280](baselines/linux/DocsShell-light-1280.png)

### DocsShell-light-390

![DocsShell-light-390](baselines/linux/DocsShell-light-390.png)

### PlanComparison-dark-1280

![PlanComparison-dark-1280](baselines/linux/PlanComparison-dark-1280.png)

### PlanComparison-dark-390

![PlanComparison-dark-390](baselines/linux/PlanComparison-dark-390.png)

### PlanComparison-light-1280

![PlanComparison-light-1280](baselines/linux/PlanComparison-light-1280.png)

### PlanComparison-light-390

![PlanComparison-light-390](baselines/linux/PlanComparison-light-390.png)

### kanban-board-dark

![kanban-board-dark](baselines/linux/kanban-board-dark.png)

### kanban-board-light

![kanban-board-light](baselines/linux/kanban-board-light.png)

### kanban-expanded-dark

![kanban-expanded-dark](baselines/linux/kanban-expanded-dark.png)

### kanban-expanded-light

![kanban-expanded-light](baselines/linux/kanban-expanded-light.png)

### kanban-focus-dark

![kanban-focus-dark](baselines/linux/kanban-focus-dark.png)

### kanban-focus-light

![kanban-focus-light](baselines/linux/kanban-focus-light.png)

### kanban-phone-dark

![kanban-phone-dark](baselines/linux/kanban-phone-dark.png)

### kanban-phone-light

![kanban-phone-light](baselines/linux/kanban-phone-light.png)

### workbench-phone-dark

![workbench-phone-dark](baselines/linux/workbench-phone-dark.png)

### workbench-phone-light

![workbench-phone-light](baselines/linux/workbench-phone-light.png)

### workbench-picked-dark

![workbench-picked-dark](baselines/linux/workbench-picked-dark.png)

### workbench-picked-light

![workbench-picked-light](baselines/linux/workbench-picked-light.png)

### workbench-wide-dark

![workbench-wide-dark](baselines/linux/workbench-wide-dark.png)

### workbench-wide-light

![workbench-wide-light](baselines/linux/workbench-wide-light.png)
