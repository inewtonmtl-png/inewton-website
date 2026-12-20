import { createHash, timingSafeEqual } from "crypto";
import Stripe from "stripe";

// Private Visits & Views numbers for /admin (2026-12-20).
//
// Isaac asked that YouTube / Facebook Page / Marketplace / Instagram
// views count in the admin visits, and that they stay PRIVATE. The
// GitHub repo is public, so the numbers must never live in the repo,
// in public/, or behind any unauthenticated route. They are stored in
// the metadata of the same internal inactive Stripe product that holds
// department password hashes (see staffAccess.ts), and are rendered
// only inside the password-protected admin for Owner + Accounting.
//
// Refresh: a weekly Muse job pulls fresh numbers from the connected
// Instagram/Facebook accounts and the public YouTube channel page, then
// POSTs them to /api/admin/social-metrics with a sync key. Only the
// key's SHA-256 hash is in this file (safe to be public: the key is
// 256 bits of randomness, kept in Muse's private workspace). The
// endpoint can only WRITE a validated metrics snapshot — it never
// returns the stored numbers.

const INTERNAL_MARKER_KEY = "inewton_internal";
const INTERNAL_MARKER_VALUE = "staff_access_v1";
const INTERNAL_PRODUCT_NAME =
  "iNewton Staff Access (internal — do not delete)";
// Stripe metadata values cap at 500 chars, so the JSON snapshot is
// split across sm_0..sm_7 (8 x 450 = 3600 chars, plenty).
const CHUNK_KEYS = ["sm_0", "sm_1", "sm_2", "sm_3", "sm_4", "sm_5", "sm_6", "sm_7"];
const CHUNK_SIZE = 450;

const SYNC_KEY_SHA256 =
  "0181ab31ea3bfe1f92bf14233b93c8993649f416731d58d3b0fc2dcb79904281";

export type SocialMetrics = {
  updatedAt: string; // YYYY-MM-DD
  instagram: {
    handle: string;
    views: number;
    viewers: number | null;
    profileVisits: number | null;
    followers: number | null;
    posts: number | null;
    periodLabel: string;
  };
  facebookPage: {
    name: string;
    views: number;
    uniqueViewers: number | null;
    profileVisits: number | null;
    followers: number | null;
    newFollowers: number | null;
    publishedContent: number | null;
    periodLabel: string;
  };
  marketplace: {
    activeListings: number;
    listingViews: number | null; // null = tool does not return views
    periodLabel: string;
  };
  youtube: {
    handle: string;
    views: number;
    subscribers: number | null;
    videos: number | null;
    periodLabel: string;
  };
};

function isNonNegInt(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e12;
}
function isNullableCount(v: unknown): v is number | null {
  return v === null || isNonNegInt(v);
}
function isShortString(v: unknown): v is string {
  return typeof v === "string" && v.length > 0 && v.length <= 160;
}

/** Strict shape check for a metrics snapshot (endpoint + read path). */
export function validateSocialMetrics(v: unknown): SocialMetrics | null {
  if (!v || typeof v !== "object") return null;
  const m = v as Record<string, any>;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(m.updatedAt ?? ""))) return null;
  const ig = m.instagram ?? {};
  const fb = m.facebookPage ?? {};
  const mp = m.marketplace ?? {};
  const yt = m.youtube ?? {};
  if (
    !isShortString(ig.handle) || !isNonNegInt(ig.views) ||
    !isNullableCount(ig.viewers) || !isNullableCount(ig.profileVisits) ||
    !isNullableCount(ig.followers) || !isNullableCount(ig.posts) ||
    !isShortString(ig.periodLabel)
  ) return null;
  if (
    !isShortString(fb.name) || !isNonNegInt(fb.views) ||
    !isNullableCount(fb.uniqueViewers) || !isNullableCount(fb.profileVisits) ||
    !isNullableCount(fb.followers) || !isNullableCount(fb.newFollowers) ||
    !isNullableCount(fb.publishedContent) || !isShortString(fb.periodLabel)
  ) return null;
  if (
    !isNonNegInt(mp.activeListings) || !isNullableCount(mp.listingViews) ||
    !isShortString(mp.periodLabel)
  ) return null;
  if (
    !isShortString(yt.handle) || !isNonNegInt(yt.views) ||
    !isNullableCount(yt.subscribers) || !isNullableCount(yt.videos) ||
    !isShortString(yt.periodLabel)
  ) return null;
  return m as SocialMetrics;
}

export function verifySyncKey(provided: string | null): boolean {
  if (!provided) return false;
  const digest = createHash("sha256").update(provided).digest();
  const expected = Buffer.from(SYNC_KEY_SHA256, "hex");
  return digest.length === expected.length && timingSafeEqual(digest, expected);
}

async function findInternalProduct(
  stripe: Stripe,
): Promise<Stripe.Product | null> {
  let startingAfter: string | undefined;
  for (let page = 0; page < 10; page++) {
    const list = await stripe.products.list({
      limit: 100,
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    });
    const found = list.data.find(
      (prod) => prod.metadata?.[INTERNAL_MARKER_KEY] === INTERNAL_MARKER_VALUE,
    );
    if (found) return found;
    if (!list.has_more || list.data.length === 0) return null;
    startingAfter = list.data[list.data.length - 1].id;
  }
  return null;
}

/**
 * Read the private snapshot. Returns null when none stored yet or
 * storage is unavailable — callers show an honest "updating" state,
 * never invented numbers. Server-only: only call after auth checks.
 */
export async function readSocialMetrics(): Promise<SocialMetrics | null> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return null;
  try {
    const stripe = new Stripe(secret);
    const product = await findInternalProduct(stripe);
    if (!product) return null;
    const json = CHUNK_KEYS.map((k) => product.metadata?.[k] ?? "").join("");
    if (!json) return null;
    return validateSocialMetrics(JSON.parse(json));
  } catch (err) {
    console.error("Social metrics load failed:", err);
    return null;
  }
}

/** Store a validated snapshot, preserving password-hash metadata. */
export async function writeSocialMetrics(metrics: SocialMetrics): Promise<void> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error("Stripe is not configured");
  const json = JSON.stringify(metrics);
  if (json.length > CHUNK_KEYS.length * CHUNK_SIZE) {
    throw new Error("Metrics snapshot too large");
  }
  const stripe = new Stripe(secret);
  let product = await findInternalProduct(stripe);
  if (!product) {
    product = await stripe.products.create({
      name: INTERNAL_PRODUCT_NAME,
      active: false,
      metadata: { [INTERNAL_MARKER_KEY]: INTERNAL_MARKER_VALUE },
    });
  }
  const changes: Record<string, string> = {};
  CHUNK_KEYS.forEach((key, i) => {
    changes[key] = json.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
  });
  await stripe.products.update(product.id, {
    metadata: {
      ...(product.metadata ?? {}),
      ...changes,
      [INTERNAL_MARKER_KEY]: INTERNAL_MARKER_VALUE,
    },
  });
}
