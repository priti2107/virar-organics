import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";

export class RazorpayConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RazorpayConfigurationError";
  }
}

export interface GatewayOrderResult {
  id: string;
  amount: number;
  currency: string;
}

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  return (
    normalized.length === 0 ||
    normalized === "placeholder" ||
    normalized.includes("replace_with") ||
    normalized.includes("rzp_test_placeholder")
  );
}

/**
 * Returns true only when Razorpay TEST mode credentials are configured.
 * Explicitly rejects live keys (`rzp_live_`) to guarantee TEST mode only.
 */
export function isRazorpayConfigured(): boolean {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (isPlaceholder(keyId) || isPlaceholder(keySecret)) {
    return false;
  }

  return Boolean(keyId?.startsWith("rzp_test_"));
}

export function getPublicRazorpayKeyId(): string | null {
  if (!isRazorpayConfigured()) {
    return null;
  }
  // Use runtime server RAZORPAY_KEY_ID so Checkout always matches the key that created the order
  // and avoids stale build-time inlined NEXT_PUBLIC_RAZORPAY_KEY_ID values.
  const publicKey = process.env.RAZORPAY_KEY_ID?.trim();
  if (!publicKey || !publicKey.startsWith("rzp_test_")) {
    return null;
  }
  return publicKey;
}

export async function createRazorpayGatewayOrder(params: {
  amountInPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<GatewayOrderResult> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (keyId?.startsWith("rzp_live_")) {
    throw new RazorpayConfigurationError(
      "Live Razorpay keys are not permitted. Configure Razorpay TEST mode keys."
    );
  }

  if (!isRazorpayConfigured() || !keyId || !keySecret) {
    throw new RazorpayConfigurationError(
      "Razorpay TEST credentials are not configured on the server."
    );
  }

  const client = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  const order = await client.orders.create({
    amount: params.amountInPaise,
    currency: "INR",
    receipt: params.receipt,
    notes: params.notes,
  });

  return {
    id: order.id,
    amount: Number(order.amount),
    currency: order.currency,
  };
}

function timingSafeHexEqual(expectedHex: string, providedHex: string): boolean {
  const normalizedProvided = providedHex.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(normalizedProvided)) {
    return false;
  }

  const expectedBuf = Buffer.from(expectedHex, "hex");
  const providedBuf = Buffer.from(normalizedProvided, "hex");

  if (expectedBuf.length === 0 || expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Verifies the Razorpay Checkout payment signature:
 * HMAC-SHA256(`${razorpayOrderId}|${razorpayPaymentId}`, RAZORPAY_KEY_SECRET)
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret?: string;
}): boolean {
  const secret = (params.keySecret ?? process.env.RAZORPAY_KEY_SECRET)?.trim();
  if (!secret || isPlaceholder(secret)) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  return timingSafeHexEqual(expected, params.razorpaySignature);
}

/**
 * Verifies Razorpay's `x-razorpay-signature` header against the exact raw
 * request body using `RAZORPAY_WEBHOOK_SECRET`.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string | null;
  webhookSecret?: string;
}): boolean {
  if (!params.signature) {
    return false;
  }

  const secret = (
    params.webhookSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET
  )?.trim();
  if (!secret) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(params.rawBody)
    .digest("hex");

  return timingSafeHexEqual(expected, params.signature);
}
