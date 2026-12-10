import { randomUUID } from "node:crypto";
import { DEMO_AS_OF } from "@/lib/clock";
import { DEMO_OPERATOR } from "@/lib/demo-session";
import { prisma } from "@/lib/prisma";

export type CreateNoteResult =
  | { ok: true; noteId: string }
  | { ok: false; status: 400 | 404; error: string };

export async function createCollectionNote(input: {
  customerId: string;
  body: unknown;
  invoiceId?: unknown;
}): Promise<CreateNoteResult> {
  if (typeof input.body !== "string" || input.body.trim() === "") {
    return { ok: false, status: 400, error: "body must be a non-blank string" };
  }
  if (input.invoiceId !== undefined && input.invoiceId !== null && typeof input.invoiceId !== "string") {
    return { ok: false, status: 400, error: "invoiceId must be a string" };
  }
  const invoiceId = input.invoiceId ?? null;
  const body = input.body.trim();

  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({ where: { id: input.customerId } });
    if (!customer) {
      return { ok: false, status: 404, error: "Customer not found" } as const;
    }
    if (invoiceId) {
      const invoice = await tx.invoice.findUnique({ where: { id: invoiceId } });
      if (!invoice || invoice.customerId !== customer.id) {
        return { ok: false, status: 400, error: "invoiceId does not belong to this account" } as const;
      }
    }

    const noteId = `note_${randomUUID()}`;
    await tx.collectionNote.create({
      data: {
        id: noteId,
        customerId: customer.id,
        invoiceId,
        authorName: DEMO_OPERATOR.name,
        body,
      },
    });
    await tx.activity.create({
      data: {
        id: `act_${randomUUID()}`,
        customerId: customer.id,
        invoiceId,
        noteId,
        type: "NOTE_ADDED",
        status: "recorded",
        actorName: DEMO_OPERATOR.name,
        occurredOn: DEMO_AS_OF,
      },
    });
    return { ok: true, noteId } as const;
  });
}

export const NOTE_EDIT_WINDOW_MS = 15 * 60 * 1000;

export function canEditNote(
  note: { authorName: string; createdAt: Date },
  now: Date = new Date(),
): boolean {
  return (
    note.authorName === DEMO_OPERATOR.name &&
    now.getTime() - note.createdAt.getTime() < NOTE_EDIT_WINDOW_MS
  );
}

export type UpdateNoteResult =
  | { ok: true }
  | { ok: false; status: 400 | 403 | 404; error: string };

export async function updateCollectionNote(
  id: string,
  body: unknown,
  now: Date = new Date(),
): Promise<UpdateNoteResult> {
  if (typeof body !== "string" || body.trim() === "") {
    return { ok: false, status: 400, error: "body must be a non-blank string" };
  }
  const note = await prisma.collectionNote.findUnique({ where: { id } });
  if (!note) {
    return { ok: false, status: 404, error: "Note not found" };
  }
  if (!canEditNote(note, now)) {
    return {
      ok: false,
      status: 403,
      error: "Notes can only be edited by their author within 15 minutes of creation",
    };
  }
  await prisma.collectionNote.update({ where: { id }, data: { body: body.trim() } });
  return { ok: true };
}
