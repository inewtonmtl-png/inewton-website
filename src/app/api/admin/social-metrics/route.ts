import { NextResponse } from "next/server";
import {
  validateSocialMetrics,
  verifySyncKey,
  writeSocialMetrics,
} from "@/lib/socialMetrics";

// Private metrics refresh endpoint (2026-12-20). Write-only: a weekly
// Muse job POSTs fresh Instagram / Facebook Page / Marketplace /
// YouTube numbers here with a sync key (only its SHA-256 hash lives in
// the repo — see src/lib/socialMetrics.ts). This route NEVER returns
// the stored numbers; they are rendered only inside the
// password-protected /admin for Owner + Accounting.

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const key = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!verifySyncKey(key)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const metrics = validateSocialMetrics(body);
  if (!metrics) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  try {
    await writeSocialMetrics(metrics);
  } catch (err) {
    console.error("Social metrics save failed:", err);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
  return NextResponse.json({ ok: true, updatedAt: metrics.updatedAt });
}
