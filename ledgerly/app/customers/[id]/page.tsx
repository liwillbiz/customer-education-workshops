import Link from "next/link";
import { notFound } from "next/navigation";
import { Amount } from "@/components/amount";
import { ActivityFeed } from "@/components/collections/activity-feed";
import { NoteForm } from "@/components/collections/note-form";
import { NudgeButton } from "@/components/collections/nudge-button";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { outstandingCents, overdueBook } from "@/lib/collections";
import { lastActivityByInvoice } from "@/lib/activity";
import { getCustomer, getCustomerActivities } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { isPlanId, planLabel } from "@/lib/plans";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await getCustomer(id);
  return { title: customer ? customer.name : "Customer" };
}

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await getCustomer(id);
  if (!customer) notFound();

  const activities = await getCustomerActivities(customer.id);
  const lastActivity = lastActivityByInvoice(activities);
  const book = overdueBook(customer.invoices);
  const mostPastDue = book[0]?.invoice ?? null;
  const plan = isPlanId(customer.plan) ? planLabel(customer.plan) : customer.plan;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        eyebrow="Account"
        title={customer.name}
        description={`${plan} · ${customer.contactName} · ${customer.email}`}
      />

      <Card className="overflow-hidden py-0">
        <CardHeader className="px-5 pt-5">
          <CardTitle>Overdue Book</CardTitle>
          <CardDescription>
            Past-due invoices for this account, oldest first. Select an invoice to see its line items.
          </CardDescription>
          <div className="pt-2">
            <NudgeButton
              invoiceId={mostPastDue?.id ?? null}
              label="Send Nudge"
              ariaLabel={
                mostPastDue ? `Send Nudge for ${mostPastDue.number}, the most past due invoice` : "Send Nudge"
              }
              disabled={!mostPastDue}
              variant="default"
            />
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-2">
          {book.length === 0 ? (
            <p className="px-5 pb-4 text-sm text-muted-foreground">No overdue invoices on this account.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-5">Invoice</TableHead>
                  <TableHead>Invoice date</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead className="text-right">Days past due</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead>Last activity</TableHead>
                  <TableHead className="px-5 text-right">Nudge</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {book.map(({ invoice, daysPastDue }) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="px-5 font-mono text-xs">
                      <Link href={`/invoices/${invoice.id}`} className="hover:underline">
                        {invoice.number}
                      </Link>
                    </TableCell>
                    <TableCell>{formatDate(invoice.issuedOn)}</TableCell>
                    <TableCell>{formatDate(invoice.dueOn)}</TableCell>
                    <TableCell className="text-right">{daysPastDue}</TableCell>
                    <TableCell className="text-right"><Amount cents={outstandingCents(invoice)} plan={customer.plan} /></TableCell>
                    <TableCell className="text-muted-foreground">
                      {lastActivity.has(invoice.id) ? formatDate(lastActivity.get(invoice.id)!) : "—"}
                    </TableCell>
                    <TableCell className="px-5 text-right">
                      <NudgeButton
                        invoiceId={invoice.id}
                        label="Nudge"
                        ariaLabel={`Send Nudge for ${invoice.number}`}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add a note</CardTitle>
          <CardDescription>Notes stay on the account timeline with your name and a timestamp.</CardDescription>
        </CardHeader>
        <CardContent>
          <NoteForm
            customerId={customer.id}
            invoices={customer.invoices.map((invoice) => ({ id: invoice.id, number: invoice.number }))}
          />
        </CardContent>
      </Card>

      <ActivityFeed activities={activities} plan={customer.plan} />
    </div>
  );
}
