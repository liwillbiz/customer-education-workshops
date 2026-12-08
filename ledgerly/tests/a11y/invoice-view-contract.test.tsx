import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InvoiceTable } from "@/components/invoice-table";

// Invoice view contract. The invoice list must not change copy, headings, labels,
// accessible names, colors, spacing, or order unless the change was asked for by name.
// Any diff to this snapshot is a diff to the invoice screen: a reviewer approves it
// in the PR, and the person updating it (`vitest -u`) must say who named the change.
// Scope: the invoice list, which renders without a database. Invoice detail and the
// cards need the seeded book, so they stay a human check.

const INVOICES: ComponentProps<typeof InvoiceTable>["invoices"] = [
  {
    id: "inv_1043",
    number: "INV-1043",
    plan: "SCALE",
    status: "OVERDUE",
    issuedOn: new Date("2026-07-10"),
    dueOn: new Date("2026-08-09"),
    totalCents: 24900,
    customer: { name: "Cobalt Goods" },
    disputes: [],
  },
];

function normalize(markup: string): string {
  return markup.replace(/></g, ">\n<");
}

describe("invoice view contract", () => {
  it("InvoiceTable markup is unchanged", () => {
    const markup = renderToStaticMarkup(<InvoiceTable invoices={INVOICES} />);
    expect(normalize(markup)).toMatchInlineSnapshot(`
      "<div data-slot="table-wrap" class="relative w-full overflow-x-auto">
      <table data-slot="table" class="w-full caption-bottom text-sm">
      <thead data-slot="table-header" class="[&amp;_tr]:border-b">
      <tr data-slot="table-row" class="border-b border-border transition-colors hover:bg-accent/60 data-[state=selected]:bg-muted">
      <th data-slot="table-head" class="h-10 px-3 text-left align-middle text-xs font-medium tracking-wide text-muted-foreground uppercase">Invoice</th>
      <th data-slot="table-head" class="h-10 px-3 text-left align-middle text-xs font-medium tracking-wide text-muted-foreground uppercase">Customer</th>
      <th data-slot="table-head" class="h-10 px-3 text-left align-middle text-xs font-medium tracking-wide text-muted-foreground uppercase">Issue date</th>
      <th data-slot="table-head" class="h-10 px-3 text-left align-middle text-xs font-medium tracking-wide text-muted-foreground uppercase">Due date</th>
      <th data-slot="table-head" class="h-10 px-3 align-middle text-xs font-medium tracking-wide text-muted-foreground uppercase text-right">Amount</th>
      <th data-slot="table-head" class="h-10 px-3 text-left align-middle text-xs font-medium tracking-wide text-muted-foreground uppercase">Status</th>
      <th data-slot="table-head" class="h-10 px-3 text-left align-middle text-xs font-medium tracking-wide text-muted-foreground uppercase w-10">
      <span class="sr-only">Actions</span>
      </th>
      </tr>
      </thead>
      <tbody data-slot="table-body" class="[&amp;_tr:last-child]:border-0">
      <tr data-slot="table-row" class="border-b border-border transition-colors hover:bg-accent/60 data-[state=selected]:bg-muted">
      <td data-slot="table-cell" class="px-3 py-3 align-middle">
      <a class="inline-flex items-center gap-2 hover:underline" href="/invoices/inv_1043">
      <span class="flex size-8 items-center justify-center rounded-lg bg-indigo-soft text-indigo">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-file-text size-3.5" aria-hidden="true">
      <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z">
      </path>
      <path d="M14 2v5a1 1 0 0 0 1 1h5">
      </path>
      <path d="M10 9H8">
      </path>
      <path d="M16 13H8">
      </path>
      <path d="M16 17H8">
      </path>
      </svg>
      </span>
      <span class="font-mono text-[13px] font-medium">INV-1043</span>
      </a>
      </td>
      <td data-slot="table-cell" class="px-3 py-3 align-middle font-medium">Cobalt Goods</td>
      <td data-slot="table-cell" class="px-3 py-3 align-middle text-muted-foreground">Jul 10, 2026</td>
      <td data-slot="table-cell" class="px-3 py-3 align-middle text-muted-foreground">Aug 9, 2026</td>
      <td data-slot="table-cell" class="px-3 py-3 align-middle text-right font-medium">$249.00</td>
      <td data-slot="table-cell" class="px-3 py-3 align-middle">
      <span data-slot="badge" class="inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap bg-danger-soft text-danger">Overdue</span>
      </td>
      <td data-slot="table-cell" class="px-3 py-3 align-middle">
      <a class="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Open INV-1043" tabindex="-1" href="/invoices/inv_1043">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-ellipsis lucide-more-horizontal size-4" aria-hidden="true">
      <circle cx="12" cy="12" r="1">
      </circle>
      <circle cx="19" cy="12" r="1">
      </circle>
      <circle cx="5" cy="12" r="1">
      </circle>
      </svg>
      </a>
      </td>
      </tr>
      </tbody>
      </table>
      </div>"
    `);
  });
});
