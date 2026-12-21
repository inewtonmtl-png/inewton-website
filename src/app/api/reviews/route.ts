import { NextResponse } from "next/server";
import { getProduct } from "@/lib/catalog";
import {
  ReviewFullError,
  ReviewStorageError,
  approvedReviewsForHandle,
  submitReview,
  validateReviewInput,
} from "@/lib/reviews";

export const dynamic = "force-dynamic";

// Product reviews API (2026-12-21).
// GET  /api/reviews?handle=<handle> -> approved reviews only (public).
// POST /api/reviews -> submit a review; stored PENDING until the owner
// approves it in /admin. No email collected. Honeypot + validation +
// a basic in-memory rate limit (source held only in server memory for
// the window, never logged or persisted — same approach as /api/view).

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 3;
const rateHits = new Map<string, number[]>();

function rateLimited(source: string): boolean {
  const now = Date.now();
  const hits = (rateHits.get(source) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS,
  );
  if (hits.length >= RATE_MAX) {
    rateHits.set(source, hits);
    return true;
  }
  hits.push(now);
  rateHits.set(source, hits);
  if (rateHits.size > 5000) rateHits.clear();
  return false;
}

export async function GET(req: Request) {
  const handle = new URL(req.url).searchParams.get("handle") ?? "";
  if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(handle)) {
    return NextResponse.json({ reviews: [] });
  }
  const reviews = await approvedReviewsForHandle(handle);
  const count = reviews.length;
  const average =
    count > 0
      ? Math.round(
          (reviews.reduce((sum, r) => sum + r.stars, 0) / count) * 10,
        ) / 10
      : null;
  return NextResponse.json(
    { reviews, count, average },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 },
    );
  }
  const validated = validateReviewInput({
    handle: body.handle,
    name: body.name,
    stars: body.stars,
    comment: body.comment,
    website: body.website,
  });
  if (!validated.ok) {
    // Honeypot hit: pretend success so bots learn nothing.
    if (validated.error === "spam") {
      return NextResponse.json({ ok: true, pending: true });
    }
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }
  const product = getProduct(validated.value.handle);
  if (!product) {
    return NextResponse.json({ error: "Unknown product." }, { status: 400 });
  }
  const source =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(source)) {
    return NextResponse.json(
      { error: "Too many reviews just now — please try again later." },
      { status: 429 },
    );
  }
  try {
    await submitReview(validated.value, product.title);
  } catch (err) {
    if (err instanceof ReviewFullError) {
      return NextResponse.json(
        {
          error:
            "Our review box is full right now — please email us your review instead.",
        },
        { status: 503 },
      );
    }
    if (err instanceof ReviewStorageError) {
      return NextResponse.json(
        { error: "Reviews are unavailable right now — please try again later." },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Something went wrong — please try again." },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, pending: true });
}
