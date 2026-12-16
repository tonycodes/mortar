import { StateFixture } from "./StateFixture.js";
import { useState, type ReactNode } from "react";
import * as UI from "../src/index.js";

/** Fixtures for navigation and form-structure components. Kept apart to keep the diff reviewable. */

const icon = (path: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d={path} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const icons = {
  attach: icon("M8 12l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l7-7"),
  smile: icon(
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01",
  ),
  home: icon("M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"),
  team: icon("M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"),
  folder: icon(
    "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  ),
  calendar: icon("M7 3v3M17 3v3M4 9h16M5 5h14v15H5z"),
  card: icon(
    "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18",
  ),
};

const meetings: UI.CalendarEvent[] = [
  { id: "1", date: "2026-10-05", title: "Sprint planning", time: "09:30" },
  { id: "2", date: "2026-10-14", title: "Design review", time: "14:00" },
  { id: "3", date: "2026-10-20", title: "Customer call", time: "10:00" },
  { id: "4", date: "2026-10-20", title: "Team retro", time: "15:00" },
  { id: "5", date: "2026-10-20", title: "Release notes" },
  { id: "6", date: "2026-10-29", title: "Board update", time: "11:00" },
];

/** Timed events for the week and day views (the week of 19 October 2026). */
const schedule: UI.CalendarEvent[] = [
  {
    id: "w1",
    date: "2026-10-19",
    title: "Sprint planning",
    start: "09:30",
    end: "11:00",
  },
  {
    id: "w2",
    date: "2026-10-20",
    title: "Customer call",
    start: "10:00",
    end: "11:00",
  },
  {
    id: "w3",
    date: "2026-10-20",
    title: "Design review",
    start: "10:30",
    end: "12:00",
  },
  {
    id: "w4",
    date: "2026-10-20",
    title: "Team retro",
    start: "15:00",
    end: "16:00",
  },
  { id: "w5", date: "2026-10-21", title: "Offsite" },
  {
    id: "w6",
    date: "2026-10-22",
    title: "Lunch with Ana",
    start: "12:30",
    end: "13:30",
  },
  {
    id: "w7",
    date: "2026-10-23",
    title: "Release",
    start: "16:00",
    end: "17:30",
  },
  {
    id: "w8",
    date: "2026-10-27",
    title: "Board prep",
    start: "09:00",
    end: "10:00",
  },
];

/** Meetings with attendees for the month view's agenda. */
const people = (name: string) => <UI.Avatar name={name} size="sm" decorative />;
const agendaMeetings: UI.CalendarEvent[] = [
  {
    id: "a1",
    date: "2026-10-21",
    title: "Leslie Alexander",
    start: "13:00",
    end: "14:30",
    media: people("Leslie Alexander"),
  },
  {
    id: "a2",
    date: "2026-10-21",
    title: "Michael Foster",
    start: "09:00",
    end: "10:00",
    media: people("Michael Foster"),
  },
  {
    id: "a3",
    date: "2026-10-22",
    title: "Dries Vincent",
    start: "17:00",
    end: "18:30",
    media: people("Dries Vincent"),
  },
  {
    id: "a4",
    date: "2026-10-28",
    title: "Lindsay Walton",
    start: "11:00",
    end: "12:00",
    media: people("Lindsay Walton"),
  },
];

const chatPeople = {
  customer: { name: "Priya Shah", role: "Customer" },
  assistant: { name: "Brief assistant", role: "AI assistant" },
  consultant: { name: "Ana Kovač", role: "Consultant" },
};
const reply =
  "Thanks, that helps. I will draft the brief around a weekly sync and send it to Ana for review.";

/** State for the ChatThread and ChatComposer examples: a scripted live conversation. */
function useChatDemo() {
  const [messages, setMessages] = useState<UI.ChatThreadMessage[]>([
    {
      id: "m1",
      author: chatPeople.assistant,
      time: "14:02",
      dateTime: "2026-11-26T14:02",
      content: (
        <p>
          Hi Priya, I am collecting the details for your project brief. What
          does the team use today?
        </p>
      ),
    },
    {
      id: "m2",
      author: chatPeople.customer,
      own: true,
      time: "14:03",
      dateTime: "2026-11-26T14:03",
      content: <p>A shared spreadsheet and a lot of email.</p>,
    },
    {
      id: "m3",
      author: chatPeople.consultant,
      time: "14:05",
      dateTime: "2026-11-26T14:05",
      content: (
        <>
          <p>We can import the spreadsheet. The columns we need are:</p>
          <ul>
            <li>
              <code>client</code> and <code>owner</code>
            </li>
            <li>
              <code>due_date</code> in ISO format
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "m4",
      author: chatPeople.customer,
      own: true,
      time: "14:06",
      status: "error",
      error: "Not sent. Check your connection.",
      content: <p>Is the import included in the first phase?</p>,
    },
    {
      id: "m5",
      author: chatPeople.assistant,
      time: "14:07",
      dateTime: "2026-11-26T14:07",
      content: <p>How often should the team review progress?</p>,
    },
  ]);
  const [sent, setSent] = useState<string[]>([]);
  const [files, setFiles] = useState<string[]>([]);
  const count = messages.length;
  const send = (text: string) =>
    setMessages((current) => [
      ...current,
      {
        id: `own-${count}`,
        author: chatPeople.customer,
        own: true,
        time: "14:08",
        content: <p>{text}</p>,
      },
      {
        id: `reply-${count}`,
        author: chatPeople.assistant,
        status: "streaming",
      },
    ]);
  const finish = () =>
    setMessages((current) =>
      current.map((m) =>
        m.status === "streaming"
          ? { ...m, status: "complete", time: "14:09", content: <p>{reply}</p> }
          : m,
      ),
    );
  const addReply = () =>
    setMessages((current) => [
      ...current,
      {
        id: `extra-${current.length}`,
        author: chatPeople.consultant,
        time: "14:10",
        content: (
          <>
            <p>{reply}</p>
            <p>{reply}</p>
          </>
        ),
      },
    ]);
  const retry = (id: string) =>
    setMessages((current) =>
      current.map((m) =>
        m.id === id ? { ...m, status: "complete", error: undefined } : m,
      ),
    );
  const thread = messages.map((m) =>
    m.status === "error" ? { ...m, onRetry: () => retry(m.id) } : m,
  );
  const responding = messages.some((m) => m.status === "streaming");
  return {
    thread,
    send,
    finish,
    addReply,
    responding,
    sent,
    files,
    post: (text: string) => setSent((current) => [...current, text]),
    attach: (picked: File[]) =>
      setFiles((current) => [...current, ...picked.map((f) => f.name)]),
  };
}

export function StructureCase({ name }: { name: string }) {
  const [dismissed, setDismissed] = useState(false);
  const [notice, setNotice] = useState(true);
  const [day, setDay] = useState("2026-10-20");
  const [meetingDay, setMeetingDay] = useState("2026-10-21");
  const [view, setView] = useState<UI.CalendarView>("week");
  const [opened, setOpened] = useState("none");
  const [comments, setComments] = useState<string[]>([]);
  const chat = useChatDemo();
  const scenario = new URLSearchParams(location.search).get("state");
  if (scenario) return <StateFixture name={name} state={scenario} />;
  let example: ReactNode;
  switch (name) {
    case "TabNav":
      example = (
        <UI.Stack gap="xl">
          <UI.TabNav
            label="Settings"
            items={[
              { label: "General", href: "#general", icon: icons.home },
              { label: "Billing", href: "#billing", icon: icons.card },
              {
                label: "Team",
                href: "#team",
                icon: icons.team,
                current: true,
                count: 4,
              },
              { label: "Projects", href: "#projects", icon: icons.folder },
            ]}
          />
          <UI.TabNav
            label="Candidates"
            variant="pills"
            items={[
              { label: "Applied", href: "#applied", count: 52 },
              {
                label: "Phone screening",
                href: "#screening",
                count: 6,
                current: true,
              },
              { label: "Interview", href: "#interview", count: 4 },
              { label: "Offer", href: "#offer" },
            ]}
          />
          <UI.TabNav
            label="Account"
            fullWidth
            items={[
              { label: "My account", href: "#account", current: true },
              { label: "Company", href: "#company" },
              { label: "Team members", href: "#members" },
            ]}
          />
        </UI.Stack>
      );
      break;
    case "ProgressSteps":
      example = (
        <UI.Stack gap="xl">
          <UI.ProgressSteps
            label="Job application"
            steps={[
              {
                id: "details",
                name: "Job details",
                href: "#details",
                status: "complete",
              },
              { id: "form", name: "Application form", status: "current" },
              { id: "preview", name: "Preview", status: "upcoming" },
            ]}
          />
          <div className="max-w-md">
            <UI.ProgressSteps
              label="Account setup"
              variant="circles"
              steps={[
                {
                  id: "account",
                  name: "Create account",
                  description: "Vitae sed mi luctus laoreet.",
                  href: "#account",
                  status: "complete",
                },
                {
                  id: "profile",
                  name: "Profile information",
                  description: "Cursus semper viverra facilisis et et.",
                  status: "current",
                },
                {
                  id: "business",
                  name: "Business information",
                  description: "Penatibus eu quis ante.",
                  status: "upcoming",
                },
              ]}
            />
          </div>
          <UI.ProgressSteps
            label="Checkout"
            variant="bullets"
            steps={[
              {
                id: "cart",
                name: "Cart",
                href: "#cart",
                status: "complete",
              },
              { id: "shipping", name: "Shipping", status: "current" },
              { id: "payment", name: "Payment", status: "upcoming" },
              { id: "review", name: "Review", status: "upcoming" },
            ]}
          />
          <UI.ProgressSteps
            label="Order WU88191322 progress"
            variant="bar"
            navigation={false}
            steps={[
              { id: "placed", name: "Order placed", status: "complete" },
              { id: "processing", name: "Processing", status: "complete" },
              { id: "shipped", name: "Shipped", status: "current" },
              { id: "delivered", name: "Delivered", status: "upcoming" },
            ]}
          />
        </UI.Stack>
      );
      break;
    case "Breadcrumbs":
      example = (
        <UI.Stack gap="lg">
          <UI.Breadcrumbs
            items={[
              { label: "Projects", href: "#projects" },
              { label: "Northwind", href: "#northwind" },
              { label: "Settings" },
            ]}
          />
          <UI.Breadcrumbs
            label="Folder path"
            separator="chevron"
            items={[
              { label: "Documents", href: "#documents" },
              { label: "Contracts", href: "#contracts" },
              { label: "2026" },
            ]}
          />
        </UI.Stack>
      );
      break;
    case "Navbar":
      example = (
        <div className="m-stack">
          <UI.Navbar
            brand="Northwind"
            homeHref="#home"
            items={[
              { label: "Dashboard", href: "#dashboard", current: true },
              { label: "Team", href: "#team" },
              {
                label: "Reports",
                items: [
                  {
                    label: "Revenue",
                    href: "#revenue",
                    description: "Monthly and yearly totals.",
                  },
                  {
                    label: "Usage",
                    href: "#usage",
                    description: "Seats and storage by team.",
                  },
                ],
              },
              { label: "Calendar", href: "#calendar" },
            ]}
            actions={
              <>
                <UI.Button variant="secondary">Invite</UI.Button>
                <UI.Avatar name="Ana Kovač" size="sm" />
              </>
            }
          />
          <UI.Navbar
            tone="inverse"
            label="Inverse example"
            brand="Atlas"
            homeHref="#atlas"
            items={[
              { label: "Overview", href: "#overview" },
              {
                label: "Clinics",
                items: [
                  { label: "North", href: "#north", current: true },
                  { label: "South", href: "#south" },
                ],
              },
            ]}
            actions={<UI.Button variant="secondary">Invite</UI.Button>}
          />
          <UI.Navbar
            tone="accent"
            label="Accent example"
            brand="Lumen"
            homeHref="#lumen"
            items={[
              { label: "Home", href: "#lumen-home", current: true },
              { label: "Billing", href: "#billing" },
            ]}
            actions={
              <>
                <UI.Button variant="secondary">Help</UI.Button>
                <UI.Button>Upgrade</UI.Button>
              </>
            }
          />
        </div>
      );
      break;
    case "Sidebar":
      example = (
        <div className="max-w-xs">
          <UI.Sidebar
            brand="Northwind"
            workspace="Acme workspace"
            homeHref="#home"
            navigation={[
              {
                label: "Dashboard",
                href: "#dashboard",
                current: true,
                icon: icons.home,
              },
              { label: "Team", href: "#team", icon: icons.team },
              {
                label: "Reports",
                href: "#reports",
                icon: icons.calendar,
                children: [
                  { label: "Revenue", href: "#revenue" },
                  {
                    label: "Retention",
                    href: "#retention",
                    children: [
                      { label: "Weekly", href: "#retention-weekly" },
                      { label: "Monthly", href: "#retention-monthly" },
                    ],
                  },
                ],
              },
              {
                label: "Projects",
                href: "#projects",
                count: "12",
                icon: icons.folder,
              },
              { label: "Calendar", href: "#calendar", icon: icons.calendar },
            ]}
            sections={[
              {
                label: "Your teams",
                items: [
                  { label: "Engineering", href: "#engineering" },
                  { label: "Design", href: "#design" },
                ],
              },
            ]}
            footer={<UI.Avatar name="Ana Kovač" size="sm" />}
          />
        </div>
      );
      break;
    case "Fieldset":
      example = (
        <div className="max-w-md">
          <UI.Fieldset
            legend="Shipping address"
            description="We only ship to the countries listed."
          >
            <UI.Input label="Street address" />
            <UI.Input label="City" />
            <UI.Select
              label="Country"
              options={[
                { value: "gb", label: "United Kingdom" },
                { value: "ie", label: "Ireland" },
              ]}
            />
          </UI.Fieldset>
        </div>
      );
      break;
    case "ActionPanel":
      example = (
        <UI.Stack gap="lg">
          <UI.ActionPanel
            title="Manage subscription"
            description="Change your plan, update billing details or download invoices."
            action={<UI.Button variant="secondary">Change plan</UI.Button>}
          />
          <UI.ActionPanel
            title="Delete account"
            description="Permanently remove your account and all of its data. This cannot be undone."
            tone="danger"
            action={<UI.Button variant="danger">Delete account</UI.Button>}
          />
        </UI.Stack>
      );
      break;
    case "Banner":
      example = (
        <UI.Stack gap="lg">
          {dismissed ? (
            <UI.Button variant="secondary" onClick={() => setDismissed(false)}>
              Show announcement
            </UI.Button>
          ) : (
            <UI.Banner
              action={{ label: "Read the release notes", href: "#release" }}
              onDismiss={() => setDismissed(true)}
            >
              Mortar 1.0 is out with 92 components.
            </UI.Banner>
          )}
          <UI.Banner label="Maintenance notice" tone="default">
            Scheduled maintenance on Sunday from 02:00 to 03:00 UTC.
          </UI.Banner>
          <UI.Banner
            label="Event notice"
            variant="floating"
            action={{ label: "Register", href: "#register" }}
          >
            Join the spring product webinar on 4 November.
          </UI.Banner>
          {/* Layout containment keeps the fixed banner inside this example frame. */}
          <div
            className="m-stack"
            style={{ contain: "layout", minHeight: 160 }}
          >
            <p>
              Page content stays reachable: the bottom banner can always be
              dismissed.
            </p>
            {notice ? (
              <UI.Banner
                label="Cookie notice"
                placement="bottom"
                variant="floating"
                tone="default"
                dismissLabel="Dismiss cookie notice"
                onDismiss={() => setNotice(false)}
                action={{ label: "Cookie settings", href: "#cookies" }}
              >
                We use essential cookies only.
              </UI.Banner>
            ) : (
              <UI.Button variant="secondary" onClick={() => setNotice(true)}>
                Show cookie notice
              </UI.Button>
            )}
          </div>
          <output aria-label="Banner state">
            {dismissed ? "dismissed" : "shown"}
          </output>
        </UI.Stack>
      );
      break;
    case "Calendar":
      example = (
        <UI.Stack gap="xl">
          <div className="max-w-sm">
            <UI.Calendar
              today="2026-10-17"
              selected={day}
              onSelect={setDay}
              events={meetings}
            />
            <output aria-label="Selected date">{day}</output>
            <UI.Button variant="ghost" onClick={() => setDay("2026-12-03")}>
              Select 3 December
            </UI.Button>
          </div>
          <UI.Calendar
            today="2026-10-17"
            variant="full"
            month="2026-10"
            events={meetings}
          />
          <div>
            <UI.Calendar
              today="2026-10-21"
              selected="2026-10-20"
              view={view}
              onViewChange={setView}
              events={schedule}
              onEventSelect={(id) =>
                setOpened(
                  schedule.find((event) => event.id === id)?.title ?? id,
                )
              }
            />
            <output aria-label="Opened event">{opened}</output>
          </div>
          <UI.Calendar
            agenda
            today="2026-10-21"
            selected={meetingDay}
            onSelect={setMeetingDay}
            events={agendaMeetings}
            onEventSelect={(id) =>
              setOpened(
                agendaMeetings.find((event) => event.id === id)?.title ?? id,
              )
            }
          />
        </UI.Stack>
      );
      break;
    case "CommentComposer":
      example = (
        <UI.Stack gap="lg">
          <UI.CommentComposer
            avatar={<UI.Avatar name="Ana Kovač" size="sm" />}
            maxLength={280}
            hint="Markdown is not supported yet."
            preview={(text) =>
              text
                .split(/\n{2,}/)
                .map((paragraph, i) => <p key={i}>{paragraph}</p>)
            }
            actions={
              <>
                <UI.Button
                  variant="ghost"
                  size="sm"
                  icon={icons.attach}
                  iconOnly
                >
                  Attach a file
                </UI.Button>
                <UI.Button
                  variant="ghost"
                  size="sm"
                  icon={icons.smile}
                  iconOnly
                >
                  Add an emoji
                </UI.Button>
              </>
            }
            onSubmit={(text) => setComments((current) => [...current, text])}
          />
          <ul aria-label="Posted comments">
            {comments.map((comment, i) => (
              <li key={i}>{comment}</li>
            ))}
          </ul>
        </UI.Stack>
      );
      break;
    case "ChatThread":
      example = (
        <UI.Stack gap="md">
          <UI.Card>
            <div
              style={{ display: "flex", flexDirection: "column", height: 420 }}
            >
              <UI.ChatThread
                label="Conversation with the brief assistant"
                messages={chat.thread}
                choices={["Weekly", "Every two weeks", "Monthly"]}
                onSelect={chat.send}
              />
            </div>
            <UI.ChatComposer
              loading={chat.responding}
              onAttach={chat.attach}
              onSubmit={chat.send}
            />
          </UI.Card>
          <UI.Stack direction="row" gap="sm" wrap>
            <UI.Button variant="secondary" size="sm" onClick={chat.finish}>
              Finish the reply
            </UI.Button>
            <UI.Button variant="secondary" size="sm" onClick={chat.addReply}>
              Add a reply
            </UI.Button>
          </UI.Stack>
        </UI.Stack>
      );
      break;
    case "ChatComposer":
      example = (
        <UI.Stack gap="lg">
          <UI.ChatComposer
            label="Message the brief assistant"
            hint="Enter sends. Shift+Enter adds a line."
            suggestions={["Summarise my brief", "What happens next?"]}
            onAttach={chat.attach}
            onSubmit={chat.post}
          />
          <ul aria-label="Sent messages">
            {chat.sent.map((text, i) => (
              <li key={i} style={{ whiteSpace: "pre-wrap" }}>
                {text}
              </li>
            ))}
          </ul>
          <output aria-label="Attached files">{chat.files.join(", ")}</output>
        </UI.Stack>
      );
      break;
    case "StackedShell":
      example = (
        <UI.StackedShell
          brand="Northwind"
          homeHref="#home"
          navigation={[
            { label: "Dashboard", href: "#dashboard", current: true },
            { label: "Team", href: "#team" },
            {
              label: "Projects",
              items: [
                { label: "Website relaunch", href: "#relaunch" },
                { label: "Mobile app", href: "#mobile" },
              ],
            },
            { label: "Calendar", href: "#calendar" },
          ]}
          tabs={{
            label: "Dashboard sections",
            items: [
              { label: "Overview", href: "#overview", current: true },
              { label: "Deploys", href: "#deploys", count: 48 },
              { label: "Incidents", href: "#incidents" },
            ],
          }}
          actions={<UI.Avatar name="Ana Kovač" size="sm" />}
          header={
            <UI.PageHeading
              title="Dashboard"
              description="What changed across your projects this week."
            />
          }
        >
          <UI.MetricGroup
            label="This week"
            items={[
              { label: "Deploys", value: "48", change: "+6", tone: "success" },
              { label: "Incidents", value: "1", change: "−2", tone: "success" },
            ]}
          />
        </UI.StackedShell>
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
