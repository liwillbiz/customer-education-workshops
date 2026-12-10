import { NextResponse } from "next/server";
import { isPaymentMethod, recordFullPayment } from "@/lib/payments";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: { method?: unknown; amountCents?: unknown } = {};
  try {
    body = (await request.json()) as { method?: unknown; amountCents?: unknown };
  } catch {
    body = {};
  }

  if (!isPaymentMethod(body.method)) {
    return NextResponse.json(
      { error: "method must be check, ach, card_on_file, or cash" },
      { status: 400 },
    );
  }

  const result = await recordFullPayment(id, body.method, body.amountCents);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(
    { ok: true, paymentId: result.paymentId, amountCents: result.amountCents, status: "PAID" },
    { status: 201 },
  );
}
