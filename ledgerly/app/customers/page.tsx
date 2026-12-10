import Link from "next/link";
import { Amount } from "@/components/amount";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { isOverdue, overdueBalanceCents } from "@/lib/collections";
import { getCustomers } from "@/lib/data";
import { isPlanId, planLabel } from "@/lib/plans";

export const metadata = {
  title: "Customers",
};

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const customers = await getCustomers();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        eyebrow="Accounts"
        title="Customers"
        description="Open an account to work its overdue book. Balances use the frozen 23 Aug 2026 clock."
      />

      <Card className="overflow-hidden py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-5">Account</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead className="text-right">Overdue invoices</TableHead>
                <TableHead className="px-5 text-right">Overdue balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="px-5 font-medium">
                    <Link href={`/customers/${customer.id}`} className="hover:underline">
                      {customer.name}
                    </Link>
                  </TableCell>
                  <TableCell>{isPlanId(customer.plan) ? planLabel(customer.plan) : customer.plan}</TableCell>
                  <TableCell className="text-right">
                    {customer.invoices.filter(isOverdue).length}
                  </TableCell>
                  <TableCell className="px-5 text-right">
                    <Amount cents={overdueBalanceCents(customer.invoices)} plan={customer.plan} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
