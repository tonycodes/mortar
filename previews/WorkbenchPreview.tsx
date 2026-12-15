import { useState } from "react";
import * as UI from "../src/index.js";

type Request = UI.WorkbenchItem & {
  status: { label: string; tone?: UI.Tone };
  summary: string;
};

const request = (
  id: string,
  title: string,
  description: string,
  status: Request["status"],
  summary: string,
): Request => ({
  id,
  title,
  description,
  status,
  summary,
  trailing: <UI.Badge tone={status.tone}>{status.label}</UI.Badge>,
});

const late = { label: "Late", tone: "danger" } as const;
const due = { label: "Today", tone: "warning" } as const;
const open = { label: "Open" } as const;

const requests: (UI.WorkbenchGroup & { items: Request[] })[] = [
  {
    label: "Returns",
    description: "Harbour Street store",
    items: [
      request(
        "r-204",
        "Walnut desk, scratched top",
        "Priya Shah · order 1204",
        late,
        "The desk arrived with a scratch along the front edge. Photos are attached, and a replacement top is in stock.",
      ),
      request(
        "r-207",
        "Desk lamp, wrong colour",
        "Tom Ellis · order 1219",
        due,
        "Tom ordered the green lamp and received the black one.",
      ),
      request(
        "r-211",
        "Replacement shelf brackets and fixings for the tall oak bookcase in the reading room, second delivery",
        "Westfield Community Library, reading room refurbishment · order 1226",
        open,
        "Two brackets were missing from the second delivery.",
      ),
    ],
  },
  {
    label: "Deliveries",
    description: "Online store",
    items: [
      request(
        "d-310",
        "Change of address",
        "Mina Okafor · order 1231",
        due,
        "Mina has moved and asks for the parcel to go to the new address.",
      ),
      request(
        "d-312",
        "Evening slot for the sofa",
        "Jon Reyes · order 1234",
        open,
        "Jon is home after six and asks for an evening delivery.",
      ),
    ],
  },
];
const all = requests.flatMap((group) => group.items);

/**
 * A support queue with its picked request, a list of links with no detail, and
 * one on the inverse surface. tests/browser/workbench.spec.mjs relies on this
 * data.
 */
export default function Preview() {
  const [current, setCurrent] = useState("r-204");
  const [notice, setNotice] = useState("");
  const item = all.find((entry) => entry.id === current)!;

  // The Code view shows this expression (playground/examples.mjs).
  const example = (
    <UI.Stack>
      <UI.Workbench
        label="Requests"
        groups={requests}
        current={current}
        onSelect={setCurrent}
        title={item.title}
        trailing={
          <UI.Badge tone={item.status.tone}>{item.status.label}</UI.Badge>
        }
        actions={
          <>
            <UI.Button onClick={() => setNotice(`Approved ${item.title}`)}>
              Approve
            </UI.Button>
            <UI.Button variant="secondary">Ask a question</UI.Button>
          </>
        }
      >
        <UI.Text>{item.summary}</UI.Text>
        <UI.DescriptionList
          items={[
            { term: "From", details: item.description },
            { term: "Reference", details: item.id.toUpperCase() },
            { term: "Next step", details: "Reply within one working day" },
          ]}
        />
        <p role="status">{notice}</p>
      </UI.Workbench>
      <UI.Workbench
        label="Reports"
        groups={[
          {
            label: "This month",
            items: [
              { id: "sales", title: "Sales by store", href: "#sales" },
              {
                id: "stock",
                title: "Stock on hand",
                description: "Updated at 09:00",
                href: "#stock",
              },
            ],
          },
        ]}
      />
      <UI.Section title="On the inverse surface" tone="inverse">
        <UI.Workbench
          label="Archived requests"
          headingLevel={3}
          groups={[
            {
              label: "Closed",
              description: "Last 30 days",
              items: [
                { id: "c-1", title: "Chair leg", href: "#c-1" },
                { id: "c-2", title: "Late parcel", trailing: "2 May" },
              ],
            },
          ]}
          current="c-1"
          title="Chair leg"
        >
          <UI.Text>Replaced under warranty.</UI.Text>
        </UI.Workbench>
      </UI.Section>
    </UI.Stack>
  );
  return example;
}
