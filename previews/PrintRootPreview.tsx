import { useState } from "react";
import * as UI from "../src/index.js";

const navigation = [{ label: "Orders", href: "#orders", current: true }];

/** A guest receipt beside the shell and a toast the print should omit. */
export default function Preview() {
  const [items, setItems] = useState([
    {
      id: "sent",
      title: "Order sent to the kitchen",
      tone: "success" as const,
      duration: Infinity,
    },
  ]);
  const example = (
    <UI.AppShell
      brand="Northwind"
      workspace="Dining room"
      navigation={navigation}
    >
      <UI.Stack>
        <UI.PrintRoot active={false}>
          <UI.Text>Kitchen copy — not for the guest</UI.Text>
        </UI.PrintRoot>
        <UI.PrintRoot pageSize="80mm">
          <UI.Stack>
            <UI.Prose>
              <h2>Guest receipt</h2>
              <p>Northwind · Table 4 · Order 1042</p>
            </UI.Prose>
            <UI.Table
              caption="Receipt"
              columns={[
                { key: "item", label: "Item" },
                { key: "qty", label: "Qty", align: "end" },
                { key: "amount", label: "Amount", align: "end" },
              ]}
              rows={[
                { item: "Soup of the day", qty: "1", amount: "£6.50" },
                { item: "Roast chicken", qty: "1", amount: "£18.00" },
                { item: "Total", qty: "", amount: "£24.50" },
              ]}
            />
          </UI.Stack>
        </UI.PrintRoot>
      </UI.Stack>
    </UI.AppShell>
  );
  return (
    <>
      {example}
      <UI.Toaster
        items={items}
        onDismiss={(id) =>
          setItems((current) => current.filter((item) => item.id !== id))
        }
      />
    </>
  );
}
