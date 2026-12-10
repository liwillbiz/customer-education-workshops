import { NextResponse } from "next/server";
import { sendNudge } from "@/lib/nudge";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await sendNudge(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, activityId: result.activityId, status: result.status }, { status: 201 });
}
