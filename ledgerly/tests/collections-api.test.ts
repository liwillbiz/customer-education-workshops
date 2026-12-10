import { afterEach, describe, expect, it } from "vitest";
import { POST as postPayment } from "@/app/api/invoices/[id]/payments/route";
import { DEMO_AS_OF } from "@/lib/clock";
import { overdueBook } from "@/lib/collections";
import { prisma } from "@/lib/prisma";

const OVERDUE_INVOICE = "inv_1047";
const PAID_INVOICE = "inv_1044";

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (body: unknown) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

async function restoreInvoices() {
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
