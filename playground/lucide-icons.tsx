// Test fixture (?fixture=lucide-icons): Lucide icons, with no props, in every
// icon slot. tests/browser/icon-slots.spec.mjs checks that each one follows
// the slot's icon size and lines up with its text. Lucide is a dev dependency
// here only; the kit itself never imports it.
import {
  Bell,
  Calendar,
  ChevronDown,
  Download,
  FileText,
  Globe,
  Inbox,
  Mail,
  MapPin,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { useState } from "react";
import {
  AttachmentList,
  Button,
  ButtonGroup,
  Dropdown,
  EmptyState,
  FeatureGrid,
  Footer,
  Input,
  MetricGroup,
  PageHeading,
  ProviderButtons,
  Sidebar,
  TabNav,
  Tabs,
} from "../src/index.js";

export function LucideIcons() {
  const [tab, setTab] = useState("inbox");
  return (
    <>
      <main className="m-stack" style={{ gap: 32, padding: 24 }}>
        <PageHeading
          title="Lucide icons in Mortar slots"
          meta={[
            { label: "Remote", icon: <MapPin /> },
            { label: "12 members", icon: <Users /> },
          ]}
        />
        <section aria-label="Buttons" data-slot="button">
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Button icon={<Plus />}>New project</Button>
            <Button variant="secondary" icon={<Download />} iconPosition="end">
              Export
            </Button>
            <Button variant="secondary" size="sm" icon={<Mail />}>
              Invite
            </Button>
            <Button variant="secondary" size="lg" icon={<Bell />}>
              Notify
            </Button>
            <Button variant="secondary" icon={<Settings />} iconOnly>
              Settings
            </Button>
            <ButtonGroup
              label="View"
              items={[
                { label: "Inbox", icon: <Inbox /> },
                { label: "Calendar", icon: <Calendar />, iconOnly: true },
              ]}
            />
            <Dropdown
              label="More actions"
              iconOnly
              icon={<MoreHorizontal />}
              items={[
                { label: "Settings", icon: <Settings />, onSelect: () => {} },
                { label: "Download", icon: <Download />, onSelect: () => {} },
              ]}
            />
            <Dropdown
              label="Options"
              icon={<ChevronDown />}
              items={[{ label: "Archive", onSelect: () => {} }]}
            />
          </div>
        </section>
        <section aria-label="Inputs" data-slot="input">
          <Input label="Search" leadingIcon={<Search />} />
          <Input label="Email" type="email" trailingIcon={<Mail />} />
        </section>
        <Tabs
          label="Sections"
          value={tab}
          onChange={setTab}
          items={[
            { id: "inbox", label: "Inbox", icon: <Inbox />, content: "Inbox" },
            {
              id: "calendar",
              label: "Calendar",
              icon: <Calendar />,
              content: "Calendar",
            },
          ]}
        />
        <TabNav
          label="Project"
          items={[
            {
              label: "Overview",
              href: "#overview",
              icon: <FileText />,
              current: true,
            },
            { label: "Members", href: "#members", icon: <Users /> },
          ]}
        />
        <Sidebar
          brand="Acme"
          navigation={[
            { label: "Inbox", href: "#inbox", icon: <Inbox />, current: true },
            { label: "Settings", href: "#settings", icon: <Settings /> },
          ]}
        />
        <MetricGroup
          label="This week"
          items={[
            { label: "Messages", value: "1,204", icon: <Mail /> },
            { label: "Members", value: "86", icon: <Users /> },
          ]}
        />
        <FeatureGrid
          title="Plain features"
          headingLevel={2}
          items={[
            {
              title: "Calendar",
              description: "Plan the week.",
              icon: <Calendar />,
            },
            { title: "Inbox", description: "Answer faster.", icon: <Inbox /> },
          ]}
        />
        <FeatureGrid
          title="Feature cards"
          headingLevel={2}
          variant="cards"
          items={[
            {
              title: "Calendar",
              description: "Plan the week.",
              icon: <Calendar />,
            },
            { title: "Inbox", description: "Answer faster.", icon: <Inbox /> },
          ]}
        />
        <AttachmentList
          label="Files"
          files={[
            {
              id: "brief",
              name: "brief.pdf",
              href: "#brief",
              size: "2.4 MB",
              icon: <FileText />,
            },
          ]}
        />
        <ProviderButtons
          providers={[
            {
              id: "sso",
              label: "Continue with SSO",
              icon: <Globe />,
              onSelect: () => {},
            },
          ]}
        />
        <EmptyState
          title="No messages"
          description="New messages appear here."
          icon={<Inbox />}
        />
      </main>
      <Footer
        brand="Acme"
        copyright="© Acme"
        social={[{ label: "Website", href: "#website", icon: <Globe /> }]}
      />
    </>
  );
}
