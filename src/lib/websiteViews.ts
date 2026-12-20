import Stripe from "stripe";

// Anonymous aggregate website view counting (2026-12-20).
//
// Isaac asked: "website view also to see how many people view, no
// personal data collected — just number." So this counts NUMBERS
// ONLY: total page views and visits (browser sessions), per day.
// Nothing about a visitor is collected or stored: no identifier, no
// cookie, no IP address, no user-agent, no page path, no referrer,
// no fingerprint. The browser sends only {kind:"pageview"|"visit"}
// (see ViewCounter.tsx); a sessionStorage flag on the visitor's own
// device decides "visit" vs "pageview" and never leaves the device.
//
// Because there is no identifier, we cannot know unique people —
// "visits" means anonymous browser sessions, and the admin UI says
// exactly that. Counting started 2026-12-20; earlier views are
// unknown and are never backfilled or invented.
//
// Storage: aggregate counters in metadata of the same internal
// inactive Stripe product that holds staff password hashes (staff_*)
// and private social metrics (sm_*) — see staffAccess.ts /
// socialMetrics.ts. This module only touches its own wv_* keys and
// preserves every other metadata key. The repo is public, so counts
// never live in the repo. Daily buckets are pruned to the last 31
// days (Stripe metadata: max 50 keys, 500 chars per value; the JSON
// snapshot is split across wv_0..wv_3).

export const WEBSITE_COUNTING_SINCE = "2026-12-20";

const INTERNAL_MARKER_KEY = "inewton_internal";
const INTERNAL_MARKER_VALUE = "staff_access_v1";
const INTERNAL_PRODUCT_NAME =
  "iNewton Staff Access (internal — do not delete)";
const CHUNK_KEYS = ["wv_0", "wv_1", "wv_2", "wv_3"];
const CHUNK_SIZE = 450;
const KEEP_DAYS = 31;

export type ViewKind = "pageview" | "visit";

/** Stored shape: totals + daily [views, visits] buckets (YYYYMMDD). */
export type WebsiteViewData = {
  since: string;
  totalViews: number;
  totalVisits: number;
  days: Record<string, [number, number]>;
};

export type WebsiteViewSummary = {
  since: string;
  viewsToday: number;
  views7d: number;
  views30d: number;
  viewsTotal: number;
  visitsToday: number;
  visits7d: number;
  visits30d: number;
  visitsTotal: number;
  /** Last 14 Toronto days, oldest first, for the Analytics chart. */
  daily14: { dayKey: string; label: string; views: number; visits: number }[];
};

export function emptyViewData(): WebsiteViewData {
  return {
    since: WEBSITE_COUNTING_SINCE,
    totalViews: 0,
    totalVisits: 0,
    days: {},
  };
}

/** Toronto calendar day as YYYYMMDD (the store's timezone). */
export function torontoDayKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}${get("month")}${get("day")}`;
}

/** Shift a YYYYMMDD key by whole days (UTC arithmetic on the key). */
export function shiftDayKey(dayKey: string, deltaDays: number): string {
  const y = Number(dayKey.slice(0, 4));
  const m = Number(dayKey.slice(4, 6));
  const d = Number(dayKey.slice(6, 8));
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}`;
}

function isCount(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e12;
}

/** Strict parse of the stored snapshot; null on anything malformed. */
export function parseViewData(json: string): WebsiteViewData | null {
  try {
    const v = JSON.parse(json) as Record<string, unknown>;
    if (typeof v.since !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v.since)) {
      return null;
    }
    if (!isCount(v.totalViews) || !isCount(v.totalVisits)) return null;
    if (!v.days || typeof v.days !== "object" || Array.isArray(v.days)) {
      return null;
    }
    const days: Record<string, [number, number]> = {};
    for (const [key, pair] of Object.entries(v.days)) {
      if (!/^\d{8}$/.test(key)) return null;
      if (!Array.isArray(pair) || pair.length !== 2) return null;
      if (!isCount(pair[0]) || !isCount(pair[1])) return null;
      days[key] = [pair[0], pair[1]];
    }
    return {
      since: v.since,
      totalViews: v.totalViews,
      totalVisits: v.totalVisits,
      days,
    };
  } catch {
    return null;
  }
}

/**
 * Add one view (and a visit when kind is "visit") to the counters,
 * pruning daily buckets older than KEEP_DAYS. Pure — unit-tested.
 */
export function incrementViewData(
  data: WebsiteViewData,
  kind: ViewKind,
  dayKey: string,
): WebsiteViewData {
  const days: Record<string, [number, number]> = {};
  const oldestKept = shiftDayKey(dayKey, -(KEEP_DAYS - 1));
  for (const [key, pair] of Object.entries(data.days)) {
    if (key >= oldestKept) days[key] = [pair[0], pair[1]];
  }
  const today = days[dayKey] ?? [0, 0];
  today[0] += 1;
  if (kind === "visit") today[1] += 1;
  days[dayKey] = today;
  return {
    since: data.since,
    totalViews: data.totalViews + 1,
    totalVisits: data.totalVisits + (kind === "visit" ? 1 : 0),
    days,
  };
}

export function summarizeViewData(
  data: WebsiteViewData,
  now: Date,
): WebsiteViewSummary {
  const todayKey = torontoDayKey(now);
  const sum = (fromKey: string, index: 0 | 1) =>
    Object.entries(data.days)
      .filter(([key]) => key >= fromKey && key <= todayKey)
      .reduce((acc, [, pair]) => acc + pair[index], 0);
  const daily14 = Array.from({ length: 14 }, (_, i) => {
    const dayKey = shiftDayKey(todayKey, i - 13);
    const pair = data.days[dayKey] ?? [0, 0];
    return {
      dayKey,
      label: `${dayKey.slice(4, 6)}/${dayKey.slice(6, 8)}`,
      views: pair[0],
      visits: pair[1],
    };
  });
  return {
    since: data.since,
    viewsToday: sum(todayKey, 0),
    views7d: sum(shiftDayKey(todayKey, -6), 0),
    views30d: sum(shiftDayKey(todayKey, -29), 0),
    viewsTotal: data.totalViews,
    visitsToday: sum(todayKey, 1),
    visits7d: sum(shiftDayKey(todayKey, -6), 1),
    visits30d: sum(shiftDayKey(todayKey, -29), 1),
    visitsTotal: data.totalVisits,
    daily14,
  };
}

const BOT_UA =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegram|discord|slackbot|twitterbot|linkedinbot|pinterest|embedly|quora link preview|headless|phantom|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|python-requests|curl\/|wget|axios|node-fetch|go-http|java\/|libwww|scrapy|semrush|ahrefs|mj12|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot|anthropic|openai|perplexity/i;

/** Transient bot check — the user-agent is never stored or logged. */
export function isBotUserAgent(ua: string | null): boolean {
  if (!ua || ua.length < 10) return true; // real browsers send a long UA
  return BOT_UA.test(ua);
}

// Cache only the internal product's id in module scope (not counts),
// so each beacon is one retrieve + one update on fresh metadata.
let cachedProductId: string | null = null;

async function findInternalProduct(
  stripe: Stripe,
): Promise<Stripe.Product | null> {
  if (cachedProductId) {
    try {
      return await stripe.products.retrieve(cachedProductId);
    } catch {
      cachedProductId = null;
    }
  }
  let startingAfter: string | undefined;
  for (let page = 0; page < 10; page++) {
    const list = await stripe.products.list({
      limit: 100,
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    });
    const found = list.data.find(
      (prod) => prod.metadata?.[INTERNAL_MARKER_KEY] === INTERNAL_MARKER_VALUE,
    );
    if (found) {
      cachedProductId = found.id;
      return found;
    }
    if (!list.has_more || list.data.length === 0) return null;
    startingAfter = list.data[list.data.length - 1].id;
  }
  return null;
}

function readDataFromMetadata(
  metadata: Record<string, string> | null | undefined,
): WebsiteViewData {
  const json = CHUNK_KEYS.map((k) => metadata?.[k] ?? "").join("");
  if (!json) return emptyViewData();
  return parseViewData(json) ?? emptyViewData();
}

/**
 * Read the aggregate counts for the admin. Server-only: call only
 * after auth checks (Owner + Accounting). Null when storage is
 * unavailable — the UI then says counting is starting, never invents.
 */
export async function readWebsiteViews(): Promise<WebsiteViewSummary | null> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return null;
  try {
    const stripe = new Stripe(secret);
    const product = await findInternalProduct(stripe);
    if (!product) return summarizeViewData(emptyViewData(), new Date());
    return summarizeViewData(
      readDataFromMetadata(product.metadata),
      new Date(),
    );
  } catch (err) {
    console.error("Website views load failed:", err);
    return null;
  }
}

/**
 * Record one anonymous view. Best-effort: any failure is swallowed by
 * the caller (the beacon always returns 204 and never breaks a page).
 * Read-modify-write on fresh metadata; at this store's traffic level
 * a rare simultaneous-beacon race may lose a count, which is
 * acceptable for an aggregate number and documented here.
 */
export async function recordWebsiteView(kind: ViewKind): Promise<void> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return;
  const stripe = new Stripe(secret);
  let product = await findInternalProduct(stripe);
  if (!product) {
    product = await stripe.products.create({
      name: INTERNAL_PRODUCT_NAME,
      active: false,
      metadata: { [INTERNAL_MARKER_KEY]: INTERNAL_MARKER_VALUE },
    });
    cachedProductId = product.id;
  }
  const next = incrementViewData(
    readDataFromMetadata(product.metadata),
    kind,
    torontoDayKey(new Date()),
  );
  const json = JSON.stringify(next);
  if (json.length > CHUNK_KEYS.length * CHUNK_SIZE) {
    throw new Error("Website view counters too large");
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
