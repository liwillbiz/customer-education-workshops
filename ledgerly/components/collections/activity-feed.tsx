import { NoteEntry } from "@/components/collections/note-entry";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ActivityType } from "@/lib/activity";
import { isActivityType } from "@/lib/activity";
import { formatDate, formatTime } from "@/lib/dates";
import { formatUsd } from "@/lib/money";
import { canEditNote } from "@/lib/notes";
import { nudgeMessage } from "@/lib/nudge";
import { paymentMethodLabel } from "@/lib/payments";

export type FeedActivity = {
  id: string;
  type: string;
  status: string;
  method: string | null;
  amountCents: number | null;
  actorName: string;
  occurredOn: Date;
  createdAt: Date;
  invoice: { number: string; dueOn: Date } | null;
  channel: string | null;
  note: { id: string; body: string; authorName: string; createdAt: Date } | null;
};

function activityTitle(type: ActivityType): string {
  switch (type) {
    case "NOTE_ADDED":
      return "Note added";
    case "NUDGE_SENT":
      return "Nudge";
    case "PAYMENT_RECORDED":
      return "Payment recorded";
    default: {
      const unreachable: never = type;
      return unreachable;
    }
  }
}

function ActivityDetail({ activity, type }: { activity: FeedActivity; type: ActivityType }) {
  switch (type) {
    case "PAYMENT_RECORDED":
      return (
        <p className="text-sm text-muted-foreground">
          {activity.amountCents === null ? null : `${formatUsd(activity.amountCents)} · `}
          {activity.method ? paymentMethodLabel(activity.method) : null} · recorded by {activity.actorName}
        </p>
      );
    case "NOTE_ADDED":
      return (
        <div className="space-y-1">
          {activity.note ? (
            <NoteEntry
              noteId={activity.note.id}
              body={activity.note.body}
              editable={canEditNote(activity.note)}
            />
          ) : null}
          <p className="text-xs text-muted-foreground">{activity.actorName}</p>
        </div>
      );
    case "NUDGE_SENT":
      return (
        <div className="space-y-1 text-sm text-muted-foreground">
          {activity.status === "failed" ? (
            <p className="font-medium text-danger">
              Failed to send by {activity.channel ?? "email"}: no valid email address on file · {activity.actorName}
            </p>
          ) : (
            <>
              <p>
                Sent by {activity.channel ?? "email"} · {activity.actorName}
              </p>
              {activity.invoice && activity.amountCents !== null ? (
                <p>
                  {nudgeMessage({
                    invoiceNumber: activity.invoice.number,
                    amountLabel: formatUsd(activity.amountCents),
                    dueOn: activity.invoice.dueOn,
                  })}
                </p>
              ) : null}
            </>
          )}
        </div>
      );
    default: {
      const unreachable: never = type;
      return unreachable;
    }
  }
}

export function ActivityFeed({ activities }: { activities: FeedActivity[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Account activity</CardTitle>
        <CardDescription>Every note, Nudge, and payment on this account, newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <ol className="space-y-4">
            {activities.map((activity) => {
              if (!isActivityType(activity.type)) return null;
              return (
                <li key={activity.id} className="space-y-1 border-b border-border pb-4 last:border-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{activityTitle(activity.type)}</span>
                    <Badge variant="secondary">{activity.type}</Badge>
                    {activity.type === "NUDGE_SENT" ? (
                      <Badge variant={activity.status === "failed" ? "danger" : "success"}>
                        {activity.status === "failed" ? "Failed" : "Sent"}
                      </Badge>
                    ) : null}
                    {activity.invoice ? (
                      <span className="font-mono text-xs text-muted-foreground">{activity.invoice.number}</span>
                    ) : null}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatDate(activity.occurredOn)} · {formatTime(activity.createdAt)}
                    </span>
                  </div>
                  <ActivityDetail activity={activity} type={activity.type} />
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
