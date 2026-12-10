import { DEMO_AS_OF } from "@/lib/clock";
import { daysBetween } from "@/lib/dates";
import { sumCents } from "@/lib/money";

type InvoiceForBook = {
  status: string;
  dueOn: Date;
  totalCents: number;
};

export function isOverdue(invoice: Pick<InvoiceForBook, "status">) {
  return invoice.status === "OVERDUE";
}

export function daysPastDue(invoice: Pick<InvoiceForBook, "dueOn">, asOf: Date = DEMO_AS_OF) {
  return Math.max(0, daysBetween(asOf, invoice.dueOn));
}

export function outstandingCents(invoice: Pick<InvoiceForBook, "status" | "totalCents">) {
  return isOverdue(invoice) || invoice.status === "OPEN" ? invoice.totalCents : 0;
}

/** Overdue Book order: only OVERDUE invoices, most days past due first. */
export function overdueBook<T extends InvoiceForBook>(invoices: T[], asOf: Date = DEMO_AS_OF) {
  return invoices
    .filter(isOverdue)
    .map((invoice) => ({ invoice, daysPastDue: daysPastDue(invoice, asOf) }))
    .sort((a, b) => b.daysPastDue - a.daysPastDue);
}

export function overdueBalanceCents(invoices: InvoiceForBook[]) {
  return sumCents(invoices.filter(isOverdue).map(outstandingCents));
}
