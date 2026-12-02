import { StateFixture } from "./StateFixture.js";
import { useState, type ReactNode } from "react";
import * as UI from "../src/index.js";

/** Fixtures for Divider, Card, DescriptionList, ButtonGroup and SafeArea. Kept apart to keep the diff reviewable. */

const icon = (path: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d={path} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const attachments: UI.Attachment[] = [
  {
    id: "cv",
    name: "resume_back_end_developer.pdf",
    size: "2.4 MB",
    href: "#resume",
  },
  {
    id: "cover",
    name: "coverletter_back_end_developer.pdf",
    size: "4.5 MB",
    href: "#cover",
  },
];

export function LayoutCase({ name }: { name: string }) {
  const [last, setLast] = useState("none");
  const scenario = new URLSearchParams(location.search).get("state");
  if (scenario) return <StateFixture name={name} state={scenario} />;
  let example: ReactNode;
  switch (name) {
    case "Divider":
      example = (
        <UI.Stack gap="none">
          <UI.Text>Account details</UI.Text>
          <UI.Divider />
          <UI.Text>Notification preferences</UI.Text>
          <UI.Divider soft spacing="sm" />
          <UI.Text color="secondary">
            A soft divider separates related rows.
          </UI.Text>
          <UI.Divider label="Or continue with" />
          <UI.Button variant="secondary">Single sign-on</UI.Button>
        </UI.Stack>
      );
      break;
    case "Card":
      example = (
        <UI.Stack gap="lg">
          <UI.Card
            as="section"
            title="Billing"
            description="Your plan renews on 1 November."
            actions={<UI.Button variant="secondary">Change plan</UI.Button>}
            footer="Invoices are emailed to billing@example.com"
          >
            <UI.Text>
              Team plan, 12 seats. Usage resets at the start of each billing
              period.
            </UI.Text>
          </UI.Card>
          <UI.Card tone="muted" padding="compact">
            <UI.Text color="secondary">
              A muted, compact card works as a well for secondary content.
            </UI.Text>
          </UI.Card>
        </UI.Stack>
      );
      break;
    case "AttachmentList":
      example = (
        <div className="max-w-xl">
          <UI.AttachmentList files={attachments} />
        </div>
      );
      break;
    case "DescriptionList":
      example = (
        <UI.Stack gap="xl">
          <UI.DescriptionList
            title="Applicant information"
            description="Personal details and application."
            items={[
              { term: "Full name", details: "Margot Foster" },
              {
                term: "Attachments",
                details: <UI.AttachmentList files={attachments} />,
              },
              {
                term: "Application for",
                details: "Backend developer",
                action: (
                  <UI.ActionLink label="Update" href="#role" variant="ghost" />
                ),
              },
              { term: "Email address", details: "margot@example.com" },
              { term: "Salary expectation", details: "$120,000" },
              {
                term: "About",
                details:
                  "Fugiat ipsum ipsum deserunt culpa aute sint do nostrud anim incididunt cillum culpa consequat.",
              },
            ]}
          />
          <UI.Card title="Deployment" headingLevel={2}>
            <UI.DescriptionList
              layout="stacked"
              items={[
                { term: "Region", details: "eu-west-2" },
                {
                  term: "Status",
                  details: <UI.Badge tone="success">Live</UI.Badge>,
                },
              ]}
            />
          </UI.Card>
          <UI.DescriptionList
            title="Billing details"
            description="Plan, payment and invoices."
            variant="striped"
            items={[
              { term: "Plan", details: "Team, billed yearly" },
              { term: "Seats", details: "12 of 15 in use" },
              { term: "Payment method", details: "Visa ending 4242" },
              { term: "Next invoice", details: "1 November 2026" },
            ]}
          />
          <UI.Card
            title="Candidate"
            description="Shown in a card: the card carries the title."
            headingLevel={2}
          >
            <UI.DescriptionList
              items={[
                { term: "Full name", details: "Margot Foster" },
                { term: "Role", details: "Backend developer" },
                { term: "Email address", details: "margot@example.com" },
                {
                  term: "Stage",
                  details: <UI.Badge tone="info">Interviewing</UI.Badge>,
                  action: (
                    <UI.ActionLink label="Move" href="#stage" variant="ghost" />
                  ),
                },
              ]}
            />
          </UI.Card>
        </UI.Stack>
      );
      break;
    case "ButtonGroup":
      example = (
        <UI.Stack gap="lg">
          <UI.ButtonGroup
            label="Record actions"
            items={[
              { label: "Copy", onSelect: () => setLast("Copy") },
              { label: "Duplicate", onSelect: () => setLast("Duplicate") },
              { label: "Archive", disabled: true },
            ]}
          />
          <UI.ButtonGroup
            label="Paging"
            items={[
              {
                label: "Previous",
                iconOnly: true,
                icon: icon("M15 18l-6-6 6-6"),
                onSelect: () => setLast("Previous"),
              },
              {
                label: "Next",
                iconOnly: true,
                icon: icon("M9 18l6-6-6-6"),
                onSelect: () => setLast("Next"),
              },
            ]}
          />
          <UI.ButtonGroup
            label="Resources"
            items={[
              { label: "Docs", href: "#docs" },
              { label: "Changelog", href: "#changelog" },
            ]}
          />
          <output aria-label="Last action">{last}</output>
        </UI.Stack>
      );
      break;
    case "MediaObject":
      example = (
        <UI.Stack gap="lg">
          <UI.MediaObject
            media={<UI.Avatar name="Ana Kovač" />}
            title="Ana Kovač"
          >
            Shipped the new billing flow. Can someone review the copy on the
            confirmation step before Friday?
          </UI.MediaObject>
          <UI.MediaObject
            media={<UI.Avatar name="Lindsay Walton" shape="square" />}
            title="Lindsay Walton"
            align="center"
            reverse
          >
            Reversed and centred for replies on the right.
          </UI.MediaObject>
        </UI.Stack>
      );
      break;
    case "SectionHeading":
      example = (
        <UI.Stack gap="xl">
          <UI.SectionHeading
            title="Job postings"
            description="Open roles across your teams."
            actions={
              <>
                <UI.Button variant="secondary">Share</UI.Button>
                <UI.Button>Create posting</UI.Button>
              </>
            }
          />
          <UI.SectionHeading
            title="Recent activity"
            headingLevel={3}
            divider={false}
          />
          <UI.SectionHeading
            title="Candidates"
            actions={<UI.Button>Add candidate</UI.Button>}
            tabs={
              <UI.TabNav
                label="Candidate stages"
                items={[
                  { label: "Applied", href: "#applied" },
                  {
                    label: "Phone screening",
                    href: "#screening",
                    current: true,
                  },
                  { label: "Interview", href: "#interview" },
                  { label: "Offer", href: "#offer" },
                  { label: "Hired", href: "#hired" },
                ]}
              />
            }
          />
        </UI.Stack>
      );
      break;
    case "SafeArea":
      example = (
        <UI.Stack gap="lg">
          <UI.Text>
            Inbox and Home pad by the safe-area inset. With no notch or home
            indicator that padding is 0. Installed app pads the top only in
            display-mode: standalone.
          </UI.Text>
          <div
            data-safe-demo="phone"
            className="max-w-sm overflow-hidden rounded-m-lg border border-line bg-paper"
          >
            <UI.SafeArea
              as="header"
              edges={["top"]}
              className="sticky top-0 border-b border-line bg-surface"
            >
              <div className="px-4 py-3">
                <UI.Text weight="semibold">Inbox</UI.Text>
              </div>
            </UI.SafeArea>
            <div className="m-safe-area-l m-safe-area-r">
              <div className="px-4 py-6">
                <UI.Text>
                  Messages stay below the status bar and above the home
                  indicator.
                </UI.Text>
              </div>
            </div>
            <UI.SafeArea
              as="footer"
              edges={["bottom"]}
              className="sticky bottom-0 border-t border-line bg-surface"
            >
              <div className="px-4 py-3">
                <UI.Text weight="semibold">Home</UI.Text>
              </div>
            </UI.SafeArea>
          </div>
          <UI.SafeArea
            as="header"
            edges={[]}
            standalone
            className="max-w-sm border-b border-line bg-surface"
          >
            <div className="px-4 py-3">
              <UI.Text weight="semibold">Installed app</UI.Text>
            </div>
          </UI.SafeArea>
          <UI.Text color="muted" size="sm">
            The installed-app bar uses m-safe-area-standalone, so it clears the
            status bar only in display-mode: standalone.
          </UI.Text>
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
