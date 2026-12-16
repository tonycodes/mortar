import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AppShell,
  DocsShell,
  Sidebar,
  type NavigationItem,
} from "../../../../src/index.js";
import "../../../../playground/styles.css";

// Nested navigation as an app wires it: the hash is the current page.
function tree(current: string): NavigationItem[] {
  const page = (
    label: string,
    href: string,
    children?: NavigationItem[],
  ): NavigationItem => ({ label, href, current: href === current, children });
  return [
    page("Home", "#home"),
    page("Guides", "#guides", [
      page("Deploy", "#deploy", [
        page("Advanced", "#advanced", [page("Rollbacks", "#rollbacks")]),
        page("Regions", "#regions"),
      ]),
      page("Domains", "#domains"),
    ]),
    {
      label: "Team",
      href: "#",
      children: [page("People", "#people")],
    },
  ];
}

function useHash() {
  const [hash, setHash] = useState(location.hash || "#home");
  useEffect(() => {
    const update = () => setHash(location.hash || "#home");
    addEventListener("hashchange", update);
    return () => removeEventListener("hashchange", update);
  }, []);
  return hash;
}

function Controlled({ navigation }: { navigation: NavigationItem[] }) {
  const [open, setOpen] = useState<string[]>([]);
  return (
    <>
      <Sidebar
        navigation={navigation}
        openItems={open}
        onOpenItemsChange={setOpen}
      />
      <output aria-label="Open items">{open.join(" ")}</output>
      <button type="button" onClick={() => setOpen([])}>
        Close all
      </button>
    </>
  );
}

function Fixture() {
  const params = new URLSearchParams(location.search);
  const navigation = tree(useHash());
  const groups = [{ label: "Docs", items: navigation }];
  switch (params.get("case")) {
    case "controlled":
      return <Controlled navigation={navigation} />;
    case "remember":
      return <Sidebar navigation={navigation} rememberOpenItems="docs-nav" />;
    case "app":
      return (
        <AppShell
          brand="Northwind"
          navigation={navigation}
          rememberOpenItems="app-nav"
        >
          <h1>Page</h1>
        </AppShell>
      );
    case "docs":
      return (
        <DocsShell
          brand="Northwind"
          navigation={groups}
          rememberOpenItems="docs-shell-nav"
        >
          <h1>Page</h1>
        </DocsShell>
      );
    default:
      return <Sidebar navigation={navigation} />;
  }
}

const root = document.getElementById("root");
if (!root) throw new Error("missing fixture root");
createRoot(root).render(
  <div data-mortar="">
    <Fixture />
  </div>,
);
