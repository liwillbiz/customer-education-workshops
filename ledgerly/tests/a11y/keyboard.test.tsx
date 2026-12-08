import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/invoices",
  useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }),
}));

const { AppChrome } = await import("@/components/app-chrome");
const { InvoiceTable } = await import("@/components/invoice-table");

const INTERACTIVE = /<(?:a|button|input|select|textarea)\b[^>]*>/g;

describe("skip link", () => {
  const markup = renderToStaticMarkup(
    <AppChrome openDisputeCount={0} openDisputes={[]}>
      {null}
    </AppChrome>,
  );

  it("is the first focusable element and targets the main landmark", () => {
    const [first] = markup.match(INTERACTIVE) ?? [];
    expect(first).toContain('href="#main-content"');
  });

  it("points at a <main> that has the matching id and can receive focus", () => {
    const main = markup.match(/<main\b[^>]*>/)?.[0] ?? "";
    expect(main).toContain('id="main-content"');
    expect(main).toContain('tabindex="-1"');
  });
});

describe("invoice row tab stops", () => {
  const markup = renderToStaticMarkup(
    <InvoiceTable
      invoices={[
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
      ]}
    />,
  );

  it("leaves exactly one keyboard tab stop per row", () => {
    const links = markup.match(/<a\b[^>]*>/g) ?? [];
    expect(links).toHaveLength(2);
    expect(links.filter((link) => !link.includes('tabindex="-1"'))).toHaveLength(1);
  });

  it("keeps the duplicate link out of the tab order but still labelled", () => {
    const skipped = (markup.match(/<a\b[^>]*>/g) ?? []).find((link) => link.includes('tabindex="-1"')) ?? "";
    expect(skipped).toContain('href="/invoices/inv_1043"');
    expect(skipped).toContain('aria-label="Open INV-1043"');
    expect(skipped).not.toContain("aria-hidden");
  });
});
