import { NextResponse } from "next/server";
import { createCollectionNote } from "@/lib/notes";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: { body?: unknown; invoiceId?: unknown } = {};
  try {
    body = (await request.json()) as { body?: unknown; invoiceId?: unknown };
  } catch {
    body = {};
  }

  const result = await createCollectionNote({
    customerId: id,
    body: body.body,
    invoiceId: body.invoiceId,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, noteId: result.noteId }, { status: 201 });
}
