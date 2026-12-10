import { describe, expect, it } from "vitest";
import { catalogMrrCents, collectionsTotals, percentChange } from "@/lib/dashboard";

describe("catalogMrrCents", () => {
  it("sums only catalog plan prices", () => {
    expect(
      catalogMrrCents([{ plan: "STARTER" }, { plan: "GROWTH" }, { plan: "SCALE" }]),
    ).toBe(4900 + 9900 + 24900);
  });
});

describe("percentChange", () => {
  it("returns null when the prior period is empty and current is not", () => {
    expect(percentChange(9900, 0)).toBeNull();
  });

  it("computes a real lift without inventing a baseline", () => {
    expect(percentChange(19800, 9900)).toBe(100);
  });
});

describe("collectionsTotals", () => {
  const asOf = new Date("2026-08-23T12:00:00.000Z");
  const day = (iso: string) => new Date(`${iso}T12:00:00.000Z`);

  it("sums overdue balance and counts overdue invoices on catalog cents", () => {
    const totals = collectionsTotals(
      [
        { status: "OVERDUE", totalCents: 24900 },
        { status: "OVERDUE", totalCents: 9900 },
        { status: "OPEN", totalCents: 4900 },
        { status: "PAID", totalCents: 4900 },
      ],
      [],
      asOf,
    );
    expect(totals).toMatchObject({ overdueCents: 34800, overdueCount: 2 });
  });

  it("counts activities on the demo day and in the 7 days ending that day", () => {
    const totals = collectionsTotals(
      [],
      [
        { occurredOn: day("2026-08-23") },
        { occurredOn: day("2026-08-20") },
        { occurredOn: day("2026-08-17") },
        { occurredOn: day("2026-08-16") },
        { occurredOn: day("2026-08-24") },
      ],
      asOf,
    );
    expect(totals.activitiesToday).toBe(1);
    expect(totals.activitiesWeek).toBe(3);
  });
});
