import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Stripe from "stripe";
import {
  ADMIN_COOKIE_NAME,
  adminPasswordConfigured,
  checkAdminPassword,
  makeSessionValue,
  verifySessionValue,
} from "@/lib/adminAuth";

export const metadata = {
  title: "Store manager — Orders | iNewton",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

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
};

const STATUSES = [
  { value: "pending", label: "To ship" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
] as const;

function statusLabel(status: string): string {
  return STATUSES.find((s) => s.value === status)?.label ?? "To ship";
}

function money(cents: number, currency: string): string {
  return `$${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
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
      .map((s) => ({
        id: s.id,
        created: s.created * 1000,
        email: s.customer_details?.email ?? s.customer_email ?? "",
        name: s.collected_information?.shipping_details?.name ?? s.customer_details?.name ?? "",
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
      }));
    return { orders, error: null };
  } catch (err) {
    console.error("Admin orders load failed:", err);
    return { orders: [], error: "Could not load orders from Stripe. Please try again." };
  }
}

async function login(formData: FormData) {
  "use server";
  const password = String(formData.get("password") ?? "");
  if (!adminPasswordConfigured()) {
    redirect("/admin?error=not-configured");
  }
  if (!checkAdminPassword(password)) {
    redirect("/admin?error=wrong-password");
  }
  const { value, maxAge } = makeSessionValue();
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge,
  });
  redirect("/admin");
}

async function logout() {
  "use server";
  const store = await cookies();
  store.delete(ADMIN_COOKIE_NAME);
  redirect("/admin");
}

async function updateOrder(formData: FormData) {
  "use server";
  const store = await cookies();
  if (!verifySessionValue(store.get(ADMIN_COOKIE_NAME)?.value)) {
    redirect("/admin");
  }
  const secret = process.env.STRIPE_SECRET_KEY;
  const sessionId = String(formData.get("sessionId") ?? "");
  const status = String(formData.get("status") ?? "pending");
  const tracking = String(formData.get("tracking") ?? "").trim();
  const carrier = String(formData.get("carrier") ?? "").trim();
  if (!secret || !sessionId) {
    redirect("/admin");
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
}

const cardStyle: React.CSSProperties = {
  background: "#fff",
  border: "1px solid #e7e0d3",
  borderRadius: 8,
  padding: 16,
  marginBottom: 16,
};

const inputStyle: React.CSSProperties = {
  padding: "10px 12px",
  border: "1px solid #e7e0d3",
  borderRadius: 8,
  background: "#fff",
  fontSize: 14,
  width: "100%",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const store = await cookies();
  const authed = verifySessionValue(store.get(ADMIN_COOKIE_NAME)?.value);

  if (!authed) {
    const configured = adminPasswordConfigured();
    return (
      <div className="container">
        <section className="section" style={{ maxWidth: 480, margin: "0 auto" }}>
          <h2>Store manager</h2>
          <p className="sub">Sign in to manage orders and shipping.</p>
          {!configured ? (
            <div className="note">
              <b>Not set up yet.</b> Add an <b>ADMIN_PASSWORD</b> variable in Vercel
              (project Settings → Environment Variables, Production) with a password
              only you know, then redeploy. After that, sign in here with it.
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
                  <b>Admin password is not set yet.</b> Add ADMIN_PASSWORD in Vercel first.
                </div>
              ) : null}
              <input
                type="password"
                name="password"
                placeholder="Admin password"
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

  const { orders, error } = await getOrders();
  const pending = orders.filter((o) => o.status === "pending").length;
  const shipped = orders.filter((o) => o.status === "shipped").length;
  const delivered = orders.filter((o) => o.status === "delivered").length;

  return (
    <div className="container">
      <section className="section">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ marginBottom: 4 }}>Orders</h2>
            <p className="sub" style={{ margin: 0 }}>
              {orders.length} paid order{orders.length === 1 ? "" : "s"} · {pending} to
              ship · {shipped} shipped · {delivered} delivered
            </p>
          </div>
          <form action={logout}>
            <button type="submit" className="btn btn-outline">
              Sign out
            </button>
          </form>
        </div>

        {error ? <div className="note">{error}</div> : null}
        {orders.length === 0 && !error ? (
          <div className="note">
            No paid orders yet. New orders from the store will appear here automatically.
          </div>
        ) : null}

        <div style={{ marginTop: 24 }}>
          {orders.map((o) => (
            <div key={o.id} style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <b style={{ fontSize: 16 }}>{o.name || "Customer"}</b>
                  <div style={{ color: "#6f6a61", fontSize: 13 }}>
                    {new Date(o.created).toLocaleString("en-CA", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{money(o.totalCents, o.currency)}</div>
                  <span className="chip" style={{ marginTop: 4, display: "inline-block" }}>
                    {statusLabel(o.status)}
                  </span>
                </div>
              </div>

              <div style={{ marginTop: 12, fontSize: 14 }}>
                {o.items.map((it, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <span>
                      {it.qty} × {it.desc}
                    </span>
                    <span>{money(it.amountCents, o.currency)}</span>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 12, fontSize: 14, color: "#6f6a61" }}>
                {o.email ? <div>{o.email}</div> : null}
                {o.address ? <div>Ship to: {o.address}</div> : null}
                <div style={{ fontSize: 12 }}>Order: {o.id}</div>
              </div>

              <form action={updateOrder} style={{ marginTop: 14, display: "grid", gap: 10 }}>
                <input type="hidden" name="sessionId" value={o.id} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <label style={{ fontSize: 13, color: "#6f6a61" }}>
                    Status
                    <select name="status" defaultValue={o.status} style={{ ...inputStyle, marginTop: 4 }}>
                      {STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label style={{ fontSize: 13, color: "#6f6a61" }}>
                    Carrier
                    <input name="carrier" defaultValue={o.carrier} placeholder="e.g. Canada Post" style={{ ...inputStyle, marginTop: 4 }} />
                  </label>
                </div>
                <label style={{ fontSize: 13, color: "#6f6a61" }}>
                  Tracking number
                  <input name="tracking" defaultValue={o.tracking} placeholder="Tracking number" style={{ ...inputStyle, marginTop: 4 }} />
                </label>
                <div>
                  <button type="submit" className="btn btn-gold">
                    Save shipping
                  </button>
                </div>
              </form>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
