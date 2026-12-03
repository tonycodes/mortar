import { StateFixture } from "./StateFixture.js";
import { useState, type ReactNode } from "react";
import * as UI from "../src/index.js";

/** Fixtures for the ecommerce kit. Product art is inline SVG so previews never hit the network. */

const art = (shape: string, fill: string, tone = "f1efe9") =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'><rect width='400' height='400' fill='#${tone}'/>${shape.replaceAll("FILL", `#${fill}`)}</svg>`,
  )}`;
const tote = (fill: string, tone?: string) =>
  art(
    "<path d='M140 150c0-40 25-62 60-62s60 22 60 62' fill='none' stroke='#5b4a36' stroke-width='12'/><path d='M100 150h200l-18 170H118z' fill='FILL'/>",
    fill,
    tone,
  );
const mug = (fill: string) =>
  art(
    "<path d='M120 130h140v150a30 30 0 0 1-30 30h-80a30 30 0 0 1-30-30z' fill='FILL'/><path d='M260 170h20a30 30 0 0 1 0 60h-20' fill='none' stroke='FILL' stroke-width='16'/>",
    fill,
  );
const shirt = (fill: string) =>
  art(
    "<path d='M150 100l-60 40 25 45 30-15v150h110V170l30 15 25-45-60-40c-10 20-25 30-50 30s-40-10-50-30z' fill='FILL'/>",
    fill,
  );

export const products: UI.ProductCard[] = [
  {
    id: "tote",
    name: "Canvas tote",
    href: "#tote",
    price: "£32",
    meta: "Natural",
    badge: "New",
    image: {
      src: tote("d9c9a8"),
      alt: "Natural canvas tote bag with leather handles",
    },
  },
  {
    id: "mug",
    name: "Stoneware mug",
    href: "#mug",
    price: "£18",
    meta: "Sage",
    image: { src: mug("9fb5a0"), alt: "Sage green stoneware mug" },
  },
  {
    id: "tee",
    name: "Organic tee",
    href: "#tee",
    price: "£28",
    meta: "Charcoal",
    image: { src: shirt("3d3f45"), alt: "Charcoal organic cotton t-shirt" },
  },
  {
    id: "tote-black",
    name: "Canvas tote",
    href: "#tote-black",
    price: "£32",
    meta: "Black",
    image: {
      src: tote("26262a"),
      alt: "Black canvas tote bag with leather handles",
    },
  },
];

/** Suggestions under a bag; names differ from the bag's lines. */
const relatedProducts: UI.ProductCard[] = [
  {
    id: "market-bag",
    name: "Market bag",
    href: "#market-bag",
    price: "£24",
    meta: "Olive",
    image: { src: tote("7d8a5a"), alt: "Olive canvas market bag" },
  },
  {
    id: "espresso-cup",
    name: "Espresso cup",
    href: "#espresso-cup",
    price: "£12",
    meta: "Chalk",
    image: { src: mug("e7e2d6"), alt: "Chalk white espresso cup" },
  },
  {
    id: "linen-shirt",
    name: "Linen shirt",
    href: "#linen-shirt",
    price: "£54",
    meta: "Sand",
    image: { src: shirt("c9b28f"), alt: "Sand linen shirt" },
  },
  {
    id: "travel-mug",
    name: "Travel mug",
    href: "#travel-mug",
    price: "£22",
    meta: "Ink",
    image: { src: mug("2f3b52"), alt: "Ink blue travel mug" },
  },
];

const extendedCart: UI.CartItem[] = [
  {
    id: "tee",
    name: "Organic tee",
    href: "#tee",
    price: "£28",
    quantity: 1,
    meta: "Charcoal · Medium",
    stock: "In stock",
    image: products[2].image,
  },
];

const extendedSummary = (
  <UI.OrderSummary
    title="Your order"
    lines={[
      { label: "Subtotal", value: "£28.00" },
      {
        label: "Shipping estimate",
        value: "£4.95",
        hint: <a href="#shipping">How shipping is worked out</a>,
      },
      {
        label: "Tax estimate",
        value: "£4.67",
        hint: "VAT at 20%, confirmed at checkout",
      },
    ]}
    total={{ label: "Order total", value: "£32.95" }}
    action={<UI.Button>Checkout</UI.Button>}
  />
);

const dish = (fill: string) =>
  art(
    "<circle cx='200' cy='200' r='130' fill='#fbfaf7'/><circle cx='200' cy='200' r='96' fill='FILL'/>",
    fill,
  );
const menuGroups = [
  {
    id: "menu-pizza",
    label: "Pizza",
    items: [
      {
        id: "margherita",
        name: "Margherita",
        description: "Tomato, fior di latte and basil.",
        price: "£9.50",
        badge: "Popular",
        tags: [
          { label: "Vegetarian", tone: "success" as const },
          { label: "Contains gluten", tone: "warning" as const },
          { label: "Contains milk", tone: "warning" as const },
        ],
        note: "820 kcal",
        image: { src: dish("d9482b"), alt: "" },
      },
      {
        id: "nduja",
        name: "Nduja and honey",
        description: "Spicy sausage, mozzarella and hot honey.",
        price: "£12.00",
        // A missing photo shows the placeholder in the same box.
        image: { src: "", alt: "" },
      },
    ],
  },
  {
    id: "menu-sides",
    label: "Sides and drinks",
    items: [
      {
        id: "garlic-bread",
        name: "Garlic bread",
        price: "£4.50",
      },
      {
        id: "tiramisu",
        name: "Tiramisu",
        price: "£6.00",
        badge: "Sold out",
        disabled: true,
      },
      {
        id: "soda",
        name: "Blood orange soda",
        price: "£3.00",
      },
    ],
  },
];
const basketLines: UI.CartItem[] = [
  {
    id: "margherita",
    name: "Margherita",
    price: "£19.00",
    quantity: 2,
    meta: "Extra basil",
    image: { src: dish("d9482b"), alt: "" },
  },
  { id: "garlic-bread", name: "Garlic bread", price: "£4.50", quantity: 1 },
];

/** Category per product id, for templates that filter the list. */
export const productCategory: Record<string, string> = {
  tote: "bags",
  "tote-black": "bags",
  mug: "kitchen",
  tee: "clothing",
};

export const toteImages: UI.ProductImage[] = [
  { src: tote("d9c9a8"), alt: "Natural canvas tote bag, front" },
  { src: tote("d9c9a8", "e4e1d8"), alt: "Natural canvas tote bag, in use" },
  { src: tote("26262a"), alt: "Black canvas tote bag, front" },
];

/** The black tote's own photos: choosing Black swaps the gallery. */
export const blackToteImages: UI.ProductImage[] = [
  { src: tote("26262a"), alt: "Black canvas tote bag, front" },
  { src: tote("26262a", "e4e1d8"), alt: "Black canvas tote bag, in use" },
];

export const cartItems: UI.CartItem[] = [
  {
    id: "tote",
    name: "Canvas tote",
    href: "#tote",
    price: "£32",
    quantity: 1,
    meta: "Natural · Large",
    stock: "In stock",
    image: products[0].image,
  },
  {
    id: "mug",
    name: "Stoneware mug",
    href: "#mug",
    price: "£18",
    quantity: 2,
    meta: "Sage",
    stock: "Ships in 3–4 days",
    image: products[1].image,
  },
];

export const facets: UI.FilterFacet[] = [
  {
    id: "colour",
    label: "Colour",
    options: [
      { value: "black", label: "Black", count: 12 },
      { value: "natural", label: "Natural", count: 9 },
      { value: "sage", label: "Sage", count: 4 },
      { value: "charcoal", label: "Charcoal", count: 6 },
    ],
  },
  {
    id: "category",
    label: "Category",
    options: [
      { value: "bags", label: "Bags", count: 14 },
      { value: "kitchen", label: "Kitchen", count: 8 },
      { value: "clothing", label: "Clothing", count: 11 },
    ],
  },
];

export const reviews: UI.Review[] = [
  {
    id: "r1",
    author: "Ana K.",
    rating: 5,
    date: "2 September 2026",
    title: "Holds everything",
    body: "Laptop, lunch and a jumper, and it still looks smart after a month of commuting.",
  },
  {
    id: "r2",
    author: "Tom C.",
    rating: 4,
    date: "18 August 2026",
    title: "Great bag, short handles",
    body: "Lovely canvas. The handles are a little short to wear over a winter coat.",
  },
];

export const orders: UI.Order[] = [
  {
    id: "o1",
    number: "WU88191111",
    date: "6 October 2026",
    total: "£82.95",
    status: "Delivered on 9 October 2026",
    href: "#order-1",
    items: [
      {
        id: "tote",
        name: "Canvas tote",
        image: products[0].image,
        quantity: 1,
        price: "£32",
        href: "#tote",
      },
      {
        id: "mug",
        name: "Stoneware mug",
        image: products[1].image,
        quantity: 2,
        price: "£36",
        href: "#mug",
      },
    ],
  },
  {
    id: "o2",
    number: "WU88191009",
    date: "12 September 2026",
    total: "£28.00",
    status: "Delivered on 15 September 2026",
    href: "#order-2",
    items: [
      {
        id: "tee",
        name: "Organic tee",
        image: products[2].image,
        quantity: 1,
        price: "£28",
        href: "#tee",
      },
    ],
  },
];

export function EcommerceCase({ name }: { name: string }) {
  const [selected, setSelected] = useState<Record<string, string>>({
    colour: "natural",
    size: "large",
  });
  const [added, setAdded] = useState(0);
  const [items, setItems] = useState(cartItems);
  const [extended, setExtended] = useState(extendedCart);
  const [quick, setQuick] = useState(false);
  const [basket, setBasket] = useState(basketLines);
  const [menu, setMenu] = useState<Record<string, number>>({ margherita: 1 });
  const [menuDetails, setMenuDetails] = useState("");
  const [orderLines, setOrderLines] = useState([
    {
      id: "margherita",
      name: "Margherita",
      meta: "Extra basil, no olives",
      price: "£19.00",
      quantity: 2,
    },
    { id: "soda", name: "Blood orange soda", price: "£3.00", quantity: 1 },
  ]);
  const menuStep = (id: string, by: number) =>
    setMenu((current) => ({ ...current, [id]: (current[id] ?? 0) + by }));
  const [filters, setFilters] = useState<Record<string, string[]>>({
    colour: ["black"],
  });
  const scenario = new URLSearchParams(location.search).get("state");
  if (scenario) return <StateFixture name={name} state={scenario} />;
  let example: ReactNode;
  switch (name) {
    case "ProductList":
      example = (
        <UI.Stack gap="xl">
          <UI.ProductList label="New arrivals" products={products} />
          <UI.ProductList
            label="Bags and kitchen"
            variant="cards"
            columns={3}
            products={[
              {
                ...products[0],
                id: "tote-card",
                meta: undefined,
                badge: undefined,
                description:
                  "Heavy organic canvas with an inside pocket and leather handles.",
                swatches: [
                  { label: "Natural", swatch: "#d9c9a8" },
                  { label: "Black", swatch: "#26262a" },
                ],
                action: (
                  <UI.Button variant="secondary">
                    Add to bag<span className="m-sr-only"> Canvas tote</span>
                  </UI.Button>
                ),
              },
              {
                ...products[1],
                id: "mug-card",
                meta: undefined,
                description: "Hand-glazed stoneware that keeps coffee warm.",
                swatches: [
                  { label: "Sage", swatch: "#9fb5a0" },
                  { label: "Chalk", swatch: "#f1efe9" },
                ],
                action: (
                  <UI.Button variant="secondary">
                    Add to bag<span className="m-sr-only"> Stoneware mug</span>
                  </UI.Button>
                ),
              },
              {
                ...products[2],
                id: "tee-card",
                meta: undefined,
                description: "Midweight organic cotton with a relaxed fit.",
                swatches: [{ label: "Charcoal", swatch: "#3d3f45" }],
                action: (
                  <UI.Button variant="secondary">
                    Add to bag<span className="m-sr-only"> Organic tee</span>
                  </UI.Button>
                ),
              },
            ]}
          />
          <UI.ProductList
            label="Kitchen and travel"
            variant="overlay"
            columns={3}
            products={relatedProducts.slice(0, 3)}
          />
        </UI.Stack>
      );
      break;
    case "ProductOverview":
      example = (
        <>
          <UI.ProductOverview
            name="Canvas tote"
            price="£32"
            description="Heavy organic cotton canvas with vegetable-tanned leather handles and an inside pocket."
            images={selected.colour === "black" ? blackToteImages : toteImages}
            rating={{ value: 4.5, count: 112, href: "#reviews" }}
            options={[
              {
                id: "colour",
                label: "Colour",
                values: [
                  { value: "natural", label: "Natural", swatch: "#d9c9a8" },
                  { value: "black", label: "Black", swatch: "#26262a" },
                ],
              },
              {
                id: "size",
                label: "Size",
                values: [
                  { value: "small", label: "Small" },
                  { value: "large", label: "Large" },
                  { value: "travel", label: "Travel", disabled: true },
                ],
              },
            ]}
            selected={selected}
            onSelect={(option, value) =>
              setSelected((current) => ({ ...current, [option]: value }))
            }
            onAdd={() => setAdded((n) => n + 1)}
            details={[
              "Holds a 16-inch laptop",
              "Machine washable",
              "Made in Portugal",
            ]}
          />
          <output aria-label="Bag">
            {added} added · {selected.colour} · {selected.size}
          </output>
          <UI.Divider />
          <UI.ProductOverview
            name="Stoneware mug"
            headingLevel={2}
            price="£18"
            gallery="grid"
            description="Hand-glazed stoneware, shown from every side at once."
            images={[
              { src: mug("9fb5a0"), alt: "Sage stoneware mug, front" },
              { src: mug("b8c7b0"), alt: "Sage stoneware mug, in daylight" },
              { src: mug("7e9480"), alt: "Sage stoneware mug, in shade" },
            ]}
            addLabel="Add mug"
            onAdd={() => setAdded((n) => n + 1)}
          />
        </>
      );
      break;
    case "ShoppingCart":
      example = (
        <>
          <UI.ShoppingCart
            items={items}
            onQuantityChange={(id, quantity) =>
              setItems((current) =>
                current.map((item) =>
                  item.id === id ? { ...item, quantity } : item,
                ),
              )
            }
            onRemove={(id) =>
              setItems((current) => current.filter((item) => item.id !== id))
            }
            empty={{
              title: "Your bag is empty",
              description: "Items you add will appear here.",
              action: <UI.ActionLink label="Continue shopping" href="#shop" />,
            }}
          />
          <output aria-label="Bag count">
            {items.reduce((n, item) => n + item.quantity, 0)}
          </output>
          <UI.Divider />
          <UI.ShoppingCart
            label="Items in your saved bag"
            items={extended}
            onQuantityChange={(id, quantity) =>
              setExtended((current) =>
                current.map((item) =>
                  item.id === id ? { ...item, quantity } : item,
                ),
              )
            }
            onRemove={(id) =>
              setExtended((current) => current.filter((item) => item.id !== id))
            }
            summary={extendedSummary}
            related={{
              title: "You may also like",
              products: relatedProducts,
            }}
          />
          <UI.Divider />
          <div className="max-w-sm">
            <UI.ShoppingCart
              label="Items in your basket"
              layout="compact"
              items={basket}
              onQuantityChange={(id, quantity) =>
                setBasket((current) =>
                  current.map((item) =>
                    item.id === id ? { ...item, quantity } : item,
                  ),
                )
              }
              onRemove={(id) =>
                setBasket((current) => current.filter((item) => item.id !== id))
              }
              empty={{ title: "Your basket is empty" }}
            />
          </div>
          <UI.Divider />
          <div className="max-w-xs">
            <UI.ShoppingCart
              label="Items in your order"
              layout="compact"
              stepper="start"
              items={orderLines}
              onQuantityChange={(id, quantity) =>
                setOrderLines((current) =>
                  current.map((item) =>
                    item.id === id ? { ...item, quantity } : item,
                  ),
                )
              }
              onRemove={(id) =>
                setOrderLines((current) =>
                  current.filter((item) => item.id !== id),
                )
              }
              empty={{ title: "Your order is empty" }}
            />
          </div>
        </>
      );
      break;
    case "MenuList":
      example = (
        <div>
          <UI.MenuList
            label="Menu"
            className="max-w-md"
            groups={menuGroups.map((group) => ({
              ...group,
              items: group.items.map((item) => ({
                ...item,
                quantity: menu[item.id],
              })),
            }))}
            onAdd={(id) => menuStep(id, 1)}
            onRemove={(id) => menuStep(id, -1)}
            onDetails={setMenuDetails}
          />
          <output aria-label="Basket count">
            {Object.values(menu).reduce((n, quantity) => n + quantity, 0)}
          </output>
          <output aria-label="Details opened for">{menuDetails}</output>
          <UI.Divider />
          <UI.MenuList
            label="Compact rows"
            className="max-w-md"
            density="compact"
            groups={menuGroups.map((group) => ({
              ...group,
              id: undefined,
              items: group.items.map((item) => ({
                ...item,
                quantity: menu[item.id],
              })),
            }))}
            onAdd={(id) => menuStep(id, 1)}
            onRemove={(id) => menuStep(id, -1)}
            onDetails={setMenuDetails}
          />
          <UI.Divider />
          <UI.MenuList
            label="Two columns when wide"
            columns={2}
            groups={menuGroups}
            onAdd={(id) => menuStep(id, 1)}
          />
          <UI.Divider />
          <div className="max-w-xs">
            <UI.MenuList
              label="Phone layout"
              images="wide"
              groups={[menuGroups[0]]}
              onAdd={(id) => menuStep(id, 1)}
            />
          </div>
        </div>
      );
      break;
    case "OrderSummary":
      example = (
        <UI.Stack gap="xl">
          <div className="max-w-sm">
            <UI.OrderSummary
              lines={[
                { label: "Subtotal", value: "£68.00" },
                { label: "Shipping", value: "£4.95" },
                { label: "VAT included", value: "£11.33" },
              ]}
              total={{ label: "Order total", value: "£72.95" }}
              action={<UI.Button>Checkout</UI.Button>}
            />
          </div>
          <div className="max-w-sm">{extendedSummary}</div>
        </UI.Stack>
      );
      break;
    case "ProductQuickView":
      example = (
        <>
          <UI.Button variant="secondary" onClick={() => setQuick(true)}>
            Quick view
          </UI.Button>
          <UI.ProductQuickView
            open={quick}
            onClose={() => setQuick(false)}
            href="#tote"
            name="Canvas tote"
            price="£32"
            description="Heavy organic cotton canvas with leather handles."
            images={toteImages}
            rating={{ value: 4.5, count: 112 }}
            options={[
              {
                id: "size",
                label: "Size",
                values: [
                  { value: "small", label: "Small" },
                  { value: "large", label: "Large" },
                ],
              },
            ]}
            selected={{ size: selected.size }}
            onSelect={(option, value) =>
              setSelected((current) => ({ ...current, [option]: value }))
            }
            onAdd={() => setQuick(false)}
          />
        </>
      );
      break;
    case "ProductFilters":
      example = (
        <div className="max-w-xs">
          <UI.ProductFilters
            facets={facets}
            selected={filters}
            onChange={(next) => setFilters(next)}
          />
          <output aria-label="Applied filters">
            {Object.entries(filters)
              .filter(([, values]) => values.length)
              .map(([facet, values]) => `${facet}: ${values.join(", ")}`)
              .join("; ") || "none"}
          </output>
        </div>
      );
      break;
    case "ProductReviews":
      example = (
        <UI.Stack gap="xl">
          <UI.ProductReviews
            average={4.4}
            count={112}
            distribution={[
              { stars: 5, count: 70 },
              { stars: 4, count: 30 },
              { stars: 3, count: 8 },
              { stars: 2, count: 3 },
              { stars: 1, count: 1 },
            ]}
            reviews={reviews}
            action={<UI.Button variant="secondary">Write a review</UI.Button>}
          />
          <UI.ProductReviews
            title="Mug reviews"
            avatars
            average={4.7}
            count={38}
            distribution={[
              { stars: 5, count: 29 },
              { stars: 4, count: 7 },
              { stars: 3, count: 2 },
              { stars: 2, count: 0 },
              { stars: 1, count: 0 },
            ]}
            reviews={[
              {
                id: "m1",
                author: "Lindsay Walton",
                rating: 5,
                date: "4 October 2026",
                title: "My morning favourite",
                body: "The glaze is lovely and it keeps coffee warm for ages.",
              },
              {
                id: "m2",
                author: "Courtney Henry",
                rating: 4,
                date: "21 September 2026",
                title: "Heavier than expected",
                body: "Beautiful mug, though it is quite weighty when full.",
              },
            ]}
            action={<UI.Button variant="secondary">Review the mug</UI.Button>}
          />
        </UI.Stack>
      );
      break;
    case "OrderHistory":
      example = (
        <UI.Stack gap="xl">
          <UI.OrderHistory orders={orders} />
          <UI.OrderHistory
            headingLevel={3}
            orders={[
              {
                ...orders[0],
                id: "o3",
                number: "WU88191207",
                href: "#order-3",
                actions: (
                  <UI.ActionLink
                    label="View invoice"
                    href="#invoice-3"
                    variant="secondary"
                  />
                ),
                items: orders[0].items.map((item) => ({
                  ...item,
                  actions: (
                    <>
                      <UI.Button variant="secondary">
                        Buy again<span className="m-sr-only"> {item.name}</span>
                      </UI.Button>
                      <UI.ActionLink
                        label={`View ${item.name.toLowerCase()}`}
                        href={item.href ?? "#product"}
                        variant="ghost"
                      />
                    </>
                  ),
                })),
              },
            ]}
          />
          <UI.OrderHistory
            headingLevel={3}
            orders={[
              {
                ...orders[1],
                id: "o4",
                number: "WU88191322",
                date: "16 October 2026",
                status: "Shipped on 17 October 2026",
                href: "#order-4",
                progress: [
                  { id: "placed", name: "Order placed", status: "complete" },
                  { id: "processing", name: "Processing", status: "complete" },
                  { id: "shipped", name: "Shipped", status: "current" },
                  { id: "delivered", name: "Delivered", status: "upcoming" },
                ],
              },
            ]}
          />
        </UI.Stack>
      );
      break;
    default:
      example = (
        <UI.Notice title="Unknown fixture">
          This component is not registered.
        </UI.Notice>
      );
  }
  return <>{example}</>;
}
