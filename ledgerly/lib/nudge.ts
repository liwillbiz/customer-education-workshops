import { randomUUID } from "node:crypto";
import { DEMO_AS_OF } from "@/lib/clock";
import { outstandingCents } from "@/lib/collections";
import { DEMO_OPERATOR } from "@/lib/demo-session";
import { formatDate } from "@/lib/dates";
import { AMOUNT_MASK } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

export const NUDGE_CHANNEL = "email";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isDeliverableEmail(email: string | null | undefined): boolean {
  return typeof email === "string" && EMAIL_PATTERN.test(email.trim());
}

export function nudgeMessage(input: {
  invoiceNumber: string;
  amountLabel: string | null;
  dueOn: Date;
}): string {
  const balance = input.amountLabel === null ? `(${AMOUNT_MASK})` : `of ${input.amountLabel}`;
  return `Reminder: invoice ${input.invoiceNumber} has an outstanding balance ${balance}, due ${formatDate(input.dueOn)}.`;
}

export type SendNudgeResult =
  | { ok: true; activityId: string; status: "sent" | "failed" }
  | { ok: false; status: 400 | 404; error: string };

export async function sendNudge(invoiceId: string): Promise<SendNudgeResult> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { customer: true, payments: true },
  });
  if (!invoice) {
    return { ok: false, status: 404, error: "Invoice not found" };
  }
  if (invoice.status !== "OVERDUE") {
    return { ok: false, status: 400, error: "A Nudge can only be sent for an OVERDUE invoice" };
  }

  const status = isDeliverableEmail(invoice.customer.email) ? "sent" : "failed";
  const activityId = `act_${randomUUID()}`;
  await prisma.activity.create({
    data: {
      id: activityId,
      customerId: invoice.customerId,
      invoiceId: invoice.id,
      type: "NUDGE_SENT",
      status,
      channel: NUDGE_CHANNEL,
      amountCents: outstandingCents(invoice),
      actorName: DEMO_OPERATOR.name,
      occurredOn: DEMO_AS_OF,
    },
  });
  return { ok: true, activityId, status };
}
