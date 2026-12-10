export const ACTIVITY_TYPES = ["NOTE_ADDED", "NUDGE_SENT", "PAYMENT_RECORDED"] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export function isActivityType(value: string): value is ActivityType {
  return (ACTIVITY_TYPES as readonly string[]).includes(value);
}

export function lastActivityByInvoice(
  activities: { invoiceId: string | null; occurredOn: Date }[],
): Map<string, Date> {
  const latest = new Map<string, Date>();
  for (const activity of activities) {
    if (!activity.invoiceId) continue;
    const current = latest.get(activity.invoiceId);
    if (!current || activity.occurredOn > current) {
      latest.set(activity.invoiceId, activity.occurredOn);
    }
  }
  return latest;
}
