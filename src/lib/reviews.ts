import { randomBytes } from "crypto";
import Stripe from "stripe";

// Customer reviews under canvas products (2026-12-21, Isaac's request:
// "Customer can leave review as comments under products").
//
// Honest by design: no fake reviews ever, submissions are PENDING and
// only appear after the owner approves them in /admin Reviews tab.
// No email is collected — display name, stars and comment only.
//
// Storage: still no database, so reviews live in the metadata of a
// DEDICATED internal inactive Stripe product (same pattern as
// staffAccess.ts, but a separate product so review writes can never
// clobber staff password hashes / social metrics / view counters, and
// so the 50-metadata-key limit is spent on reviews alone). Chunked
// JSON in rv_* keys (Stripe caps values at 500 chars). Rejected
// reviews are deleted immediately (pruned), never kept. A Phase 2
// database would replace this store.
//
// Cap: MAX_REVIEWS records and a hard JSON byte budget that fits the
// chunk keys. When full, new submissions get a friendly error instead
// of silently dropping anything.

export type ReviewStatus = "pending" | "approved";

export type ProductReview = {
  id: string;
  handle: string;
  title: string;
  name: string;
  stars: number;
  comment: string;
  /** Epoch ms submitted. */
  ts: number;
  status: ReviewStatus;
};

export type PublicReview = {
  name: string;
  stars: number;
  comment: string;
  date: string; // ISO date (yyyy-mm-dd)
};

const INTERNAL_MARKER_KEY = "inewton_internal";
const INTERNAL_MARKER_VALUE = "product_reviews_v1";
const INTERNAL_PRODUCT_NAME =
  "iNewton Product Reviews (internal — do not delete)";

// 40 chunk keys x 480 chars = 19,200 chars of JSON. Plus the marker
// key that is 41 of Stripe's 50 metadata keys — comfortable headroom.
const CHUNK_SIZE = 480;
const CHUNK_KEYS = Array.from({ length: 40 }, (_, i) =>
  `rv_${String(i).padStart(2, "0")}`,
);
export const MAX_REVIEWS = 150;
const MAX_JSON_CHARS = CHUNK_KEYS.length * CHUNK_SIZE;

export class ReviewStorageError extends Error {}
export class ReviewFullError extends Error {}

// ------------------------------------------------------------- validation

const URL_RE =
  /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|ca|net|org|io|co|shop|store|xyz|info|biz)\b)/i;

export type ReviewInput = {
  handle: unknown;
  name: unknown;
  stars: unknown;
  comment: unknown;
  /** Honeypot: real visitors never fill this. */
  website?: unknown;
};

export type ValidReview = {
  handle: string;
  name: string;
  stars: number;
  comment: string;
};

export function validateReviewInput(
  input: ReviewInput,
): { ok: true; value: ValidReview } | { ok: false; error: string } {
  if (typeof input.website === "string" && input.website.trim() !== "") {
    return { ok: false, error: "spam" };
  }
  const handle = typeof input.handle === "string" ? input.handle.trim() : "";
  if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(handle)) {
    return { ok: false, error: "Unknown product." };
  }
  const name =
    typeof input.name === "string"
      ? input.name.replace(/\s+/g, " ").trim()
      : "";
  if (name.length < 2 || name.length > 40) {
    return { ok: false, error: "Please enter a display name (2–40 characters)." };
  }
  if (URL_RE.test(name) || /[<>]/.test(name)) {
    return { ok: false, error: "Please use a plain display name, no links." };
  }
  const stars = Number(input.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { ok: false, error: "Please pick a star rating (1–5)." };
  }
  const comment =
    typeof input.comment === "string" ? input.comment.trim() : "";
  if (comment.length < 3 || comment.length > 1000) {
    return {
      ok: false,
      error: "Please write a short comment (3–1000 characters).",
    };
  }
  if (URL_RE.test(comment)) {
    return { ok: false, error: "Links are not allowed in reviews." };
  }
  // Plain text only: strip angle brackets so nothing can render as HTML
  // even if a future surface forgets to escape (React escapes anyway).
  const cleanComment = comment.replace(/[<>]/g, "");
  const cleanName = name.replace(/[<>]/g, "");
  return {
    ok: true,
    value: { handle, name: cleanName, stars, comment: cleanComment },
  };
}

// ------------------------------------------------------- encode / decode
// Compact tuple form keeps the JSON small:
// [id, handle, title, name, stars, comment, ts, status(0=pending,1=approved)]

type ReviewTuple = [string, string, string, string, number, string, number, number];

export function encodeReviews(reviews: ProductReview[]): string {
  const tuples: ReviewTuple[] = reviews.map((r) => [
    r.id,
    r.handle,
    r.title,
    r.name,
    r.stars,
    r.comment,
    r.ts,
    r.status === "approved" ? 1 : 0,
  ]);
  return JSON.stringify(tuples);
}

export function decodeReviews(json: string): ProductReview[] {
  if (!json) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const out: ProductReview[] = [];
  for (const t of parsed) {
    if (!Array.isArray(t) || t.length !== 8) continue;
    const [id, handle, title, name, stars, comment, ts, status] = t as ReviewTuple;
    if (
      typeof id !== "string" ||
      typeof handle !== "string" ||
      typeof name !== "string" ||
      typeof comment !== "string" ||
      typeof stars !== "number" ||
      typeof ts !== "number"
    ) {
      continue;
    }
    out.push({
      id,
      handle,
      title: typeof title === "string" ? title : handle,
      name,
      stars: Math.min(5, Math.max(1, Math.round(stars))),
      comment,
      ts,
      status: status === 1 ? "approved" : "pending",
    });
  }
  return out;
}

export function chunkJson(json: string): Record<string, string> {
  const changes: Record<string, string> = {};
  CHUNK_KEYS.forEach((key, i) => {
    changes[key] = json.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
  });
  return changes;
}

export function joinChunks(
  metadata: Record<string, string> | null | undefined,
): string {
  return CHUNK_KEYS.map((k) => metadata?.[k] ?? "").join("");
}

// ------------------------------------------------------------------ store

export interface ReviewStore {
  readAll(): Promise<ProductReview[]>;
  writeAll(reviews: ProductReview[]): Promise<void>;
}

let cachedProductId: string | null = null;

class StripeReviewStore implements ReviewStore {
  private stripe: Stripe;
  private productId: string | null = cachedProductId;
  private productMetadata: Record<string, string> | null = null;

  constructor(secret: string) {
    this.stripe = new Stripe(secret);
  }

  private async findProduct(): Promise<Stripe.Product | null> {
    if (this.productId) {
      try {
        const product = await this.stripe.products.retrieve(this.productId);
        this.productMetadata = { ...(product.metadata ?? {}) };
        return product;
      } catch {
        this.productId = null;
        cachedProductId = null;
      }
    }
    let startingAfter: string | undefined;
    for (let page = 0; page < 10; page++) {
      const list = await this.stripe.products.list({
        limit: 100,
        ...(startingAfter ? { starting_after: startingAfter } : {}),
      });
      const found = list.data.find(
        (prod) =>
          prod.metadata?.[INTERNAL_MARKER_KEY] === INTERNAL_MARKER_VALUE,
      );
      if (found) {
        this.productId = found.id;
        cachedProductId = found.id;
        this.productMetadata = { ...(found.metadata ?? {}) };
        return found;
      }
      if (!list.has_more || list.data.length === 0) return null;
      startingAfter = list.data[list.data.length - 1].id;
    }
    return null;
  }

  private async findOrCreateProduct(): Promise<Stripe.Product> {
    const existing = await this.findProduct();
    if (existing) return existing;
    const created = await this.stripe.products.create({
      name: INTERNAL_PRODUCT_NAME,
      active: false,
      metadata: { [INTERNAL_MARKER_KEY]: INTERNAL_MARKER_VALUE },
    });
    this.productId = created.id;
    cachedProductId = created.id;
    this.productMetadata = { ...(created.metadata ?? {}) };
    return created;
  }

  async readAll(): Promise<ProductReview[]> {
    const product = await this.findProduct();
    if (!product) return [];
    return decodeReviews(joinChunks(product.metadata));
  }

  async writeAll(reviews: ProductReview[]): Promise<void> {
    const json = encodeReviews(reviews);
    if (json.length > MAX_JSON_CHARS) throw new ReviewFullError("full");
    const product = await this.findOrCreateProduct();
    const updated = await this.stripe.products.update(product.id, {
      metadata: {
        ...(this.productMetadata ?? product.metadata ?? {}),
        ...chunkJson(json),
        [INTERNAL_MARKER_KEY]: INTERNAL_MARKER_VALUE,
      },
    });
    this.productMetadata = { ...(updated.metadata ?? {}) };
  }
}

class MemoryReviewStore implements ReviewStore {
  private reviews: ProductReview[] = [];
  async readAll() {
    return [...this.reviews];
  }
  async writeAll(reviews: ProductReview[]) {
    if (encodeReviews(reviews).length > MAX_JSON_CHARS) {
      throw new ReviewFullError("full");
    }
    this.reviews = [...reviews];
  }
}

const globalForMemory = globalThis as unknown as {
  __inewtonMemoryReviewStore?: MemoryReviewStore;
};

function memoryStoreAllowed(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.REVIEWS_STORE === "memory"
  );
}

export function getReviewStore(): ReviewStore | null {
  if (memoryStoreAllowed()) {
    if (!globalForMemory.__inewtonMemoryReviewStore) {
      globalForMemory.__inewtonMemoryReviewStore = new MemoryReviewStore();
    }
    return globalForMemory.__inewtonMemoryReviewStore;
  }
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return null;
  return new StripeReviewStore(secret);
}

// ------------------------------------------------------------- public API

/** All reviews (pending + approved). Throws ReviewStorageError on failure. */
export async function readAllReviews(
  store: ReviewStore | null = getReviewStore(),
): Promise<ProductReview[]> {
  if (!store) throw new ReviewStorageError("unavailable");
  try {
    const reviews = await store.readAll();
    return reviews.sort((a, b) => b.ts - a.ts);
  } catch (err) {
    if (err instanceof ReviewStorageError) throw err;
    console.error("Review read failed:", err);
    throw new ReviewStorageError("unavailable");
  }
}

/** Approved reviews for one product, newest first. Empty on any failure
 *  so the product page always renders. */
export async function approvedReviewsForHandle(
  handle: string,
  store: ReviewStore | null = getReviewStore(),
): Promise<PublicReview[]> {
  try {
    const all = await readAllReviews(store);
    return all
      .filter((r) => r.handle === handle && r.status === "approved")
      .map((r) => ({
        name: r.name,
        stars: r.stars,
        comment: r.comment,
        date: new Date(r.ts).toISOString().slice(0, 10),
      }));
  } catch {
    return [];
  }
}

/** Add a PENDING review. Never auto-published. */
export async function submitReview(
  value: ValidReview,
  title: string,
  store: ReviewStore | null = getReviewStore(),
): Promise<ProductReview> {
  if (!store) throw new ReviewStorageError("unavailable");
  let all: ProductReview[];
  try {
    all = await store.readAll();
  } catch (err) {
    console.error("Review submit read failed:", err);
    throw new ReviewStorageError("unavailable");
  }
  if (all.length >= MAX_REVIEWS) throw new ReviewFullError("full");
  const review: ProductReview = {
    id: randomBytes(6).toString("hex"),
    handle: value.handle,
    title,
    name: value.name,
    stars: value.stars,
    comment: value.comment,
    ts: Date.now(),
    status: "pending",
  };
  try {
    await store.writeAll([...all, review]);
  } catch (err) {
    if (err instanceof ReviewFullError) throw err;
    console.error("Review submit write failed:", err);
    throw new ReviewStorageError("unavailable");
  }
  return review;
}

export type ModerateAction = "approve" | "reject" | "delete";

/**
 * Owner moderation. approve: pending -> approved (visible on site).
 * reject/delete: record removed entirely (pruned, frees storage).
 * Caller must already have verified an owner session.
 */
export async function moderateReview(
  id: string,
  action: ModerateAction,
  store: ReviewStore | null = getReviewStore(),
): Promise<{ ok: boolean }> {
  if (!store || !id) return { ok: false };
  try {
    const all = await store.readAll();
    let next: ProductReview[];
    if (action === "approve") {
      if (!all.some((r) => r.id === id)) return { ok: false };
      next = all.map((r) =>
        r.id === id ? { ...r, status: "approved" as ReviewStatus } : r,
      );
    } else {
      next = all.filter((r) => r.id !== id);
      if (next.length === all.length) return { ok: false };
    }
    await store.writeAll(next);
    return { ok: true };
  } catch (err) {
    console.error("Review moderation failed:", err);
    return { ok: false };
  }
}
