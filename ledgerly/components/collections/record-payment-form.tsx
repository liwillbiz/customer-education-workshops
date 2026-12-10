"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PAYMENT_METHODS, paymentMethodLabel, type PaymentMethod } from "@/lib/payments";

export function RecordPaymentForm({
  invoiceId,
  invoiceNumber,
  amountLabel,
}: {
  invoiceId: string;
  invoiceNumber: string;
  amountLabel: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [method, setMethod] = useState<PaymentMethod>("check");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const response = await fetch(`/api/invoices/${invoiceId}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method }),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? "Payment was not recorded.");
      setConfirming(false);
      return;
    }
    setConfirming(false);
    startTransition(() => router.refresh());
  }

  if (confirming) {
    return (
      <div className="space-y-3" role="alertdialog" aria-labelledby="confirm-payment-title">
        <p id="confirm-payment-title" className="text-sm font-medium">
          Record {amountLabel} payment against {invoiceNumber}?
        </p>
        <p className="text-xs text-muted-foreground">Method: {paymentMethodLabel(method)}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={submit} disabled={pending}>
            Confirm payment
          </Button>
          <Button type="button" variant="outline" onClick={() => setConfirming(false)} disabled={pending}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Payment method</legend>
        {PAYMENT_METHODS.map((option) => (
          <div key={option} className="flex items-center gap-2">
            <input
              id={`payment-method-${option}`}
              type="radio"
              name="payment-method"
              value={option}
              checked={method === option}
              onChange={() => setMethod(option)}
            />
            <Label htmlFor={`payment-method-${option}`}>{paymentMethodLabel(option)}</Label>
          </div>
        ))}
      </fieldset>
      <p className="text-xs text-muted-foreground">The full outstanding balance is recorded: {amountLabel}.</p>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Button type="button" onClick={() => setConfirming(true)}>
        Record payment
      </Button>
    </div>
  );
}
