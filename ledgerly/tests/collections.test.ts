import { describe, expect, it } from "vitest";
import { DEMO_AS_OF } from "@/lib/clock";
import { daysPastDue, outstandingCents, overdueBalanceCents, overdueBook } from "@/lib/collections";

const day = (iso: string) => new Date(`${iso}T12:00:00.000Z`);

describe("overdue book", () => {
  const invoices = [
    { status: "OVERDUE", dueOn: day("2026-08-10"), totalCents: 9900 },
    { status: "PAID", dueOn: day("2026-07-01"), totalCents: 4900 },
    { status: "OVERDUE", dueOn: day("2026-08-04"), totalCents: 24900 },
    { status: "OPEN", dueOn: day("2026-08-31"), totalCents: 4900 },
  ];

  it("lists only OVERDUE invoices, most days past due first", () => {
    const book = overdueBook(invoices);
    expect(book.map((row) => row.invoice.totalCents)).toEqual([24900, 9900]);
    expect(book.map((row) => row.daysPastDue)).toEqual([19, 13]);
  });

  it("counts days against the demo clock", () => {
    expect(daysPastDue({ dueOn: day("2026-08-04") }, DEMO_AS_OF)).toBe(19);
  });

  it("is empty when the account has no OVERDUE invoices", () => {
    expect(overdueBook([invoices[1], invoices[3]])).toEqual([]);
  });

  it("sums the outstanding balance of overdue invoices on catalog cents", () => {
    expect(overdueBalanceCents(invoices)).toBe(24900 + 9900);
  });
});

describe("outstanding balance", () => {
  it("is the total minus recorded payments on an open or overdue invoice", () => {
    expect(outstandingCents({ status: "OVERDUE", totalCents: 24900 })).toBe(24900);
    expect(
      outstandingCents({ status: "OVERDUE", totalCents: 24900, payments: [{ amountCents: 24900 }] }),
    ).toBe(0);
  });

  it("is zero once an invoice is paid or void", () => {
    expect(outstandingCents({ status: "PAID", totalCents: 9900 })).toBe(0);
    expect(outstandingCents({ status: "VOID", totalCents: 9900 })).toBe(0);
  });
});
