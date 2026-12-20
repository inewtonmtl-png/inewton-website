import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME } from "@/lib/adminAuth";
import { isBotUserAgent, recordWebsiteView } from "@/lib/websiteViews";

// Anonymous aggregate view beacon (2026-12-20) — "just number".
//
// Accepts only POST {kind:"pageview"|"visit"} and adds 1 to the
// aggregate counters (see websiteViews.ts). No personal data is
// collected or stored: no identifier, cookie, IP address,
// user-agent, page path or referrer is read into storage or logs.
// The user-agent is checked transiently to drop obvious bots and
// then discarded. Signed-in staff (admin session cookie present)
// are not counted, so Isaac's own browsing never inflates numbers.
// Always returns 204 with no data, counted or not, so the response
// reveals nothing and a failure never breaks a page load.

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Abuse guard: a transient in-memory counter per source address,
// held only in this server instance's memory for one minute and
// never logged, persisted or shared. It exists solely to stop a
// flood from inflating the aggregate number.
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_WINDOW = 180;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimited(source: string | null): boolean {
  if (!source) return false;
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [key, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }
  const bucket = rateBuckets.get(source);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(source, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_MAX_PER_WINDOW;
}

const NO_CONTENT = () => new NextResponse(null, { status: 204 });

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("application/json")) {
      return NO_CONTENT();
    }
    // Same-origin beacons only (header absent on some older browsers).
    const fetchSite = req.headers.get("sec-fetch-site");
    if (fetchSite && !["same-origin", "same-site", "none"].includes(fetchSite)) {
      return NO_CONTENT();
    }
    // Staff signed in to the admin are never counted.
    if (req.cookies.get(ADMIN_COOKIE_NAME)?.value) return NO_CONTENT();
    // Obvious bots are dropped; the UA itself is never stored/logged.
    if (isBotUserAgent(req.headers.get("user-agent"))) return NO_CONTENT();
    const source =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
    if (rateLimited(source)) return NO_CONTENT();

    const text = await req.text();
    if (text.length === 0 || text.length > 100) return NO_CONTENT();
    const body = JSON.parse(text) as Record<string, unknown>;
    const keys = Object.keys(body);
    if (keys.length !== 1 || keys[0] !== "kind") return NO_CONTENT();
    if (body.kind !== "pageview" && body.kind !== "visit") {
      return NO_CONTENT();
    }
    await recordWebsiteView(body.kind);
  } catch {
    // Counting is best-effort; never surface an error to a visitor.
  }
  return NO_CONTENT();
}

export async function GET() {
  return new NextResponse(null, { status: 405 });
}
