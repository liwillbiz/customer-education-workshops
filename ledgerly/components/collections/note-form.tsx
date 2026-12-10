"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function NoteForm({
  customerId,
  invoices,
}: {
  customerId: string;
  invoices: { id: string; number: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [body, setBody] = useState("");
  const [invoiceId, setInvoiceId] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const response = await fetch(`/api/customers/${customerId}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, invoiceId: invoiceId || undefined }),
    });
    if (!response.ok) {
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      setError(result.error ?? "Note was not saved.");
      return;
    }
    setBody("");
    setInvoiceId("");
    startTransition(() => router.refresh());
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="collection-note-body">Collection note</Label>
        <Textarea
          id="collection-note-body"
          rows={3}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Promise to pay, dispute context, or next step"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="collection-note-invoice">Linked invoice (optional)</Label>
        <select
          id="collection-note-invoice"
          value={invoiceId}
          onChange={(event) => setInvoiceId(event.target.value)}
          className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="">No linked invoice</option>
          {invoices.map((invoice) => (
            <option key={invoice.id} value={invoice.id}>
              {invoice.number}
            </option>
          ))}
        </select>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        Save note
      </Button>
    </form>
  );
}
