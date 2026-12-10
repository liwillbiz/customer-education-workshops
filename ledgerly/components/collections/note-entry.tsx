"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function NoteEntry({
  noteId,
  body,
  editable,
}: {
  noteId: string;
  body: string;
  editable: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(body);
  const [error, setError] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const response = await fetch(`/api/notes/${noteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: draft }),
    });
    if (!response.ok) {
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      setError(result.error ?? "Note was not updated.");
      return;
    }
    setEditing(false);
    startTransition(() => router.refresh());
  }

  if (editing) {
    return (
      <form onSubmit={save} className="space-y-2">
        <Label htmlFor={`edit-note-${noteId}`}>Edit note</Label>
        <Textarea
          id={`edit-note-${noteId}`}
          rows={3}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={pending}>
            Save changes
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setDraft(body);
              setError(null);
              setEditing(false);
            }}
          >
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm whitespace-pre-wrap">{body}</p>
      {editable ? (
        <Button type="button" size="sm" variant="outline" onClick={() => setEditing(true)}>
          Edit note
        </Button>
      ) : null}
    </div>
  );
}
