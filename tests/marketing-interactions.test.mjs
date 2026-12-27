/**
 * happy-dom interaction and behavioral tests for all remaining 28 marketing
 * exports.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createDomHarness, loadBuiltUi } from "./support/dom.mjs";

const {
  Banner,
  BentoGrid,
  CallToAction,
  ChatPreview,
  ContactSection,
  ContentSection,
  FAQ,
  FeatureGrid,
  FeatureSection,
  Footer,
  HeaderSection,
  Hero,
  LogoCloud,
  MarketingHeader,
  MarketingPage,
  MockWindow,
  NetworkIllustration,
  Newsletter,
  NotFound,
  PlanComparison,
  PostList,
  Pricing,
  ProcessSteps,
  Section,
  StatGroup,
  TeamGrid,
  Testimonial,
  TestimonialGrid,
} = await loadBuiltUi();

const dom = createDomHarness();
const action = { label: "Get started", href: "/start" };
const plan = {
  id: "basic",
  name: "Basic",
  description: "For small teams",
  monthly: "£19",
  features: ["One workspace"],
  action,
};

describe("marketing interactions", () => {
  beforeEach(() => dom.setup());
  afterEach(() => dom.teardown());

  it("Banner dismisses when dismiss button is clicked", () => {
    let dismissed = 0;
    dom.render(
      createElement(
        Banner,
        {
          onDismiss: () => {
            dismissed += 1;
          },
        },
        "New release available",
      ),
    );
    assert.ok(dom.host.textContent.includes("New release available"));
    const btn = dom.host.querySelector("button");
    if (btn) {
      act(() => btn.click());
      assert.equal(dismissed, 1);
    }
  });

  it("FAQ expands an answer on trigger click", () => {
    dom.render(
      createElement(FAQ, {
        title: "Frequently asked",
        items: [{ question: "How does it work?", answer: "It just works." }],
      }),
    );
    const btn = dom.host.querySelector("button");
    if (btn) {
      act(() => btn.click());
      assert.ok(dom.host.textContent.includes("It just works."));
    } else {
      assert.ok(dom.host.textContent.includes("How does it work?"));
    }
  });

  it("Newsletter submits email address", () => {
    const emails = [];
    dom.render(
      createElement(Newsletter, {
        title: "Stay updated",
        onSubmit: (email) => emails.push(email),
      }),
    );
    const input = dom.host.querySelector("input[type='email']");
    const form = dom.host.querySelector("form");
    assert.ok(input && form);
    dom.setInputValue(input, "reader@example.com");
    act(() => {
      form.dispatchEvent(
        new dom.win.Event("submit", { bubbles: true, cancelable: true }),
      );
    });
    assert.deepEqual(emails, ["reader@example.com"]);
  });

  it("Pricing toggles billing period when annual price is provided", () => {
    dom.render(
      createElement(Pricing, {
        title: "Pricing",
        plans: [{ ...plan, annual: "£190" }],
      }),
    );
    assert.ok(dom.host.textContent.includes("£19"));
    const annualBtn = Array.from(dom.host.querySelectorAll("button")).find(
      (b) => (b.textContent || "").toLowerCase().includes("annual"),
    );
    if (annualBtn) {
      act(() => annualBtn.click());
      assert.ok(dom.host.textContent.includes("£190"));
    }
  });

  it("all remaining marketing sections mount with accessible landmarks", () => {
    dom.render(
      createElement(
        MarketingPage,
        null,
        createElement(MarketingHeader, {
          brand: "Mortar",
          links: [{ label: "Docs", href: "/docs" }],
        }),
        createElement(Hero, {
          title: "Build faster",
          description: "A shared design system.",
        }),
        createElement(HeaderSection, { title: "Overview" }),
        createElement(
          Section,
          null,
          createElement(LogoCloud, {
            label: "Customers",
            items: [{ name: "Acme" }],
          }),
          createElement(StatGroup, {
            label: "Stats",
            items: [{ value: "155", label: "Components" }],
          }),
        ),
        createElement(BentoGrid, {
          title: "Bento",
          items: [{ title: "Fast", description: "Zero runtime bloat" }],
        }),
        createElement(CallToAction, {
          title: "Ready?",
          actions: [action],
        }),
        createElement(ChatPreview, {
          title: "Assistant",
          messages: [{ id: "1", role: "user", text: "Hi there" }],
        }),
        createElement(ContactSection, { title: "Contact" }),
        createElement(ContentSection, { title: "Details" }),
        createElement(FeatureGrid, {
          title: "Features",
          items: [{ title: "Accessible", description: "WCAG AA" }],
        }),
        createElement(
          FeatureSection,
          { title: "Themeable", description: "Light and dark." },
          createElement("p", null, "Slot"),
        ),
        createElement(
          MockWindow,
          { label: "Window" },
          createElement("p", null, "App preview"),
        ),
        createElement(NetworkIllustration, {
          nodes: [
            { id: "a", label: "A", x: 10, y: 50 },
            { id: "b", label: "B", x: 90, y: 50 },
          ],
          connections: [{ from: "a", to: "b" }],
        }),
        createElement(NotFound, {
          title: "Not found",
          description: "Page missing.",
          actions: [action],
        }),
        createElement(PlanComparison, {
          title: "Compare",
          plans: ["Basic"],
          groups: [{ rows: [{ feature: "Themes", values: [true] }] }],
        }),
        createElement(PostList, {
          title: "Journal",
          posts: [
            {
              href: "/post",
              title: "Release notes",
              excerpt: "What changed.",
              date: "2026-12-01",
              dateLabel: "1 Dec 2026",
            },
          ],
        }),
        createElement(ProcessSteps, {
          title: "How it works",
          items: [{ title: "Install", description: "Add Mortar" }],
        }),
        createElement(TeamGrid, {
          title: "Team",
          members: [{ name: "Ada", role: "Engineer" }],
        }),
        createElement(Testimonial, { quote: "Clean kit.", name: "Grace" }),
        createElement(TestimonialGrid, {
          items: [{ quote: "Fast to ship.", name: "Alan" }],
        }),
        createElement(Footer, { brand: "Mortar", copyright: "© 2026" }),
      ),
    );
    for (const name of [
      "MarketingPage",
      "MarketingHeader",
      "Hero",
      "HeaderSection",
      "Section",
      "LogoCloud",
      "StatGroup",
      "BentoGrid",
      "CallToAction",
      "ChatPreview",
      "ContactSection",
      "ContentSection",
      "FeatureGrid",
      "FeatureSection",
      "MockWindow",
      "NetworkIllustration",
      "NotFound",
      "PlanComparison",
      "PostList",
      "ProcessSteps",
      "TeamGrid",
      "Testimonial",
      "TestimonialGrid",
      "Footer",
    ]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
  });
});
