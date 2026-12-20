import { createHmac, timingSafeEqual } from "crypto";

// Department sign-in for /admin (Phase 1, 2026-12-20).
//
// There is no database: each department has ONE shared password, stored in
// its own Vercel env var (Production) and never in the repo. The login form
// has a single password field; the role is auto-detected from which env var
// the password matches. Owner is checked first, so if two passwords are
// accidentally set to the same value, that password signs in as owner —
// the Staff page warns the owner to use a different password per department.
//
// The session cookie carries role + expiry, HMAC-signed with that role's
// current password, so changing (or deleting) a department password in
// Vercel and redeploying immediately invalidates that department's existing
// sessions. Old-format cookies (expiry.signature, signed with
// ADMIN_PASSWORD) are still accepted as owner, so the owner's existing
// sign-in keeps working.

export const ADMIN_COOKIE_NAME = "inewton_admin";
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

export type AdminRole =
  | "owner"
  | "accounting"
  | "hr"
  | "graphics"
  | "shipping"
  | "support";

export type AdminTab =
  | "dashboard"
  | "orders"
  | "analytics"
  | "design"
  | "staff"
  | "reviews"
  | "assistant";

export const ADMIN_ROLES: AdminRole[] = [
  "owner",
  "accounting",
  "hr",
  "graphics",
  "shipping",
  "support",
];

export const ROLE_LABELS: Record<AdminRole, string> = {
  owner: "Owner",
  accounting: "Accounting",
  hr: "HR",
  graphics: "Graphics Design",
  shipping: "Shipping",
  support: "Customer Support",
};

// Env var that holds each role's password. Names only — values are never
// exposed to the client.
export const ROLE_ENV_VARS: Record<AdminRole, string> = {
  owner: "ADMIN_PASSWORD",
  accounting: "ACCOUNTING_PASSWORD",
  hr: "HR_PASSWORD",
  graphics: "GRAPHICS_PASSWORD",
  shipping: "SHIPPING_PASSWORD",
  support: "SUPPORT_PASSWORD",
};

// What each department can see and do. Enforced on the server in
// src/app/admin/page.tsx — this text is only the human-readable summary
// shown on the Staff page.
export const ROLE_ACCESS_SUMMARY: Record<AdminRole, string> = {
  owner:
    "Everything: dashboard, orders, shipping edits, analytics, design, staff access, reviews and the assistant.",
  accounting:
    "Dashboard, analytics and orders (read-only: totals, items, customer email). No ship-to addresses, no shipping edits, no staff page.",
  hr: "Staff & Departments page (read-only) and the assistant. No orders, no revenue, no customer data.",
  graphics:
    "Design overview (top-selling designs by units) and the assistant. No customer data, no revenue totals, no edits.",
  shipping:
    "Dashboard (order counts and late orders, no revenue) and orders with shipping edits (status, tracking, carrier). No staff page.",
  support:
    "Dashboard (order counts and late orders, no revenue), orders read-only (customer, status, tracking), reviews and the assistant. No edits, no staff page.",
};

const ROLE_TABS: Record<AdminRole, AdminTab[]> = {
  owner: ["dashboard", "orders", "analytics", "design", "staff", "reviews", "assistant"],
  accounting: ["dashboard", "orders", "analytics"],
  hr: ["staff", "assistant"],
  graphics: ["design", "assistant"],
  shipping: ["dashboard", "orders"],
  support: ["dashboard", "orders", "reviews", "assistant"],
};

export function tabsForRole(role: AdminRole): AdminTab[] {
  return ROLE_TABS[role];
}

export function canViewTab(role: AdminRole, tab: AdminTab): boolean {
  return ROLE_TABS[role].includes(tab);
}

/** Only owner and shipping may save status / tracking / carrier. */
export function canEditShipping(role: AdminRole): boolean {
  return role === "owner" || role === "shipping";
}

/** Revenue figures are owner + accounting only. */
export function canSeeRevenue(role: AdminRole): boolean {
  return role === "owner" || role === "accounting";
}

/** Ship-to addresses: owner, shipping and support. Never accounting/hr/graphics. */
export function canSeeShipTo(role: AdminRole): boolean {
  return role === "owner" || role === "shipping" || role === "support";
}

function passwordForRole(role: AdminRole): string | undefined {
  const value = process.env[ROLE_ENV_VARS[role]];
  return value && value.length > 0 ? value : undefined;
}

/** Which roles have a password set (env var present). Booleans only. */
export function roleConfigured(): Record<AdminRole, boolean> {
  return {
    owner: !!passwordForRole("owner"),
    accounting: !!passwordForRole("accounting"),
    hr: !!passwordForRole("hr"),
    graphics: !!passwordForRole("graphics"),
    shipping: !!passwordForRole("shipping"),
    support: !!passwordForRole("support"),
  };
}

export function adminPasswordConfigured(): boolean {
  return !!passwordForRole("owner");
}

/** True when at least one role (owner or any department) can sign in. */
export function anyPasswordConfigured(): boolean {
  return ADMIN_ROLES.some((role) => !!passwordForRole(role));
}

function hash(s: string): Buffer {
  return createHmac("sha256", "inewton-admin").update(s).digest();
}

function constantTimeEquals(a: string, b: string): boolean {
  const ha = hash(a);
  const hb = hash(b);
  return ha.length === hb.length && timingSafeEqual(ha, hb);
}

export function checkAdminPassword(input: string): boolean {
  const expected = passwordForRole("owner");
  if (!expected || !input) return false;
  return constantTimeEquals(input, expected);
}

/**
 * Work out which department a password belongs to. Every configured role is
 * checked (constant-time each) and the first match in ADMIN_ROLES order
 * wins, so owner has priority if passwords collide.
 */
export function detectRoleForPassword(input: string): AdminRole | null {
  if (!input) return null;
  let matched: AdminRole | null = null;
  for (const role of ADMIN_ROLES) {
    const expected = passwordForRole(role);
    if (!expected) continue;
    if (constantTimeEquals(input, expected) && matched === null) {
      matched = role;
    }
  }
  return matched;
}

function sign(role: AdminRole, expiry: number): string {
  const password = passwordForRole(role) as string;
  return createHmac("sha256", password)
    .update(`inewton-admin:v2:${role}:${expiry}`)
    .digest("hex");
}

export function makeSessionValue(role: AdminRole = "owner"): {
  value: string;
  maxAge: number;
} {
  const expiry = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  return {
    value: `v2.${role}.${expiry}.${sign(role, expiry)}`,
    maxAge: SESSION_TTL_SECONDS,
  };
}

function signatureMatches(sig: string, expected: string): boolean {
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Resolve a session cookie to its role, or null if invalid/expired.
 * Accepts the new v2 format (role in the cookie, signed with that role's
 * password) and the old owner-only format (expiry.signature).
 */
export function getSessionRole(value: string | undefined): AdminRole | null {
  if (!value) return null;
  const now = Math.floor(Date.now() / 1000);
  const parts = value.split(".");

  if (parts[0] === "v2" && parts.length === 4) {
    const role = parts[1] as AdminRole;
    const expiry = Number(parts[2]);
    const sig = parts[3];
    if (!ADMIN_ROLES.includes(role)) return null;
    if (!passwordForRole(role)) return null;
    if (!expiry || !sig || expiry < now) return null;
    return signatureMatches(sig, sign(role, expiry)) ? role : null;
  }

  // Old format: "<expiry>.<sig>" signed with ADMIN_PASSWORD => owner.
  if (parts.length === 2) {
    const password = passwordForRole("owner");
    if (!password) return null;
    const expiry = Number(parts[0]);
    const sig = parts[1];
    if (!expiry || !sig || expiry < now) return null;
    const expected = createHmac("sha256", password)
      .update(`inewton-admin:${expiry}`)
      .digest("hex");
    return signatureMatches(sig, expected) ? "owner" : null;
  }

  return null;
}

export function verifySessionValue(value: string | undefined): boolean {
  return getSessionRole(value) !== null;
}
