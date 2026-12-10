import { randomUUID } from "node:crypto";
import { DEMO_AS_OF } from "@/lib/clock";
import { outstandingCents } from "@/lib/collections";
import { DEMO_OPERATOR } from "@/lib/demo-session";
import { prisma } from "@/lib/prisma";

export const PAYMENT_METHODS = ["check", "ach", "card_on_file", "cash"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === "string" && (PAYMENT_METHODS as readonly string[]).includes(value);
}

const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  check: "Check",
  ach: "ACH",
  card_on_file: "Card on file",
  cash: "Cash",
};

export function paymentMethodLabel(method: string): string {
  return isPaymentMethod(method) ? PAYMENT_METHOD_LABEL[method] : method;
}

export type RecordPaymentResult =
  | { ok: true; paymentId: string; amountCents: number }
  | { ok: false; status: 400 | 404; error: string };

export async function recordFullPayment(
  invoiceId: string,
  method: PaymentMethod,
  requestedAmountCents?: unknown,
): Promise<RecordPaymentResult> {
  return prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.findUnique({
      where: { id: invoiceId },
      include: { payments: true },
    });
    if (!invoice) {
      return { ok: false, status: 404, error: "Invoice not found" };
    }

    const amountCents = outstandingCents(invoice);
    if (amountCents <= 0) {
      return { ok: false, status: 400, error: "Invoice has no outstanding balance" };
    }

    if (requestedAmountCents !== undefined && requestedAmountCents !== amountCents) {
      return {
        ok: false,
        status: 400,
        error: "amountCents must equal the outstanding balance",
      };
    }

    const settled = await tx.invoice.updateMany({
      where: { id: invoice.id, status: invoice.status },
      data: { status: "PAID", paidOn: DEMO_AS_OF },
    });
    if (settled.count !== 1) {
      return { ok: false, status: 400, error: "Invoice has no outstanding balance" };
    }

    const paymentId = `pay_${randomUUID()}`;
    await tx.payment.create({
      data: {
        id: paymentId,
        invoiceId: invoice.id,
        amountCents,
        method,
        recordedBy: DEMO_OPERATOR.name,
        recordedAt: DEMO_AS_OF,
      },
    });
    await tx.activity.create({
      data: {
        id: `act_${randomUUID()}`,
        customerId: invoice.customerId,
        invoiceId: invoice.id,
        type: "PAYMENT_RECORDED",
        status: "recorded",
        method,
        amountCents,
        actorName: DEMO_OPERATOR.name,
        occurredOn: DEMO_AS_OF,
      },
    });

    return { ok: true, paymentId, amountCents };
  });
}
