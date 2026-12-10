import { formatUsd } from "@/lib/money";
import { AMOUNT_MASK, amountsVisible } from "@/lib/plans";

export function Amount({ cents, plan }: { cents: number; plan: string }) {
  if (!amountsVisible(plan)) {
    return <span className="text-muted-foreground">{AMOUNT_MASK}</span>;
  }
  return <>{formatUsd(cents)}</>;
}
