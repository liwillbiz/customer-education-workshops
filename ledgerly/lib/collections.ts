import { DEMO_AS_OF } from "@/lib/clock";
import { daysBetween } from "@/lib/dates";
import { sumCents } from "@/lib/money";
import { amountsVisible } from "@/lib/plans";

type InvoiceForBook = {
  status: string;
  dueOn: Date;
  totalCents: number;
  payments?: { amountCents: number }[];
};

export function isOverdue(invoice: Pick<InvoiceForBook, "status">) {
  return invoice.status === "OVERDUE";
}

export function daysPastDue(invoice: Pick<InvoiceForBook, "dueOn">, asOf: Date = DEMO_AS_OF) {
  return Math.max(0, daysBetween(asOf, invoice.dueOn));
}

type InvoiceForBalance = Pick<InvoiceForBook, "status" | "totalCents"> & {
  payments?: { amountCents: number }[];
};

export function outstandingCents(invoice: InvoiceForBalance) {
  if (!isOverdue(invoice) && invoice.status !== "OPEN") return 0;
  const recorded = sumCents((invoice.payments ?? []).map((payment) => payment.amountCents));
  return Math.max(0, invoice.totalCents - recorded);
}

/** Overdue Book order: only OVERDUE invoices, most days past due first. */
export function overdueBook<T extends InvoiceForBook>(invoices: T[], asOf: Date = DEMO_AS_OF) {
  return invoices
    .filter(isOverdue)
    .map((invoice) => ({ invoice, daysPastDue: daysPastDue(invoice, asOf) }))
    .sort((a, b) => b.daysPastDue - a.daysPastDue);
}

export function overdueBalanceCents(invoices: (InvoiceForBook & InvoiceForBalance)[]) {
  return sumCents(invoices.filter(isOverdue).map(outstandingCents));
}

/** The cross-account overdue total is shown only when every overdue account is on the catalog. */
export function overdueAmountsVisible(invoices: { status: string; customer: { plan: string } }[]) {
  return invoices.filter(isOverdue).every((invoice) => amountsVisible(invoice.customer.plan));
}
