import { createHmac, randomUUID, timingSafeEqual } from "crypto";

/**
 * Mystery Box prize tokens.
 *
 * The prize is drawn on the server (POST /api/mystery) and handed to the
 * browser as a signed token: base64url(payload).base64url(hmac). The
 * checkout route verifies the signature before applying the matching
 * Stripe coupon, so a visitor cannot forge a bigger discount than the
 * one they actually won. Tokens expire after 48 hours.
 */

export const MYSTERY_TTL_MS = 48 * 60 * 60 * 1000;
export const MYSTERY_PCTS = [10, 15, 20] as const;
export type MysteryPct = (typeof MYSTERY_PCTS)[number];

/** Weighted draw: 70% win 10% off, 25% win 15% off, 5% win 20% off. */
export function drawMysteryPct(): MysteryPct {
  const r = Math.random();
  if (r < 0.05) return 20;
  if (r < 0.3) return 15;
  return 10;
}

function b64url(input: Buffer | string): string {
  return (Buffer.isBuffer(input) ? input : Buffer.from(input)).toString("base64url");
}

export function signMysteryToken(
  pct: MysteryPct,
  secret: string
): { token: string; exp: number } {
  const exp = Date.now() + MYSTERY_TTL_MS;
  const payload = b64url(JSON.stringify({ pct, exp, jti: randomUUID() }));
  const sig = createHmac("sha256", secret).update(payload).digest();
  return { token: `${payload}.${b64url(sig)}`, exp };
}

/** Returns the won percentage for a valid, unexpired token, else null. */
export function verifyMysteryToken(
  token: unknown,
  secret: string
): MysteryPct | null {
  if (typeof token !== "string") return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", secret).update(payload).digest();
  let given: Buffer;
  try {
    given = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!MYSTERY_PCTS.includes(data.pct)) return null;
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return data.pct as MysteryPct;
  } catch {
    return null;
  }
}
