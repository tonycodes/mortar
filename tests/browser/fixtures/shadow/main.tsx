// An embedded widget as a third-party site would load it: Mortar's stylesheet
// and a container-scoped ThemeProvider inside an open shadow root, on a page
// that has its own styles and none of Mortar's.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  ConfirmDialog,
  Dropdown,
  LauncherBar,
  MenuList,
  QuantityStepper,
  SlideOver,
  Tabs,
  ThemeProvider,
} from "../../../../src/index.js";
import css from "../../../../playground/styles.css?inline";

const host = document.getElementById("widget-host");
if (!host) throw new Error("missing widget host");
const shadow = host.attachShadow({ mode: "open" });
const style = document.createElement("style");
// The widget frame: a bar along the bottom when closed, the viewport when open.
style.textContent = `${css}
.widget{position:fixed;inset:auto 0 0;z-index:1000}
.widget:not(.widget-open){padding-bottom:env(safe-area-inset-bottom,0px)}
.widget-open{inset:0}`;
const mount = document.createElement("div");
shadow.append(style, mount);

const dishes = [
  { id: "margherita", name: "Margherita", price: "£9.50", course: "mains" },
  { id: "soda", name: "Blood orange soda", price: "£3.00", course: "drinks" },
];

function Widget() {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [course, setCourse] = useState("all");
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [choice, setChoice] = useState("none");
  const count = Object.values(basket).reduce((n, q) => n + q, 0);
  const step = (id: string, by: number) =>
    setBasket((current) => ({ ...current, [id]: (current[id] ?? 0) + by }));
  return (
    <ThemeProvider
      scope="container"
      appearance="dark"
      className={open ? "widget widget-open" : "widget"}
    >
      <>
        <LauncherBar
          label="Order online"
          position="static"
          title={count ? `${count} in basket` : "Open until 10pm"}
          description="Northwind Kitchen"
          actions={<Button onClick={() => setOpen(true)}>Order now</Button>}
        />
        <SlideOver
          open={open}
          onClose={() => setOpen(false)}
          title="Northwind Kitchen"
          side="bottom"
          size="full"
          portal="contained"
          header={
            <Tabs
              label="Menu sections"
              variant="pills"
              controls="shadow-menu"
              value={course}
              onChange={setCourse}
              items={[
                { id: "all", label: "All" },
                { id: "mains", label: "Mains" },
                { id: "drinks", label: "Drinks" },
              ]}
            />
          }
          actions={
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              Clear basket
            </Button>
          }
        >
          <div id="shadow-menu" role="tabpanel" aria-label="Dishes">
            <MenuList
              label="Menu"
              images="wide"
              groups={[
                {
                  label: "Dishes",
                  items: dishes
                    .filter((d) => course === "all" || d.course === course)
                    .map((d) => ({
                      ...d,
                      image: { src: "", alt: "" },
                      quantity: basket[d.id],
                    })),
                },
              ]}
              onAdd={(id) => step(id, 1)}
              onRemove={(id) => step(id, -1)}
            />
          </div>
          <QuantityStepper
            label="Margherita quantity"
            value={basket.margherita ?? 0}
            onChange={(value) =>
              setBasket((current) => ({ ...current, margherita: value }))
            }
          />
          <Dropdown
            label="More"
            items={[
              { label: "Allergens", onSelect: () => setChoice("allergens") },
            ]}
          />
          <output aria-label="Menu choice">{choice}</output>
        </SlideOver>
        <ConfirmDialog
          open={confirming}
          onClose={() => setConfirming(false)}
          onConfirm={() => {
            setBasket({});
            setConfirming(false);
          }}
          title="Clear your basket?"
          description="This removes every item."
          confirmLabel="Clear"
          portal="contained"
        />
      </>
    </ThemeProvider>
  );
}

createRoot(mount).render(<Widget />);
