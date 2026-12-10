import { afterEach, describe, expect, it } from "vitest";
import * as noteRoute from "@/app/api/notes/[id]/route";
import { POST as postNote } from "@/app/api/customers/[id]/notes/route";
import { POST as postNudge } from "@/app/api/invoices/[id]/nudge/route";
import { POST as postPayment } from "@/app/api/invoices/[id]/payments/route";
import { DEMO_AS_OF } from "@/lib/clock";
import { overdueBook } from "@/lib/collections";
import { getCustomerActivities, getDashboard } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { formatUsd } from "@/lib/money";
import { isDeliverableEmail, nudgeMessage } from "@/lib/nudge";
import { PLAN_PRICE_CENTS } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

const OVERDUE_INVOICE = "inv_1047";
const PAID_INVOICE = "inv_1044";
const CUSTOMER = "cus_silverpine";

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const patch = (body: unknown) =>
  new Request("http://localhost/api", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const post = (body: unknown) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

async function restoreInvoices() {
  await prisma.activity.deleteMany({ where: { customerId: CUSTOMER } });
  await prisma.collectionNote.deleteMany({ where: { customerId: CUSTOMER } });
  await prisma.activity.deleteMany({ where: { invoiceId: { in: [OVERDUE_INVOICE, PAID_INVOICE] } } });
  await prisma.payment.deleteMany({ where: { invoiceId: { in: [OVERDUE_INVOICE, PAID_INVOICE] } } });
  await prisma.invoice.update({
    where: { id: OVERDUE_INVOICE },
    data: { status: "OVERDUE", paidOn: null },
  });
}

afterEach(restoreInvoices);

describe("record payment API", () => {
  it("records the full balance, marks the invoice PAID, and logs PAYMENT_RECORDED", async () => {
    const before = await prisma.invoice.findUniqueOrThrow({ where: { id: OVERDUE_INVOICE } });
    const response = await postPayment(post({ method: "ach" }), params(OVERDUE_INVOICE));
    expect(response.status).toBe(201);

    const invoice = await prisma.invoice.findUniqueOrThrow({
      where: { id: OVERDUE_INVOICE },
      include: { payments: true, customer: { include: { invoices: true } } },
    });
    expect(invoice.status).toBe("PAID");
    expect(invoice.paidOn?.toISOString()).toBe(DEMO_AS_OF.toISOString());
    expect(invoice.payments).toHaveLength(1);
    expect(invoice.payments[0]).toMatchObject({
      amountCents: before.totalCents,
      method: "ach",
      recordedBy: "Avery Quinn",
    });
    expect(overdueBook(invoice.customer.invoices).map((row) => row.invoice.id)).not.toContain(
      OVERDUE_INVOICE,
    );

    const activity = await prisma.activity.findFirstOrThrow({ where: { invoiceId: OVERDUE_INVOICE } });
    expect(activity).toMatchObject({
      type: "PAYMENT_RECORDED",
      status: "recorded",
      amountCents: before.totalCents,
      method: "ach",
      actorName: "Avery Quinn",
      customerId: before.customerId,
    });
    expect(activity.occurredOn.toISOString()).toBe(DEMO_AS_OF.toISOString());
  });

  it("returns 400 and keeps the status when the outstanding balance is 0", async () => {
    const response = await postPayment(post({ method: "check" }), params(PAID_INVOICE));
    expect(response.status).toBe(400);

    const invoice = await prisma.invoice.findUniqueOrThrow({
      where: { id: PAID_INVOICE },
      include: { payments: true },
    });
    expect(invoice.status).toBe("PAID");
    expect(invoice.payments).toHaveLength(0);
  });

  it("returns 400, stores nothing, and keeps the invoice OVERDUE when amountCents is not the balance", async () => {
    for (const amountCents of [100, 4900, 99999, "9900", null]) {
      const response = await postPayment(post({ method: "check", amountCents }), params(OVERDUE_INVOICE));
      expect(response.status).toBe(400);
    }

    const invoice = await prisma.invoice.findUniqueOrThrow({
      where: { id: OVERDUE_INVOICE },
      include: { payments: true },
    });
    expect(invoice.status).toBe("OVERDUE");
    expect(invoice.payments).toHaveLength(0);
    expect(await prisma.activity.count({ where: { invoiceId: OVERDUE_INVOICE } })).toBe(0);
  });

  it("accepts an amountCents that equals the outstanding balance", async () => {
    const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: OVERDUE_INVOICE } });
    const response = await postPayment(
      post({ method: "cash", amountCents: invoice.totalCents }),
      params(OVERDUE_INVOICE),
    );
    expect(response.status).toBe(201);
  });

  it("rejects a method outside the payment catalog", async () => {
    const response = await postPayment(post({ method: "crypto" }), params(OVERDUE_INVOICE));
    expect(response.status).toBe(400);
    expect(await prisma.payment.count({ where: { invoiceId: OVERDUE_INVOICE } })).toBe(0);
  });
});

describe("collection notes API", () => {
  it("saves a note first in the account feed, attributed to Avery, with a NOTE_ADDED activity", async () => {
    await postNote(post({ body: "Older note" }), params(CUSTOMER));
    await new Promise((resolve) => setTimeout(resolve, 5));
    const response = await postNote(post({ body: "  Promised payment Friday  " }), params(CUSTOMER));
    expect(response.status).toBe(201);

    const feed = await getCustomerActivities(CUSTOMER);
    expect(feed[0]).toMatchObject({ type: "NOTE_ADDED", actorName: "Avery Quinn" });
    expect(feed[0].note).toMatchObject({
      body: "Promised payment Friday",
      authorName: "Avery Quinn",
      customerId: CUSTOMER,
      invoiceId: null,
    });
    expect(feed[0].note?.createdAt).toBeInstanceOf(Date);
    expect(feed[1].note?.body).toBe("Older note");
  });

  it("ties the note to the invoice when an invoiceId is sent", async () => {
    const response = await postNote(
      post({ body: "Disputed amount", invoiceId: OVERDUE_INVOICE }),
      params(CUSTOMER),
    );
    expect(response.status).toBe(201);
    const [entry] = await getCustomerActivities(CUSTOMER);
    expect(entry.invoiceId).toBe(OVERDUE_INVOICE);
    expect(entry.note?.invoiceId).toBe(OVERDUE_INVOICE);
  });

  it("returns 400 for a blank body and leaves the feed unchanged", async () => {
    for (const body of ["", "   ", undefined, 42]) {
      const response = await postNote(post({ body }), params(CUSTOMER));
      expect(response.status).toBe(400);
    }
    expect(await getCustomerActivities(CUSTOMER)).toHaveLength(0);
    expect(await prisma.collectionNote.count({ where: { customerId: CUSTOMER } })).toBe(0);
  });

  it("rejects an invoice from another account", async () => {
    const response = await postNote(post({ body: "Wrong account", invoiceId: PAID_INVOICE }), params(CUSTOMER));
    expect(response.status).toBe(400);
    expect(await prisma.collectionNote.count({ where: { customerId: CUSTOMER } })).toBe(0);
  });
});

describe("edit collection note API", () => {
  async function seedNote(overrides: { authorName?: string; ageMinutes?: number } = {}) {
    const id = `note_test_${Math.random().toString(36).slice(2)}`;
    await prisma.collectionNote.create({
      data: {
        id,
        customerId: CUSTOMER,
        authorName: overrides.authorName ?? "Avery Quinn",
        body: "Original body",
        createdAt: new Date(Date.now() - (overrides.ageMinutes ?? 1) * 60_000),
      },
    });
    return id;
  }

  it("saves a new body for a note Avery wrote less than 15 minutes ago", async () => {
    const id = await seedNote({ ageMinutes: 14 });
    const response = await noteRoute.PATCH(
      patch({ body: "Corrected body", authorName: "Someone Else" }),
      params(id),
    );
    expect(response.status).toBe(200);
    const note = await prisma.collectionNote.findUniqueOrThrow({ where: { id } });
    expect(note.body).toBe("Corrected body");
    expect(note.authorName).toBe("Avery Quinn");
  });

  it("returns 403 and keeps the body for a note older than 15 minutes", async () => {
    const id = await seedNote({ ageMinutes: 16 });
    const response = await noteRoute.PATCH(patch({ body: "Too late" }), params(id));
    expect(response.status).toBe(403);
    expect((await prisma.collectionNote.findUniqueOrThrow({ where: { id } })).body).toBe("Original body");
  });

  it("returns 403 and keeps the body for a note by another author", async () => {
    const id = await seedNote({ authorName: "Jordan Lee" });
    const response = await noteRoute.PATCH(patch({ body: "Not yours" }), params(id));
    expect(response.status).toBe(403);
    expect((await prisma.collectionNote.findUniqueOrThrow({ where: { id } })).body).toBe("Original body");
  });

  it("rejects a blank body and an unknown note, and offers no delete", async () => {
    const id = await seedNote();
    expect((await noteRoute.PATCH(patch({ body: " " }), params(id))).status).toBe(400);
    expect((await noteRoute.PATCH(patch({ body: "x" }), params("note_missing"))).status).toBe(404);
    expect(Object.keys(noteRoute)).not.toContain("DELETE");
  });
});

describe("nudge API", () => {
  it("logs NUDGE_SENT on the account with the fixed template facts", async () => {
    const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: OVERDUE_INVOICE } });
    const response = await postNudge(post({}), params(OVERDUE_INVOICE));
    expect(response.status).toBe(201);

    const [entry] = await getCustomerActivities(CUSTOMER);
    expect(entry).toMatchObject({
      type: "NUDGE_SENT",
      status: "sent",
      channel: "email",
      actorName: "Avery Quinn",
      invoiceId: OVERDUE_INVOICE,
      amountCents: invoice.totalCents,
    });
    const message = nudgeMessage({
      invoiceNumber: invoice.number,
      amountLabel: formatUsd(invoice.totalCents),
      dueOn: invoice.dueOn,
    });
    expect(message).toContain(invoice.number);
    expect(message).toContain(formatUsd(invoice.totalCents));
    expect(message).toContain(formatDate(invoice.dueOn));
  });

  it("returns 400 and logs nothing for an invoice that is not overdue", async () => {
    const response = await postNudge(post({}), params(PAID_INVOICE));
    expect(response.status).toBe(400);
    expect(await prisma.activity.count({ where: { invoiceId: PAID_INVOICE } })).toBe(0);
  });
});

describe("failed nudge", () => {
  const originalEmail = async () =>
    (await prisma.customer.findUniqueOrThrow({ where: { id: CUSTOMER } })).email;

  it.each(["", "not-an-email", "   "])("logs NUDGE_SENT with status failed for email %j", async (email) => {
    const saved = await originalEmail();
    try {
      await prisma.customer.update({ where: { id: CUSTOMER }, data: { email } });
      const response = await postNudge(post({}), params(OVERDUE_INVOICE));
      expect(response.status).toBe(201);
      expect((await response.json()).status).toBe("failed");

      const [entry] = await getCustomerActivities(CUSTOMER);
      expect(entry).toMatchObject({
        type: "NUDGE_SENT",
        status: "failed",
        channel: "email",
        invoiceId: OVERDUE_INVOICE,
      });
    } finally {
      await prisma.customer.update({ where: { id: CUSTOMER }, data: { email: saved } });
    }
  });

  it("treats a normal address as deliverable", () => {
    expect(isDeliverableEmail("billing@silverpine.example")).toBe(true);
    expect(isDeliverableEmail(null)).toBe(false);
  });
});

describe("dashboard collections card", () => {
  it("includes a note, nudge, and payment on the next load", async () => {
    const before = (await getDashboard()).collections;

    await postNote(post({ body: "Dashboard check" }), params(CUSTOMER));
    await postNudge(post({}), params(OVERDUE_INVOICE));
    await postPayment(post({ method: "check" }), params(OVERDUE_INVOICE));

    const after = (await getDashboard()).collections;
    expect(after.activitiesToday - before.activitiesToday).toBe(3);
    expect(after.activitiesWeek - before.activitiesWeek).toBe(3);
    expect(after.overdueCount).toBe(before.overdueCount - 1);
    expect(after.overdueCents).toBe(before.overdueCents - PLAN_PRICE_CENTS.GROWTH);
  });
});
