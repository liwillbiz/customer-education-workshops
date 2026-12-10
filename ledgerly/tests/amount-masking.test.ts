import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }),
}));

const { Amount } = await import("@/components/amount");
const { ActivityFeed } = await import("@/components/collections/activity-feed");
const { overdueAmountsVisible } = await import("@/lib/collections");
const { nudgeMessage } = await import("@/lib/nudge");
const { AMOUNT_MASK, PLAN_PRICE_CENTS } = await import("@/lib/plans");

const MASK = "Upgrade to view amounts";
const feedRows = [
  {
    id: "act_1",
    type: "PAYMENT_RECORDED",
    status: "recorded",
    method: "check",
    channel: null,
    amountCents: PLAN_PRICE_CENTS.SCALE,
    actorName: "Avery Quinn",
    occurredOn: new Date("2026-08-23T12:00:00.000Z"),
    createdAt: new Date("2026-08-23T13:00:00.000Z"),
    invoice: { number: "INV-1043", dueOn: new Date("2026-08-09T12:00:00.000Z") },
    note: null,
  },
  {
    id: "act_2",
    type: "NUDGE_SENT",
    status: "sent",
    method: null,
    channel: "email",
    amountCents: PLAN_PRICE_CENTS.SCALE,
    actorName: "Avery Quinn",
    occurredOn: new Date("2026-08-23T12:00:00.000Z"),
    createdAt: new Date("2026-08-23T12:30:00.000Z"),
    invoice: { number: "INV-1043", dueOn: new Date("2026-08-09T12:00:00.000Z") },
    note: null,
  },
  {
    id: "act_3",
    type: "NOTE_ADDED",
    status: "recorded",
    method: null,
    channel: null,
    amountCents: null,
    actorName: "Avery Quinn",
    occurredOn: new Date("2026-08-23T12:00:00.000Z"),
    createdAt: new Date("2026-08-23T12:10:00.000Z"),
    invoice: null,
    note: {
      id: "note_1",
      body: "Promised payment Friday",
      authorName: "Avery Quinn",
      createdAt: new Date("2020-01-01T00:00:00.000Z"),
    },
  },
];

describe("amount masking", () => {
  it("formats amounts for Starter, Growth, and Scale", () => {
    for (const plan of ["STARTER", "GROWTH", "SCALE"] as const) {
      const html = renderToStaticMarkup(createElement(Amount, { cents: PLAN_PRICE_CENTS[plan], plan }));
      expect(html).toContain("$");
      expect(html).not.toContain(MASK);
    }
  });

  it("says Upgrade to view amounts for a non-catalog plan id", () => {
    const html = renderToStaticMarkup(createElement(Amount, { cents: 24900, plan: "ENTERPRISE" }));
    expect(html).toContain(MASK);
    expect(html).not.toContain("$");
    expect(AMOUNT_MASK).toBe(MASK);
  });

  it("keeps the activity log rows but masks every dollar figure for a non-catalog plan", () => {
    const html = renderToStaticMarkup(createElement(ActivityFeed, { activities: feedRows, plan: "TRIAL" }));
    expect(html).toContain(MASK);
    expect(html).not.toContain("$");
    expect(html).toContain("PAYMENT_RECORDED");
    expect(html).toContain("NUDGE_SENT");
    expect(html).toContain("Promised payment Friday");
    expect(html).toContain("INV-1043");
  });

  it("shows dollar figures in the activity log on a catalog plan", () => {
    const html = renderToStaticMarkup(createElement(ActivityFeed, { activities: feedRows, plan: "SCALE" }));
    expect(html).toContain("$249.00");
    expect(html).not.toContain(MASK);
  });

  it("masks the cross-account overdue total unless every overdue account is on the catalog", () => {
    expect(
      overdueAmountsVisible([
        { status: "OVERDUE", customer: { plan: "GROWTH" } },
        { status: "PAID", customer: { plan: "ENTERPRISE" } },
      ]),
    ).toBe(true);
    expect(
      overdueAmountsVisible([
        { status: "OVERDUE", customer: { plan: "GROWTH" } },
        { status: "OVERDUE", customer: { plan: "FREE" } },
      ]),
    ).toBe(false);
  });

  it("leaves the balance out of the Nudge template when amounts are masked", () => {
    const dueOn = new Date("2026-08-09T12:00:00.000Z");
    expect(nudgeMessage({ invoiceNumber: "INV-1043", amountLabel: null, dueOn })).toContain(MASK);
    expect(nudgeMessage({ invoiceNumber: "INV-1043", amountLabel: "$249.00", dueOn })).toContain("$249.00");
  });
});
