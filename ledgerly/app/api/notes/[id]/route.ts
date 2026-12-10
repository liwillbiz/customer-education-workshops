import { NextResponse } from "next/server";
import { updateCollectionNote } from "@/lib/notes";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: { body?: unknown } = {};
  try {
    body = (await request.json()) as { body?: unknown };
  } catch {
    body = {};
  }

  const result = await updateCollectionNote(id, body.body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
