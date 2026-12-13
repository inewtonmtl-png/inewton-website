import { NextResponse } from "next/server";
import {
  drawMysteryPct,
  signMysteryToken,
  MYSTERY_TTL_MS,
} from "@/lib/mysteryServer";

/**
 * Draw a Mystery Box prize. Every box wins: 70% get 10% off, 25% get
 * 15% off, 5% get 20% off. The result is returned as a signed token the
 * checkout route verifies before applying the discount.
 *
 * Best-effort anti-reroll: the same IP re-asking within the token's life
 * gets its original prize back (per server instance; the signed expiry
 * is the real cap).
 */
const recent = new Map<string, { pct: number; token: string; exp: number }>();

export async function POST(req: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    return NextResponse.json({ error: "Mystery Box is not available right now." }, { status: 503 });
  }
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const prior = recent.get(ip);
  if (prior && prior.exp > now) {
    return NextResponse.json(prior);
  }
  const pct = drawMysteryPct();
  const { token, exp } = signMysteryToken(pct, secret);
  const result = { pct, token, exp };
  recent.set(ip, result);
  if (recent.size > 5000) {
    for (const [key, value] of recent) {
      if (value.exp < now - MYSTERY_TTL_MS) recent.delete(key);
    }
  }
  return NextResponse.json(result);
}
