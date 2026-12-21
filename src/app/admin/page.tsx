import type { CSSProperties } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Stripe from "stripe";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_ROLES,
  DEPARTMENT_ROLES,
  ROLE_ACCESS_SUMMARY,
  ROLE_LABELS,
  anyPasswordConfigured,
  canEditShipping,
  canSeeRevenue,
  canSeeShipTo,
  canViewTab,
  isDepartmentRole,
  makeSessionValue,
  tabsForRole,
  type AdminRole,
  type AdminTab,
} from "@/lib/adminAuth";
import {
  authenticatePassword,
  getSessionRoleAsync,
  getStaffAccessStatus,
  isOwnerSession,
  removeDepartmentPassword,
  setDepartmentPassword,
} from "@/lib/staffAccess";
import AdminAssistant, {
  type AssistantSummary,
} from "@/components/AdminAssistant";
import {
  readSocialMetrics,
  type SocialMetrics,
} from "@/lib/socialMetrics";
import {
  readWebsiteViews,
  type WebsiteViewSummary,
} from "@/lib/websiteViews";
import {
  moderateReview,
  readAllReviews,
  type ProductReview,
} from "@/lib/reviews";

export const metadata = {
  title: "Store manager | iNewton",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

// Department access: one shared password per department, set by the
// owner right here in the Staff tab (hashed, stored via staffAccess.ts —
// no Vercel step). Permissions are enforced here on the server — a
// department never receives data it must not see (it is not rendered at
// all, not merely hidden). HR never triggers a Stripe order load and
// sees the Staff tab read-only. Named individual accounts need a
// database (Phase 2).

type OrderItem = { desc: string; qty: number; amountCents: number };

type OrderRow = {
  id: string;
  created: number;
  email: string;
  name: string;
  totalCents: number;
  currency: string;
  status: string;
  tracking: string;
  carrier: string;
  items: OrderItem[];
  address: string;
  country: string;
  reviewRating: number | null;
  reviewProduct: string;
};

const STATUSES = [
  { value: "pending", label: "To ship" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
] as const;

const TAB_LABELS: Record<AdminTab, string> = {
  dashboard: "Dashboard",
  orders: "Orders",
  analytics: "Analytics",
  design: "Design",
  staff: "Staff & Departments",
  reviews: "Reviews",
  assistant: "Assistant",
};

const DAY_MS = 24 * 60 * 60 * 1000;
// Late definitions, also stated in the UI:
// pending/to-ship older than 5 days = late to ship;
// shipped older than 14 days and not delivered = late delivery.
const LATE_TO_SHIP_DAYS = 5;
const LATE_DELIVERY_DAYS = 14;

function statusLabel(status: string): string {
  return STATUSES.find((s) => s.value === status)?.label ?? "To ship";
}

function money(cents: number, currency = "cad"): string {
  return `$${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
}

function ageDays(order: OrderRow, now: number): number {
  return Math.max(0, Math.floor((now - order.created) / DAY_MS));
}

function lateReason(order: OrderRow, now: number): string | null {
  const ageMs = now - order.created;
  if (order.status === "pending" && ageMs > LATE_TO_SHIP_DAYS * DAY_MS) {
    return "Late to ship";
  }
  if (order.status === "shipped" && ageMs > LATE_DELIVERY_DAYS * DAY_MS) {
    return "Late delivery";
  }
  return null;
}

function formatAddress(s: Stripe.Checkout.Session): string {
  const ship = s.collected_information?.shipping_details;
  const a = ship?.address ?? s.customer_details?.address;
  if (!a) return "";
  const lines = [
    ship?.name ?? s.customer_details?.name ?? "",
    a.line1 ?? "",
    a.line2 ?? "",
    [a.city, a.state, a.postal_code].filter(Boolean).join(" "),
    a.country ?? "",
  ].filter((x) => x && x.trim().length > 0);
  return lines.join(", ");
}

async function getOrders(): Promise<{ orders: OrderRow[]; error: string | null }> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return { orders: [], error: "Stripe is not connected on this deployment." };
  try {
    const stripe = new Stripe(secret);
    const sessions = await stripe.checkout.sessions.list({
      limit: 100,
      expand: ["data.line_items"],
    });
    const orders: OrderRow[] = sessions.data
      .filter((s) => s.payment_status === "paid")
      .map((s) => {
        const rating = Number(s.metadata?.review_rating ?? "");
        return {
          id: s.id,
          created: s.created * 1000,
          email: s.customer_details?.email ?? s.customer_email ?? "",
          name:
            s.collected_information?.shipping_details?.name ??
            s.customer_details?.name ??
            "",
          totalCents: s.amount_total ?? 0,
          currency: s.currency ?? "cad",
          status: s.metadata?.fulfillment_status ?? "pending",
          tracking: s.metadata?.tracking_number ?? "",
          carrier: s.metadata?.carrier ?? "",
          items: (s.line_items?.data ?? []).map((li) => ({
            desc: li.description ?? "",
            qty: li.quantity ?? 1,
            amountCents: li.amount_total ?? 0,
          })),
          address: formatAddress(s),
          country:
            s.collected_information?.shipping_details?.address?.country ??
            s.customer_details?.address?.country ??
            "",
          reviewRating:
            Number.isFinite(rating) && rating >= 1 && rating <= 5 ? rating : null,
          reviewProduct: s.metadata?.review_product ?? "",
        };
      });
    return { orders, error: null };
  } catch (err) {
    console.error("Admin orders load failed:", err);
    return { orders: [], error: "Could not load orders from Stripe. Please try again." };
  }
}

type ProductStat = { name: string; units: number; revenueCents: number };
type ReviewStat = {
  product: string;
  count: number;
  fiveStar: number;
  ratingSum: number;
};

function computeStats(orders: OrderRow[], now: number) {
  const revenueCents = orders.reduce((sum, o) => sum + o.totalCents, 0);
  const pending = orders.filter((o) => o.status === "pending").length;
  const shipped = orders.filter((o) => o.status === "shipped").length;
  const delivered = orders.filter((o) => o.status === "delivered").length;
  const lateOrders = orders
    .filter((o) => lateReason(o, now) !== null)
    .sort((a, b) => a.created - b.created);
  const lateToShip = lateOrders.filter(
    (o) => lateReason(o, now) === "Late to ship",
  ).length;
  const lateDelivery = lateOrders.length - lateToShip;

  const ordersByEmail = new Map<string, number>();
  for (const o of orders) {
    const key = o.email.trim().toLowerCase();
    if (key) ordersByEmail.set(key, (ordersByEmail.get(key) ?? 0) + 1);
  }
  const uniqueCustomers = ordersByEmail.size;
  const repeatCustomers = [...ordersByEmail.values()].filter((n) => n > 1).length;

  const productMap = new Map<string, ProductStat>();
  let totalUnits = 0;
  for (const o of orders) {
    for (const item of o.items) {
      const name = item.desc || "Canvas print";
      const stat = productMap.get(name) ?? { name, units: 0, revenueCents: 0 };
      stat.units += item.qty;
      stat.revenueCents += item.amountCents;
      productMap.set(name, stat);
      totalUnits += item.qty;
    }
  }
  const topProducts = [...productMap.values()].sort(
    (a, b) => b.units - a.units || b.revenueCents - a.revenueCents,
  );

  const last30 = orders.filter((o) => now - o.created <= 30 * DAY_MS);
  const daily14 = Array.from({ length: 14 }, (_, i) => {
    const dayStart = new Date(now - (13 - i) * DAY_MS);
    dayStart.setHours(0, 0, 0, 0);
    const start = dayStart.getTime();
    const dayOrders = orders.filter(
      (o) => o.created >= start && o.created < start + DAY_MS,
    );
    return {
      label: dayStart.toLocaleDateString("en-CA", {
        month: "short",
        day: "numeric",
      }),
      orders: dayOrders.length,
      revenueCents: dayOrders.reduce((sum, o) => sum + o.totalCents, 0),
    };
  });

  const countryMap = new Map<string, number>();
  for (const o of orders) {
    const key = o.country || "Unknown";
    countryMap.set(key, (countryMap.get(key) ?? 0) + 1);
  }
  const ordersByCountry = [...countryMap.entries()]
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count);

  const reviewed = orders.filter((o) => o.reviewRating !== null);
  const reviewMap = new Map<string, ReviewStat>();
  for (const o of reviewed) {
    const product =
      o.reviewProduct || o.items[0]?.desc || "Canvas print";
    const stat =
      reviewMap.get(product) ??
      { product, count: 0, fiveStar: 0, ratingSum: 0 };
    stat.count += 1;
    if (o.reviewRating === 5) stat.fiveStar += 1;
    stat.ratingSum += o.reviewRating ?? 0;
    reviewMap.set(product, stat);
  }
  const reviewsByProduct = [...reviewMap.values()].sort(
    (a, b) => b.fiveStar - a.fiveStar || b.count - a.count,
  );
  const fiveStarCount = reviewed.filter((o) => o.reviewRating === 5).length;
  const averageRating =
    reviewed.length > 0
      ? reviewed.reduce((sum, o) => sum + (o.reviewRating ?? 0), 0) /
        reviewed.length
      : null;

  return {
    totalOrders: orders.length,
    revenueCents,
    averageOrderCents: orders.length ? revenueCents / orders.length : 0,
    pending,
    shipped,
    delivered,
    lateOrders,
    lateToShip,
    lateDelivery,
    uniqueCustomers,
    repeatCustomers,
    topProducts,
    totalUnits,
    distinctDesignsSold: productMap.size,
    last30Orders: last30.length,
    last30RevenueCents: last30.reduce((sum, o) => sum + o.totalCents, 0),
    daily14,
    ordersByCountry,
    reviewsTotal: reviewed.length,
    fiveStarCount,
    averageRating,
    reviewsByProduct,
  };
}

async function login(formData: FormData) {
  "use server";
  const password = String(formData.get("password") ?? "");
  const auth = await authenticatePassword(password);
  if (!auth) {
    // Slow down password guessing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    redirect(
      anyPasswordConfigured()
        ? "/admin?error=wrong-password"
        : "/admin?error=not-configured",
    );
  }
  const { value, maxAge } = makeSessionValue(auth.role, auth.version);
  const store = await cookies();
  // Path "/" (not "/admin") so the anonymous view counter at
  // /api/view can see the session cookie and never count staff.
  store.set(ADMIN_COOKIE_NAME, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  redirect("/admin");
}

async function logout() {
  "use server";
  const store = await cookies();
  // Clear both the current "/" cookie and any older "/admin" cookie,
  // or the browser keeps one and sign-out does nothing.
  for (const path of ["/", "/admin"]) {
    store.set(ADMIN_COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path,
      maxAge: 0,
    });
  }
  redirect("/admin");
}

async function updateOrder(formData: FormData) {
  "use server";
  const store = await cookies();
  const role = await getSessionRoleAsync(store.get(ADMIN_COOKIE_NAME)?.value);
  if (!role) {
    redirect("/admin");
  }
  // Server-enforced: only owner + shipping may save shipping details.
  if (!canEditShipping(role)) {
    redirect("/admin?tab=orders");
  }
  const secret = process.env.STRIPE_SECRET_KEY;
  const sessionId = String(formData.get("sessionId") ?? "");
  const rawStatus = String(formData.get("status") ?? "pending");
  const status = STATUSES.some((s) => s.value === rawStatus)
    ? rawStatus
    : "pending";
  const tracking = String(formData.get("tracking") ?? "").trim();
  const carrier = String(formData.get("carrier") ?? "").trim();
  if (!secret || !sessionId) {
    redirect("/admin?tab=orders");
  }
  try {
    const stripe = new Stripe(secret);
    await stripe.checkout.sessions.update(sessionId, {
      metadata: {
        fulfillment_status: status,
        tracking_number: tracking,
        carrier,
      },
    });
  } catch (err) {
    console.error("Admin order update failed:", err);
  }
  revalidatePath("/admin");
  redirect("/admin?tab=orders");
}

async function setStaffPassword(formData: FormData) {
  "use server";
  const store = await cookies();
  // Server-enforced: only the owner may set department passwords.
  if (!(await isOwnerSession(store.get(ADMIN_COOKIE_NAME)?.value))) {
    redirect("/admin");
  }
  const role = String(formData.get("role") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!isDepartmentRole(role)) {
    redirect("/admin?tab=staff&notice=error-invalid");
  }
  const result = await setDepartmentPassword(role, password);
  if (!result.ok) {
    redirect(`/admin?tab=staff&notice=error-${result.reason}`);
  }
  revalidatePath("/admin");
  redirect(`/admin?tab=staff&notice=saved-${role}`);
}

async function removeStaffPassword(formData: FormData) {
  "use server";
  const store = await cookies();
  // Server-enforced: only the owner may remove department access.
  if (!(await isOwnerSession(store.get(ADMIN_COOKIE_NAME)?.value))) {
    redirect("/admin");
  }
  const role = String(formData.get("role") ?? "");
  if (!isDepartmentRole(role)) {
    redirect("/admin?tab=staff&notice=error-invalid");
  }
  const result = await removeDepartmentPassword(role);
  if (!result.ok) {
    redirect("/admin?tab=staff&notice=error-storage");
  }
  revalidatePath("/admin");
  redirect(`/admin?tab=staff&notice=removed-${role}`);
}

async function moderateReviewAction(formData: FormData) {
  "use server";
  const store = await cookies();
  // Server-enforced: only the owner approves/rejects/deletes reviews.
  // Customer Support can view the Reviews tab but never moderate.
  if (!(await isOwnerSession(store.get(ADMIN_COOKIE_NAME)?.value))) {
    redirect("/admin");
  }
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  if (action !== "approve" && action !== "reject" && action !== "delete") {
    redirect("/admin?tab=reviews");
  }
  await moderateReview(id, action);
  revalidatePath("/admin");
  redirect("/admin?tab=reviews");
}

const STAFF_NOTICES: Record<string, { ok: boolean; text: string }> = {
  "error-too-short": {
    ok: false,
    text: "Password is too short — use at least 8 characters.",
  },
  "error-same-as-owner": {
    ok: false,
    text: "That is your owner password. Choose a different password for the department.",
  },
  "error-same-as-department": {
    ok: false,
    text: "That password is already used by another department. Choose a different one.",
  },
  "error-storage": {
    ok: false,
    text: "Saving is unavailable right now. Please try again in a few minutes.",
  },
  "error-invalid": { ok: false, text: "Something went wrong. Please try again." },
};

function staffNotice(notice: string | undefined): { ok: boolean; text: string } | null {
  if (!notice) return null;
  if (STAFF_NOTICES[notice]) return STAFF_NOTICES[notice];
  for (const prefix of ["saved-", "removed-"] as const) {
    if (notice.startsWith(prefix)) {
      const role = notice.slice(prefix.length);
      if (isDepartmentRole(role)) {
        return prefix === "saved-"
          ? {
              ok: true,
              text: `${ROLE_LABELS[role]} password saved. They can sign in at /admin with it right away — share it only with ${ROLE_LABELS[role]}.`,
            }
          : {
              ok: true,
              text: `${ROLE_LABELS[role]} access removed. Their password no longer works.`,
            };
      }
    }
  }
  return null;
}

const cardStyle: CSSProperties = {
  background: "#fff",
  border: "1px solid #e7e0d3",
  borderRadius: 8,
  padding: 16,
  marginBottom: 16,
};

const inputStyle: CSSProperties = {
  padding: "10px 12px",
  border: "1px solid #e7e0d3",
  borderRadius: 8,
  background: "#fff",
  fontSize: 14,
  width: "100%",
  boxSizing: "border-box",
};

const statGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
  gap: 12,
  marginTop: 16,
};

function StatCard({
  label,
  value,
  hint,
  highlight,
}: {
  label: string;
  value: string;
  hint?: string;
  highlight?: boolean;
}) {
  return (
    <div
      style={{
        ...cardStyle,
        marginBottom: 0,
        ...(highlight
          ? { borderColor: "#c0392b", background: "#fdf0ee" }
          : {}),
      }}
    >
      <div style={{ color: "#6f6a61", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.4 }}>
        {label}
      </div>
      <div
        style={{
          fontSize: 26,
          fontWeight: 700,
          marginTop: 4,
          color: highlight ? "#c0392b" : undefined,
        }}
      >
        {value}
      </div>
      {hint ? (
        <div style={{ color: "#6f6a61", fontSize: 12, marginTop: 2 }}>{hint}</div>
      ) : null}
    </div>
  );
}

function fmtCount(n: number | null): string {
  return n === null ? "—" : n.toLocaleString("en-CA");
}

// Private Visits & Views (2026-12-20): Instagram, Facebook Page,
// Marketplace and YouTube numbers count here too, not only website
// visits. Owner + Accounting ONLY (Isaac: "keep private") — callers
// must gate on seeViews; the numbers live in Stripe metadata, never
// in this public repo or any public route. Periods differ per
// channel, so there is deliberately no single added-up total.
function VisitsPanel({
  metrics,
  website,
}: {
  metrics: SocialMetrics | null;
  website: WebsiteViewSummary | null;
}) {
  const websiteCards: { label: string; value: string; hint: string }[] =
    website
      ? [
          {
            label: "Website page views · 30 days",
            value: fmtCount(website.views30d),
            hint: `${fmtCount(website.viewsToday)} today · ${fmtCount(website.views7d)} last 7 days · ${fmtCount(website.viewsTotal)} total since ${website.since}`,
          },
          {
            label: "Website visits · 30 days",
            value: fmtCount(website.visits30d),
            hint: `${fmtCount(website.visitsToday)} today · ${fmtCount(website.visits7d)} last 7 days · ${fmtCount(website.visitsTotal)} total since ${website.since}`,
          },
        ]
      : [
          {
            label: "Website views & visits",
            value: "—",
            hint: "Anonymous counting is starting — numbers will appear here",
          },
        ];
  if (!metrics) {
    return (
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Visits &amp; Views (private)</h3>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
          Channel numbers are being updated — Instagram, Facebook,
          Marketplace and YouTube views will appear here shortly.
        </p>
        <div style={{ ...statGridStyle, marginTop: 12 }}>
          {websiteCards.map((c) => (
            <StatCard key={c.label} label={c.label} value={c.value} hint={c.hint} />
          ))}
        </div>
        <WebsitePrivacyNote />
      </div>
    );
  }
  const cards: { label: string; value: string; hint: string }[] = [
    {
      label: `Instagram ${metrics.instagram.handle} views`,
      value: fmtCount(metrics.instagram.views),
      hint: `${metrics.instagram.periodLabel} · ${fmtCount(metrics.instagram.viewers)} viewers · ${fmtCount(metrics.instagram.profileVisits)} profile visits · ${fmtCount(metrics.instagram.followers)} followers`,
    },
    {
      label: "Facebook Page views",
      value: fmtCount(metrics.facebookPage.views),
      hint: `${metrics.facebookPage.periodLabel} · ${fmtCount(metrics.facebookPage.uniqueViewers)} viewers · ${fmtCount(metrics.facebookPage.profileVisits)} profile visits · ${fmtCount(metrics.facebookPage.followers)} followers`,
    },
    {
      label: "Marketplace listings",
      value: fmtCount(metrics.marketplace.activeListings),
      hint:
        metrics.marketplace.listingViews === null
          ? `${metrics.marketplace.periodLabel} · listing view counts are not returned by Facebook's tool, so active listings are shown instead of inventing views`
          : `${metrics.marketplace.periodLabel} · ${fmtCount(metrics.marketplace.listingViews)} listing views`,
    },
    {
      label: `YouTube ${metrics.youtube.handle} views`,
      value: fmtCount(metrics.youtube.views),
      hint: `${metrics.youtube.periodLabel} · ${fmtCount(metrics.youtube.subscribers)} subscribers · ${fmtCount(metrics.youtube.videos)} videos`,
    },
    ...websiteCards,
  ];
  return (
    <div style={cardStyle}>
      <h3 style={{ marginTop: 0 }}>Visits &amp; Views (private)</h3>
      <p style={{ color: "#6f6a61", fontSize: 13, marginTop: 0 }}>
        Only Owner and Accounting see this. Each channel counts over its
        own period (shown under each number), so they are not added into
        one total. Updated {metrics.updatedAt}; refreshed weekly.
      </p>
      <div style={statGridStyle}>
        {cards.map((c) => (
          <StatCard key={c.label} label={c.label} value={c.value} hint={c.hint} />
        ))}
      </div>
      <WebsitePrivacyNote />
    </div>
  );
}

function WebsitePrivacyNote() {
  return (
    <p style={{ color: "#6f6a61", fontSize: 12, marginBottom: 0, lineHeight: 1.5 }}>
      Website counting is anonymous numbers only — no personal data, no
      cookies, no identifiers. &ldquo;Visits&rdquo; means browser sessions
      counted anonymously; we cannot know unique people without tracking,
      so none is collected. Signed-in staff and obvious bots are not
      counted. Counting since December 20, 2026.
    </p>
  );
}

function WebsiteDailyChart({ website }: { website: WebsiteViewSummary }) {
  const max = Math.max(1, ...website.daily14.map((d) => d.views));
  return (
    <div style={{ ...cardStyle, marginTop: 16 }}>
      <h3 style={{ marginTop: 0 }}>Website views · last 14 days</h3>
      <div style={{ overflowX: "auto" }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 6,
            minWidth: 560,
            height: 160,
            paddingTop: 8,
          }}
        >
          {website.daily14.map((d) => (
            <div
              key={d.dayKey}
              title={`${d.label}: ${d.views} page views, ${d.visits} visits`}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-end",
                height: "100%",
                gap: 6,
              }}
            >
              <div style={{ fontSize: 11, color: "#6f6a61" }}>
                {d.views > 0 ? d.views : ""}
              </div>
              <div
                style={{
                  width: "100%",
                  maxWidth: 36,
                  height: `${Math.max(d.views > 0 ? 4 : 1, (d.views / max) * 100)}px`,
                  background: d.views > 0 ? "#2e6f5e" : "#e7e0d3",
                  borderRadius: "4px 4px 0 0",
                }}
              />
              <div style={{ fontSize: 10, color: "#6f6a61", whiteSpace: "nowrap" }}>
                {d.label}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p style={{ color: "#6f6a61", fontSize: 12, marginBottom: 0 }}>
        Bars show anonymous website page views per day (Toronto time);
        counting since {website.since}.
      </p>
    </div>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    tab?: string;
    status?: string;
    q?: string;
    notice?: string;
  }>;
}) {
  const params = await searchParams;
  const store = await cookies();
  const role = await getSessionRoleAsync(store.get(ADMIN_COOKIE_NAME)?.value);

  if (!role) {
    const configured = anyPasswordConfigured();
    return (
      <div className="container">
        <section className="section" style={{ maxWidth: 480, margin: "0 auto" }}>
          <h2>Store manager</h2>
          <p className="sub">
            Owner and staff sign-in — enter your department password.
          </p>
          {!configured ? (
            <div className="note">
              <b>Not set up yet.</b> The owner password has not been
              configured for this site yet.
            </div>
          ) : (
            <form action={login} style={{ display: "grid", gap: 12 }}>
              {params.error === "wrong-password" ? (
                <div className="note">
                  <b>Wrong password.</b> Please try again.
                </div>
              ) : null}
              {params.error === "not-configured" ? (
                <div className="note">
                  <b>Admin is not set up yet.</b> The owner password has not
                  been configured for this site yet.
                </div>
              ) : null}
              <input
                type="password"
                name="password"
                placeholder="Department password"
                autoComplete="current-password"
                required
                style={inputStyle}
              />
              <button type="submit" className="btn btn-gold">
                Sign in
              </button>
            </form>
          )}
          <p style={{ marginTop: 16 }}>
            <a href="/">← Back to the store</a>
          </p>
        </section>
      </div>
    );
  }

  const allowedTabs = tabsForRole(role);
  const requestedTab = params.tab as AdminTab | undefined;
  const tab: AdminTab =
    requestedTab && canViewTab(role, requestedTab)
      ? requestedTab
      : allowedTabs[0];

  const now = Date.now();
  // HR sees no order data at all, so don't even load it from Stripe.
  const needsOrders = role !== "hr";
  const { orders, error } = needsOrders
    ? await getOrders()
    : { orders: [] as OrderRow[], error: null };
  const stats = computeStats(orders, now);
  // Department access status is only needed by owner/HR (Staff tab and
  // the assistant summary); other roles never trigger the lookup.
  const staffStatus =
    role === "owner" || role === "hr" ? await getStaffAccessStatus() : null;
  const configured: Record<AdminRole, boolean> = Object.fromEntries(
    ADMIN_ROLES.map((r) => [
      r,
      !!(staffStatus && (staffStatus.stored[r] || staffStatus.env[r])),
    ]),
  ) as Record<AdminRole, boolean>;
  const seeRevenue = canSeeRevenue(role);
  const seeShipTo = canSeeShipTo(role);
  const editShipping = canEditShipping(role);
  const seeCustomers =
    role === "owner" || role === "accounting" || role === "support";
  const seeReviews = canViewTab(role, "reviews");
  // Site product reviews (pending + approved). Only loaded for roles
  // that may see the Reviews tab; storage failure shows an honest note.
  let siteReviews: ProductReview[] = [];
  let siteReviewsError = false;
  if (seeReviews) {
    try {
      siteReviews = await readAllReviews();
    } catch {
      siteReviewsError = true;
    }
  }
  const pendingReviews = siteReviews.filter((r) => r.status === "pending");
  const approvedSiteReviews = siteReviews.filter(
    (r) => r.status === "approved",
  );
  // Aggregate cards combine order-metadata ratings (legacy) with real
  // approved site reviews. Pending reviews never count.
  const combinedReviewsTotal = stats.reviewsTotal + approvedSiteReviews.length;
  const combinedFiveStar =
    stats.fiveStarCount +
    approvedSiteReviews.filter((r) => r.stars === 5).length;
  const combinedAverage =
    combinedReviewsTotal > 0
      ? ((stats.averageRating ?? 0) * stats.reviewsTotal +
          approvedSiteReviews.reduce((sum, r) => sum + r.stars, 0)) /
        combinedReviewsTotal
      : null;
  const combinedByProductMap = new Map(
    stats.reviewsByProduct.map((r) => [r.product, { ...r }]),
  );
  for (const r of approvedSiteReviews) {
    const stat = combinedByProductMap.get(r.title) ?? {
      product: r.title,
      count: 0,
      fiveStar: 0,
      ratingSum: 0,
    };
    stat.count += 1;
    if (r.stars === 5) stat.fiveStar += 1;
    stat.ratingSum += r.stars;
    combinedByProductMap.set(r.title, stat);
  }
  const combinedByProduct = [...combinedByProductMap.values()].sort(
    (a, b) => b.count - a.count,
  );
  // Visits & Views are private: Owner + Accounting only.
  const seeViews = role === "owner" || role === "accounting";
  const socialMetrics = seeViews ? await readSocialMetrics() : null;
  const websiteViews = seeViews ? await readWebsiteViews() : null;
  const topProduct = stats.topProducts[0] ?? null;

  const staffAccessSummary =
    role === "owner" || role === "hr"
      ? `Department access: ${ADMIN_ROLES.map(
          (r) =>
            `${ROLE_LABELS[r]} ${configured[r] ? "configured" : "not set up yet"}`,
        ).join(", ")}.`
      : null;

  const assistantSummary: AssistantSummary = {
    roleLabel: ROLE_LABELS[role],
    totalOrders: role === "hr" || role === "graphics" ? null : stats.totalOrders,
    revenue: seeRevenue ? money(stats.revenueCents) : null,
    averageOrder: seeRevenue ? money(stats.averageOrderCents) : null,
    ordersLast30Days:
      role === "hr" || role === "graphics" ? null : stats.last30Orders,
    revenueLast30Days: seeRevenue ? money(stats.last30RevenueCents) : null,
    uniqueCustomers: seeCustomers ? stats.uniqueCustomers : null,
    repeatCustomers: seeCustomers ? stats.repeatCustomers : null,
    toShip: role === "hr" || role === "graphics" ? null : stats.pending,
    shipped: role === "hr" || role === "graphics" ? null : stats.shipped,
    delivered: role === "hr" || role === "graphics" ? null : stats.delivered,
    lateCount:
      role === "hr" || role === "graphics" ? null : stats.lateOrders.length,
    lateToShip: role === "hr" || role === "graphics" ? null : stats.lateToShip,
    lateDelivery:
      role === "hr" || role === "graphics" ? null : stats.lateDelivery,
    topProduct: role === "hr" ? null : (topProduct?.name ?? null),
    topProductUnits: role === "hr" ? null : (topProduct?.units ?? null),
    reviewsTotal: seeReviews ? combinedReviewsTotal : null,
    reviewsFiveStar: seeReviews ? combinedFiveStar : null,
    reviewsAverage:
      seeReviews && combinedAverage !== null
        ? `${combinedAverage.toFixed(1)} / 5`
        : null,
    staffAccess: staffAccessSummary,
    viewsSummary: seeViews
      ? [
          websiteViews
            ? `Website (anonymous numbers only, no personal data, counting since ${websiteViews.since}): ${fmtCount(websiteViews.viewsToday)} page views and ${fmtCount(websiteViews.visitsToday)} visits today, ${fmtCount(websiteViews.views30d)} page views and ${fmtCount(websiteViews.visits30d)} visits in the last 30 days, ${fmtCount(websiteViews.viewsTotal)} page views total. Visits are anonymous browser sessions — unique people cannot be known without tracking, so none is collected.`
            : "Website anonymous view counting is starting.",
          socialMetrics
            ? `Channels (private, updated ${socialMetrics.updatedAt}): Instagram ${socialMetrics.instagram.handle} ${fmtCount(socialMetrics.instagram.views)} views (${socialMetrics.instagram.periodLabel}), ${fmtCount(socialMetrics.instagram.profileVisits)} profile visits, ${fmtCount(socialMetrics.instagram.followers)} followers. Facebook Page ${fmtCount(socialMetrics.facebookPage.views)} views (${socialMetrics.facebookPage.periodLabel}), ${fmtCount(socialMetrics.facebookPage.profileVisits)} profile visits, ${fmtCount(socialMetrics.facebookPage.followers)} followers. Marketplace ${fmtCount(socialMetrics.marketplace.activeListings)} active listings (listing view counts are not returned by Facebook's tool). YouTube ${socialMetrics.youtube.handle} ${fmtCount(socialMetrics.youtube.views)} views (${socialMetrics.youtube.periodLabel}), ${fmtCount(socialMetrics.youtube.subscribers)} subscribers. Periods differ per channel, so there is no single added-up total.`
            : "Channel numbers are being updated.",
        ].join(" ")
      : null,
  };

  const statusFilter = STATUSES.some((s) => s.value === params.status)
    ? params.status
    : "";
  const query = (params.q ?? "").trim().toLowerCase();
  const visibleOrders = orders.filter((o) => {
    if (statusFilter && o.status !== statusFilter) return false;
    if (!query) return true;
    const haystack = [
      o.name,
      o.email,
      o.id,
      ...o.items.map((i) => i.desc),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });

  const maxDailyRevenue = Math.max(
    1,
    ...stats.daily14.map((d) => d.revenueCents),
  );

  return (
    <div className="container">
      <section className="section">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2 style={{ marginBottom: 4 }}>Store manager</h2>
            <p className="sub" style={{ margin: 0 }}>
              Signed in as <b>{ROLE_LABELS[role]}</b>
              {needsOrders
                ? ` · ${stats.totalOrders} paid order${stats.totalOrders === 1 ? "" : "s"} · ${stats.pending} to ship · ${stats.shipped} shipped · ${stats.delivered} delivered`
                : ""}
            </p>
          </div>
          <form action={logout}>
            <button type="submit" className="btn btn-outline">
              Sign out
            </button>
          </form>
        </div>

        <nav
          aria-label="Store manager sections"
          style={{
            display: "flex",
            gap: 8,
            marginTop: 18,
            overflowX: "auto",
            paddingBottom: 6,
            WebkitOverflowScrolling: "touch",
          }}
        >
          {allowedTabs.map((t) => (
            <a
              key={t}
              href={`/admin?tab=${t}`}
              className={`chip${t === tab ? " active" : ""}`}
              style={{ whiteSpace: "nowrap", textDecoration: "none" }}
            >
              {TAB_LABELS[t]}
            </a>
          ))}
        </nav>

        {error && tab !== "staff" ? <div className="note">{error}</div> : null}

        {tab === "dashboard" ? (
          <div>
            <div style={statGridStyle}>
              <StatCard label="Total orders" value={String(stats.totalOrders)} />
              {seeRevenue ? (
                <StatCard
                  label="Revenue (CAD)"
                  value={money(stats.revenueCents)}
                  hint={`Average order ${money(stats.averageOrderCents)}`}
                />
              ) : null}
              {seeCustomers ? (
                <StatCard
                  label="Unique customers"
                  value={String(stats.uniqueCustomers)}
                  hint={`${stats.repeatCustomers} repeat`}
                />
              ) : null}
              <StatCard label="To ship" value={String(stats.pending)} />
              <StatCard label="Shipped" value={String(stats.shipped)} />
              <StatCard label="Delivered" value={String(stats.delivered)} />
              <StatCard
                label="Late orders"
                value={String(stats.lateOrders.length)}
                hint={`${stats.lateToShip} late to ship · ${stats.lateDelivery} late delivery`}
                highlight={stats.lateOrders.length > 0}
              />
              {seeReviews ? (
                <StatCard
                  label="5-star reviews"
                  value={String(combinedFiveStar)}
                  hint={
                    combinedReviewsTotal
                      ? `of ${combinedReviewsTotal} reviews`
                      : pendingReviews.length
                        ? `${pendingReviews.length} waiting for approval`
                        : "No reviews yet"
                  }
                />
              ) : null}
              {seeViews ? (
                <StatCard
                  label="Channel views (private)"
                  value={
                    socialMetrics
                      ? fmtCount(
                          socialMetrics.instagram.views +
                            socialMetrics.facebookPage.views,
                        )
                      : "—"
                  }
                  hint="Instagram 30d + Facebook 28d views · details below"
                />
              ) : null}
            </div>

            <div style={{ ...cardStyle, marginTop: 16 }}>
              <h3 style={{ marginTop: 0 }}>Late orders</h3>
              <p style={{ color: "#6f6a61", fontSize: 13, marginTop: 0 }}>
                Late = still to ship after {LATE_TO_SHIP_DAYS} days, or
                shipped more than {LATE_DELIVERY_DAYS} days ago and not
                delivered yet.
              </p>
              {stats.lateOrders.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14 }}>
                  No late orders. Everything is on time. 🎉
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                    <thead>
                      <tr style={{ textAlign: "left", color: "#6f6a61" }}>
                        <th style={{ padding: "6px 8px" }}>Customer</th>
                        <th style={{ padding: "6px 8px" }}>Age</th>
                        <th style={{ padding: "6px 8px" }}>Status</th>
                        <th style={{ padding: "6px 8px" }}>Problem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.lateOrders.map((o) => (
                        <tr key={o.id} style={{ borderTop: "1px solid #e7e0d3" }}>
                          <td style={{ padding: "8px" }}>
                            {o.name || o.email || "Customer"}
                          </td>
                          <td style={{ padding: "8px" }}>
                            {ageDays(o, now)} days
                          </td>
                          <td style={{ padding: "8px" }}>{statusLabel(o.status)}</td>
                          <td style={{ padding: "8px", color: "#c0392b", fontWeight: 600 }}>
                            {lateReason(o, now)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {seeViews ? <VisitsPanel metrics={socialMetrics} website={websiteViews} /> : null}
          </div>
        ) : null}

        {tab === "orders" ? (
          <div>
            <form
              method="get"
              action="/admin"
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                marginTop: 16,
                alignItems: "end",
              }}
            >
              <input type="hidden" name="tab" value="orders" />
              <label style={{ fontSize: 13, color: "#6f6a61", flex: "1 1 200px" }}>
                Search name, email or product
                <input
                  name="q"
                  defaultValue={params.q ?? ""}
                  placeholder="Search orders"
                  style={{ ...inputStyle, marginTop: 4 }}
                />
              </label>
              <label style={{ fontSize: 13, color: "#6f6a61", flex: "1 1 160px" }}>
                Status
                <select
                  name="status"
                  defaultValue={statusFilter}
                  style={{ ...inputStyle, marginTop: 4 }}
                >
                  <option value="">All statuses</option>
                  {STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn btn-gold">
                Filter
              </button>
            </form>

            {orders.length === 0 && !error ? (
              <div className="note">
                No paid orders yet. New orders from the store will appear here
                automatically.
              </div>
            ) : null}
            {orders.length > 0 && visibleOrders.length === 0 ? (
              <div className="note">No orders match that filter.</div>
            ) : null}

            <div style={{ marginTop: 20 }}>
              {visibleOrders.map((o) => {
                const late = lateReason(o, now);
                return (
                  <div
                    key={o.id}
                    style={{
                      ...cardStyle,
                      ...(late ? { borderColor: "#c0392b" } : {}),
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <b style={{ fontSize: 16 }}>{o.name || "Customer"}</b>
                        <div style={{ color: "#6f6a61", fontSize: 13 }}>
                          {new Date(o.created).toLocaleString("en-CA", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}{" "}
                          · {ageDays(o, now)} days ago
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        {seeRevenue ? (
                          <div style={{ fontWeight: 700, fontSize: 16 }}>
                            {money(o.totalCents, o.currency)}
                          </div>
                        ) : null}
                        <span
                          className="chip"
                          style={{ marginTop: 4, display: "inline-block" }}
                        >
                          {statusLabel(o.status)}
                        </span>
                        {late ? (
                          <span
                            className="chip"
                            style={{
                              marginTop: 4,
                              marginLeft: 6,
                              display: "inline-block",
                              background: "#c0392b",
                              color: "#fff",
                            }}
                          >
                            {late}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div style={{ marginTop: 12, fontSize: 14 }}>
                      {o.items.map((it, i) => (
                        <div
                          key={i}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 12,
                          }}
                        >
                          <span>
                            {it.qty} × {it.desc}
                          </span>
                          {seeRevenue ? (
                            <span>{money(it.amountCents, o.currency)}</span>
                          ) : null}
                        </div>
                      ))}
                    </div>

                    <div style={{ marginTop: 12, fontSize: 14, color: "#6f6a61" }}>
                      {o.email ? <div>{o.email}</div> : null}
                      {seeShipTo && o.address ? (
                        <div>Ship to: {o.address}</div>
                      ) : null}
                      {!editShipping && (o.carrier || o.tracking) ? (
                        <div>
                          {o.carrier ? `${o.carrier} · ` : ""}
                          {o.tracking ? `Tracking: ${o.tracking}` : ""}
                        </div>
                      ) : null}
                      <div style={{ fontSize: 12 }}>Order: {o.id}</div>
                    </div>

                    {editShipping ? (
                      <form
                        action={updateOrder}
                        style={{ marginTop: 14, display: "grid", gap: 10 }}
                      >
                        <input type="hidden" name="sessionId" value={o.id} />
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: 10,
                          }}
                        >
                          <label style={{ fontSize: 13, color: "#6f6a61" }}>
                            Status
                            <select
                              name="status"
                              defaultValue={o.status}
                              style={{ ...inputStyle, marginTop: 4 }}
                            >
                              {STATUSES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label style={{ fontSize: 13, color: "#6f6a61" }}>
                            Carrier
                            <input
                              name="carrier"
                              defaultValue={o.carrier}
                              placeholder="e.g. Canada Post"
                              style={{ ...inputStyle, marginTop: 4 }}
                            />
                          </label>
                        </div>
                        <label style={{ fontSize: 13, color: "#6f6a61" }}>
                          Tracking number
                          <input
                            name="tracking"
                            defaultValue={o.tracking}
                            placeholder="Tracking number"
                            style={{ ...inputStyle, marginTop: 4 }}
                          />
                        </label>
                        <div>
                          <button type="submit" className="btn btn-gold">
                            Save shipping
                          </button>
                        </div>
                      </form>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {tab === "analytics" ? (
          <div>
            <div style={statGridStyle}>
              <StatCard
                label="Orders · last 30 days"
                value={String(stats.last30Orders)}
              />
              <StatCard
                label="Revenue · last 30 days"
                value={money(stats.last30RevenueCents)}
              />
              <StatCard
                label="Revenue · all time"
                value={money(stats.revenueCents)}
                hint={`Average order ${money(stats.averageOrderCents)}`}
              />
              <StatCard
                label="Repeat customers"
                value={String(stats.repeatCustomers)}
                hint={`of ${stats.uniqueCustomers} unique customers`}
              />
              <StatCard
                label="Conversion rate · 30 days"
                value={
                  websiteViews && websiteViews.visits30d > 0
                    ? `${((stats.last30Orders / websiteViews.visits30d) * 100).toFixed(1)}%`
                    : "—"
                }
                hint={
                  websiteViews && websiteViews.visits30d > 0
                    ? `${stats.last30Orders} orders ÷ ${fmtCount(websiteViews.visits30d)} anonymous website visits (last 30 days)`
                    : "Needs anonymous website visits first (counting since Dec 20, 2026)"
                }
              />
            </div>

            <div style={{ ...cardStyle, marginTop: 16 }}>
              <h3 style={{ marginTop: 0 }}>Daily revenue · last 14 days</h3>
              <div style={{ overflowX: "auto" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-end",
                    gap: 6,
                    minWidth: 560,
                    height: 180,
                    paddingTop: 8,
                  }}
                >
                  {stats.daily14.map((d, i) => (
                    <div
                      key={i}
                      title={`${d.label}: ${d.orders} orders, ${money(d.revenueCents)}`}
                      style={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "flex-end",
                        height: "100%",
                        gap: 6,
                      }}
                    >
                      <div style={{ fontSize: 11, color: "#6f6a61" }}>
                        {d.orders > 0 ? d.orders : ""}
                      </div>
                      <div
                        style={{
                          width: "100%",
                          maxWidth: 36,
                          height: `${Math.max(
                            d.revenueCents > 0 ? 4 : 1,
                            (d.revenueCents / maxDailyRevenue) * 120,
                          )}px`,
                          background: d.revenueCents > 0 ? "#b8860b" : "#e7e0d3",
                          borderRadius: "4px 4px 0 0",
                        }}
                      />
                      <div
                        style={{
                          fontSize: 10,
                          color: "#6f6a61",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {d.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <p style={{ color: "#6f6a61", fontSize: 12, marginBottom: 0 }}>
                Bars show daily revenue; the number above a bar is that
                day&apos;s order count.
              </p>
            </div>

            <div style={cardStyle}>
              <h3 style={{ marginTop: 0 }}>Top products</h3>
              {stats.topProducts.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14 }}>
                  No sales yet — top products will appear here after the first
                  paid orders.
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                    <thead>
                      <tr style={{ textAlign: "left", color: "#6f6a61" }}>
                        <th style={{ padding: "6px 8px" }}>Product</th>
                        <th style={{ padding: "6px 8px" }}>Units sold</th>
                        <th style={{ padding: "6px 8px" }}>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.topProducts.slice(0, 8).map((p) => (
                        <tr key={p.name} style={{ borderTop: "1px solid #e7e0d3" }}>
                          <td style={{ padding: "8px" }}>{p.name}</td>
                          <td style={{ padding: "8px" }}>{p.units}</td>
                          <td style={{ padding: "8px" }}>{money(p.revenueCents)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 16,
              }}
            >
              <div style={cardStyle}>
                <h3 style={{ marginTop: 0 }}>Orders by status</h3>
                <p style={{ fontSize: 14, lineHeight: 1.7, margin: 0 }}>
                  To ship: <b>{stats.pending}</b>
                  <br />
                  Shipped: <b>{stats.shipped}</b>
                  <br />
                  Delivered: <b>{stats.delivered}</b>
                  <br />
                  Late: <b>{stats.lateOrders.length}</b>
                </p>
              </div>
              <div style={cardStyle}>
                <h3 style={{ marginTop: 0 }}>Orders by ship-to country</h3>
                {stats.ordersByCountry.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 14 }}>No orders yet.</p>
                ) : (
                  <p style={{ fontSize: 14, lineHeight: 1.7, margin: 0 }}>
                    {stats.ordersByCountry.map((c) => (
                      <span key={c.country}>
                        {c.country}: <b>{c.count}</b>
                        <br />
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </div>

            <VisitsPanel metrics={socialMetrics} website={websiteViews} />
            {websiteViews ? <WebsiteDailyChart website={websiteViews} /> : null}
          </div>
        ) : null}

        {tab === "design" ? (
          <div>
            <div style={statGridStyle}>
              <StatCard
                label="Designs sold"
                value={String(stats.distinctDesignsSold)}
              />
              <StatCard label="Total units sold" value={String(stats.totalUnits)} />
              <StatCard
                label="Top design"
                value={topProduct ? `${topProduct.units} units` : "—"}
                hint={topProduct?.name ?? "No sales yet"}
              />
            </div>
            <div style={{ ...cardStyle, marginTop: 16 }}>
              <h3 style={{ marginTop: 0 }}>Top-selling designs by units</h3>
              {stats.topProducts.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14 }}>
                  No sales yet — when paid orders come in, the designs
                  customers actually buy will rank here, so Graphics can see
                  what to make more of.
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                    <thead>
                      <tr style={{ textAlign: "left", color: "#6f6a61" }}>
                        <th style={{ padding: "6px 8px" }}>Design</th>
                        <th style={{ padding: "6px 8px" }}>Units sold</th>
                        {seeRevenue ? (
                          <th style={{ padding: "6px 8px" }}>Revenue</th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody>
                      {stats.topProducts.slice(0, 15).map((p) => (
                        <tr key={p.name} style={{ borderTop: "1px solid #e7e0d3" }}>
                          <td style={{ padding: "8px" }}>{p.name}</td>
                          <td style={{ padding: "8px" }}>{p.units}</td>
                          {seeRevenue ? (
                            <td style={{ padding: "8px" }}>
                              {money(p.revenueCents)}
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {tab === "staff" ? (
          <div>
            <div style={{ ...cardStyle, marginTop: 16 }}>
              <h3 style={{ marginTop: 0 }}>Staff &amp; Departments</h3>
              {(() => {
                const notice = staffNotice(params.notice);
                return notice ? (
                  <div
                    className="note"
                    style={{
                      marginTop: 0,
                      marginBottom: 16,
                      ...(notice.ok
                        ? { borderColor: "#1e7d32", background: "#eef7ee" }
                        : { borderColor: "#c0392b", background: "#fdf0ee" }),
                    }}
                  >
                    {notice.text}
                  </div>
                ) : null;
              })()}
              <p style={{ fontSize: 14, lineHeight: 1.55 }}>
                Each department signs in at <b>/admin</b> with its own
                password and only sees its own part of the store.
                {role === "owner"
                  ? " To give a department access, type a password for them below and tap Save — they can sign in right away. Share each password only with that department. To change a password, type a new one and Save. To remove access, tap Remove access. Changing or removing a password signs that department out everywhere."
                  : " This page is read-only for HR. The owner sets or changes department passwords here."}
              </p>
              {role === "owner" ? (
                <p style={{ fontSize: 14, lineHeight: 1.55 }}>
                  <b>Use a different password for every department</b> — and
                  different from your owner password. At least 8 characters;
                  a mix of letters and numbers is stronger. Passwords are
                  never shown back here.
                </p>
              ) : null}
              {role === "owner" && staffStatus && !staffStatus.storageAvailable ? (
                <div
                  className="note"
                  style={{ borderColor: "#c0392b", background: "#fdf0ee" }}
                >
                  <b>Saving is unavailable right now.</b> Department
                  passwords cannot be saved or changed at the moment — please
                  try again in a few minutes. Your owner sign-in is not
                  affected.
                </div>
              ) : null}
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 520 }}>
                  <thead>
                    <tr style={{ textAlign: "left", color: "#6f6a61" }}>
                      <th style={{ padding: "6px 8px" }}>Department</th>
                      <th style={{ padding: "6px 8px" }}>Access</th>
                      <th style={{ padding: "6px 8px" }}>Can see / do</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ADMIN_ROLES.map((r) => (
                      <tr key={r} style={{ borderTop: "1px solid #e7e0d3" }}>
                        <td style={{ padding: "8px", fontWeight: 600 }}>
                          {ROLE_LABELS[r]}
                        </td>
                        <td style={{ padding: "8px", whiteSpace: "nowrap" }}>
                          {configured[r] ? (
                            <span style={{ color: "#1e7d32", fontWeight: 600 }}>
                              Configured
                            </span>
                          ) : (
                            <span style={{ color: "#6f6a61" }}>
                              Not set up yet
                            </span>
                          )}
                        </td>
                        <td style={{ padding: "8px" }}>
                          {ROLE_ACCESS_SUMMARY[r]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {role === "owner" ? (
                <div style={{ marginTop: 20, display: "grid", gap: 16 }}>
                  {DEPARTMENT_ROLES.map((r) => {
                    const hasStored = !!staffStatus?.stored[r];
                    const hasEnv = !!staffStatus?.env[r];
                    return (
                      <div
                        key={r}
                        style={{
                          border: "1px solid #e7e0d3",
                          borderRadius: 8,
                          padding: 14,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 12,
                            flexWrap: "wrap",
                            alignItems: "center",
                          }}
                        >
                          <b>{ROLE_LABELS[r]}</b>
                          <span style={{ fontSize: 13 }}>
                            {configured[r] ? (
                              <span style={{ color: "#1e7d32", fontWeight: 600 }}>
                                Configured
                              </span>
                            ) : (
                              <span style={{ color: "#6f6a61" }}>
                                Not set up yet
                              </span>
                            )}
                          </span>
                        </div>
                        <form
                          action={setStaffPassword}
                          style={{
                            display: "grid",
                            gap: 10,
                            marginTop: 10,
                          }}
                        >
                          <input type="hidden" name="role" value={r} />
                          <label style={{ fontSize: 13, color: "#6f6a61" }}>
                            {hasStored
                              ? `New password for ${ROLE_LABELS[r]}`
                              : `Password for ${ROLE_LABELS[r]}`}
                            <input
                              type="password"
                              name="password"
                              required
                              minLength={8}
                              autoComplete="new-password"
                              placeholder="At least 8 characters — letters + numbers is stronger"
                              style={{ ...inputStyle, marginTop: 4 }}
                            />
                          </label>
                          <div
                            style={{
                              display: "flex",
                              gap: 10,
                              flexWrap: "wrap",
                            }}
                          >
                            <button type="submit" className="btn btn-gold">
                              {hasStored ? "Change password" : "Save password"}
                            </button>
                          </div>
                        </form>
                        {hasStored ? (
                          <form action={removeStaffPassword} style={{ marginTop: 10 }}>
                            <input type="hidden" name="role" value={r} />
                            <button type="submit" className="btn btn-outline">
                              Remove access
                            </button>
                          </form>
                        ) : null}
                        {hasEnv ? (
                          <p
                            style={{
                              color: "#6f6a61",
                              fontSize: 13,
                              lineHeight: 1.55,
                              marginBottom: 0,
                            }}
                          >
                            Note: a password for {ROLE_LABELS[r]} was also set
                            outside this page and will still work. Saving a
                            password here adds the one you choose above.
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}
              {role === "owner" ? (
                <p style={{ color: "#6f6a61", fontSize: 13, lineHeight: 1.55 }}>
                  One shared password per department. Individual named staff
                  accounts (each person with their own login) need a
                  database — that is a Phase 2 upgrade.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {tab === "reviews" ? (
          <div>
            <div style={statGridStyle}>
              <StatCard label="Total reviews" value={String(combinedReviewsTotal)} />
              <StatCard label="5-star reviews" value={String(combinedFiveStar)} />
              <StatCard
                label="Average rating"
                value={
                  combinedAverage !== null
                    ? `${combinedAverage.toFixed(1)} / 5`
                    : "—"
                }
              />
              <StatCard
                label="Waiting for approval"
                value={String(pendingReviews.length)}
                highlight={pendingReviews.length > 0}
              />
            </div>
            {siteReviewsError ? (
              <div style={{ ...cardStyle, marginTop: 16 }}>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>
                  Site reviews could not be loaded right now — please refresh
                  in a few minutes. Nothing was changed.
                </p>
              </div>
            ) : null}
            <div style={{ ...cardStyle, marginTop: 16 }}>
              <h3 style={{ marginTop: 0 }}>
                Waiting for approval ({pendingReviews.length})
              </h3>
              <p style={{ fontSize: 13, color: "#6f6a61", lineHeight: 1.55 }}>
                New reviews from product pages appear here first. Nothing is
                published until you approve it. Rejecting deletes the review.
              </p>
              {pendingReviews.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14 }}>No reviews waiting.</p>
              ) : (
                <div style={{ display: "grid", gap: 12 }}>
                  {pendingReviews.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        border: "1px solid #e7e0d3",
                        borderRadius: 10,
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ color: "#c9a86a", letterSpacing: 2 }}>
                        {"★".repeat(r.stars)}
                        <span style={{ color: "#ddd5c4" }}>
                          {"★".repeat(5 - r.stars)}
                        </span>
                      </div>
                      <p style={{ margin: "6px 0", fontSize: 14, lineHeight: 1.55 }}>
                        {r.comment}
                      </p>
                      <p style={{ margin: "0 0 10px", fontSize: 13, color: "#6f6a61" }}>
                        {r.name} · {r.title} ·{" "}
                        {new Date(r.ts).toLocaleDateString("en-CA")}
                      </p>
                      {role === "owner" ? (
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                          <form action={moderateReviewAction}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="action" value="approve" />
                            <button
                              type="submit"
                              style={{
                                padding: "10px 18px",
                                borderRadius: 10,
                                border: "none",
                                background: "#2e7d32",
                                color: "#fff",
                                fontWeight: 700,
                                cursor: "pointer",
                                minHeight: 44,
                              }}
                            >
                              Approve ✓
                            </button>
                          </form>
                          <form action={moderateReviewAction}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="action" value="reject" />
                            <button
                              type="submit"
                              style={{
                                padding: "10px 18px",
                                borderRadius: 10,
                                border: "1px solid #c9b8a3",
                                background: "#fff",
                                color: "#a33",
                                fontWeight: 700,
                                cursor: "pointer",
                                minHeight: 44,
                              }}
                            >
                              Reject
                            </button>
                          </form>
                        </div>
                      ) : (
                        <p style={{ margin: 0, fontSize: 13, color: "#6f6a61" }}>
                          Only the owner can approve or reject reviews.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ ...cardStyle, marginTop: 16 }}>
              <h3 style={{ marginTop: 0 }}>
                Published on site ({approvedSiteReviews.length})
              </h3>
              {approvedSiteReviews.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>
                  No published reviews yet. Customers can leave a review
                  under every canvas product — approved reviews show here and
                  under the product. We never show fake reviews.
                </p>
              ) : (
                <div style={{ display: "grid", gap: 12 }}>
                  {approvedSiteReviews.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        border: "1px solid #e7e0d3",
                        borderRadius: 10,
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ color: "#c9a86a", letterSpacing: 2 }}>
                        {"★".repeat(r.stars)}
                        <span style={{ color: "#ddd5c4" }}>
                          {"★".repeat(5 - r.stars)}
                        </span>
                      </div>
                      <p style={{ margin: "6px 0", fontSize: 14, lineHeight: 1.55 }}>
                        {r.comment}
                      </p>
                      <p style={{ margin: "0 0 10px", fontSize: 13, color: "#6f6a61" }}>
                        {r.name} · {r.title} ·{" "}
                        {new Date(r.ts).toLocaleDateString("en-CA")}
                      </p>
                      {role === "owner" ? (
                        <form action={moderateReviewAction}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="action" value="delete" />
                          <button
                            type="submit"
                            style={{
                              padding: "10px 18px",
                              borderRadius: 10,
                              border: "1px solid #c9b8a3",
                              background: "#fff",
                              color: "#a33",
                              fontWeight: 700,
                              cursor: "pointer",
                              minHeight: 44,
                            }}
                          >
                            Delete
                          </button>
                        </form>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ ...cardStyle, marginTop: 16 }}>
              <h3 style={{ marginTop: 0 }}>Reviews per product</h3>
              {combinedByProduct.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>
                  No reviews collected yet — reviews will appear here per
                  product once customers leave them and you approve them. We
                  never show fake reviews.
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                    <thead>
                      <tr style={{ textAlign: "left", color: "#6f6a61" }}>
                        <th style={{ padding: "6px 8px" }}>Product</th>
                        <th style={{ padding: "6px 8px" }}>Reviews</th>
                        <th style={{ padding: "6px 8px" }}>5-star</th>
                        <th style={{ padding: "6px 8px" }}>Average</th>
                      </tr>
                    </thead>
                    <tbody>
                      {combinedByProduct.map((r) => (
                        <tr key={r.product} style={{ borderTop: "1px solid #e7e0d3" }}>
                          <td style={{ padding: "8px" }}>{r.product}</td>
                          <td style={{ padding: "8px" }}>{r.count}</td>
                          <td style={{ padding: "8px" }}>{r.fiveStar}</td>
                          <td style={{ padding: "8px" }}>
                            {(r.ratingSum / r.count).toFixed(1)} / 5
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {tab === "assistant" ? (
          <div style={{ marginTop: 16 }}>
            <AdminAssistant summary={assistantSummary} />
          </div>
        ) : null}
      </section>
    </div>
  );
}
