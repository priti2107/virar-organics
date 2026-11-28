import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import {
  deriveWebhookEventId,
  processRazorpayWebhookEvent,
} from "@/lib/services/razorpay-webhook";
import { razorpayWebhookPayloadSchema } from "@/validators/payment";

export async function POST(request: Request) {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET?.trim()) {
    return NextResponse.json(
      { error: "Razorpay webhook secret is not configured." },
      { status: 500 }
    );
  }

  // 1. Read exact RAW request body before any JSON parsing
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  // 2. Timing-safe HMAC-SHA256 verification against raw body
  const signatureValid = verifyRazorpayWebhookSignature({
    rawBody,
    signature,
  });

  if (!signatureValid) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  // 3. Parse and validate JSON payload ONLY after signature verification passes
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON webhook body." },
      { status: 400 }
    );
  }

  const parsedPayload = razorpayWebhookPayloadSchema.safeParse(parsedJson);
  if (!parsedPayload.success) {
    return NextResponse.json(
      { error: "Unsupported webhook payload structure." },
      { status: 400 }
    );
  }

  const eventId = deriveWebhookEventId(
    request.headers.get("x-razorpay-event-id"),
    rawBody,
    parsedPayload.data
  );

  // 4. Process idempotently inside a PostgreSQL transaction
  const result = await processRazorpayWebhookEvent({
    eventId,
    payload: parsedPayload.data,
  });

  return NextResponse.json(
    {
      received: true,
      duplicate: result.duplicate,
      eventId: result.eventId,
      eventType: result.eventType,
    },
    { status: 200 }
  );
}
