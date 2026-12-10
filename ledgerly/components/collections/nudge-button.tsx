"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

export function NudgeButton({
  invoiceId,
  label,
  ariaLabel,
  disabled = false,
  variant = "outline",
}: {
  invoiceId: string | null;
  label: string;
  ariaLabel?: string;
  disabled?: boolean;
  variant?: "default" | "outline";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function send() {
    if (!invoiceId) return;
    setError(null);
    setFailed(false);
    const response = await fetch(`/api/invoices/${invoiceId}/nudge`, { method: "POST" });
    if (!response.ok) {
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      setError(result.error ?? "Nudge was not sent.");
      return;
    }
    const result = (await response.json().catch(() => ({}))) as { status?: string };
    setFailed(result.status === "failed");
    startTransition(() => router.refresh());
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button
        type="button"
        size="sm"
        variant={variant}
        aria-label={ariaLabel}
        disabled={disabled || !invoiceId || pending}
        onClick={send}
      >
        {label}
      </Button>
      {failed ? (
        <span role="alert" className="text-xs text-danger">
          Nudge failed: no valid email on file.
        </span>
      ) : null}
      {error ? (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      ) : null}
    </span>
  );
}
