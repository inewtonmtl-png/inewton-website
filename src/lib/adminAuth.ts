import { createHmac, timingSafeEqual } from "crypto";

// Department sign-in for /admin (2026-12-20).
//
// The owner password lives in the ADMIN_PASSWORD env var. Department
// passwords are set by the owner INSIDE the admin Staff tab (no Vercel
// step): only salted scrypt hashes are stored, in the metadata of a
// dedicated internal Stripe product — see src/lib/staffAccess.ts for why
// (there is no database yet; a Phase 2 database would replace that store).
// Department env vars (ACCOUNTING_PASSWORD etc.) still work as an optional
// fallback if they were ever set. The login form has a single password
// field; the role is auto-detected. Owner is checked first, so if two
// passwords are accidentally the same, that password signs in as owner —
// the Staff page warns the owner to use a different password per department
// and rejects a department password equal to the owner's or another
// department's.
//
// Sessions (v3) carry role + expiry + password-version, HMAC-signed with
// the owner secret. Changing or removing a department password bumps /
// clears its version, so that department's existing sessions stop working.
// Env-password sessions use version "env". Older cookies still work: v2
// (role + expiry signed with that role's env password) and the original
// owner-only format (expiry.signature signed with ADMIN_PASSWORD).
// NOTE: getSessionRole() below is synchronous and therefore only resolves
// old-format and v2 cookies. v3 cookies must go through the async
// getSessionRoleAsync() in staffAccess.ts, which checks the current
// password version — never accept a v3 cookie without that check.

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

/** Departments the owner can set a password for in the Staff tab. */
export const DEPARTMENT_ROLES: AdminRole[] = [
  "accounting",
  "hr",
  "graphics",
  "shipping",
  "support",
];

export function isDepartmentRole(value: string): value is AdminRole {
  return DEPARTMENT_ROLES.includes(value as AdminRole);
}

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

function signV2(role: AdminRole, expiry: number): string {
  const password = passwordForRole(role) as string;
  return createHmac("sha256", password)
    .update(`inewton-admin:v2:${role}:${expiry}`)
    .digest("hex");
}

/**
 * Secret used to sign v3 sessions. The owner password is the natural
 * choice; the Stripe secret is only a fallback so department sign-in
 * still works on a deployment where ADMIN_PASSWORD was never set.
 * Never sent to the client.
 */
function signingSecret(): string | undefined {
  return passwordForRole("owner") ?? process.env.STRIPE_SECRET_KEY ?? undefined;
}

function signV3(role: AdminRole, expiry: number, version: string): string {
  const secret = signingSecret() as string;
  return createHmac("sha256", secret)
    .update(`inewton-admin:v3:${role}:${expiry}:${version}`)
    .digest("hex");
}

/**
 * Issue a session for a role. `version` is the department password
 * version the sign-in used ("env" for env-var passwords, otherwise the
 * stored record's version id) so a later password change/removal can
 * invalidate this session. Falls back to the v2 format only when there
 * is no signing secret at all (department env password set but neither
 * ADMIN_PASSWORD nor STRIPE_SECRET_KEY present).
 */
export function makeSessionValue(
  role: AdminRole = "owner",
  version = "env",
): {
  value: string;
  maxAge: number;
} {
  const expiry = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  if (signingSecret()) {
    return {
      value: `v3.${role}.${expiry}.${version}.${signV3(role, expiry, version)}`,
      maxAge: SESSION_TTL_SECONDS,
    };
  }
  return {
    value: `v2.${role}.${expiry}.${signV2(role, expiry)}`,
    maxAge: SESSION_TTL_SECONDS,
  };
}

function signatureMatches(sig: string, expected: string): boolean {
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type ParsedSession =
  | { kind: "owner-legacy" }
  | { kind: "v2"; role: AdminRole }
  | { kind: "v3"; role: AdminRole; version: string };

/**
 * Verify a session cookie's signature and expiry (no storage lookup).
 * For v3 cookies this only proves the cookie was issued by us and has
 * not expired — the caller must still check that `version` is current
 * (staffAccess.getSessionRoleAsync does that).
 */
export function parseSession(value: string | undefined): ParsedSession | null {
  if (!value) return null;
  const now = Math.floor(Date.now() / 1000);
  const parts = value.split(".");

  if (parts[0] === "v3" && parts.length === 5) {
    const role = parts[1] as AdminRole;
    const expiry = Number(parts[2]);
    const version = parts[3];
    const sig = parts[4];
    if (!ADMIN_ROLES.includes(role)) return null;
    if (!signingSecret()) return null;
    if (!expiry || !version || !sig || expiry < now) return null;
    return signatureMatches(sig, signV3(role, expiry, version))
      ? { kind: "v3", role, version }
      : null;
  }

  if (parts[0] === "v2" && parts.length === 4) {
    const role = parts[1] as AdminRole;
    const expiry = Number(parts[2]);
    const sig = parts[3];
    if (!ADMIN_ROLES.includes(role)) return null;
    if (!passwordForRole(role)) return null;
    if (!expiry || !sig || expiry < now) return null;
    return signatureMatches(sig, signV2(role, expiry))
      ? { kind: "v2", role }
      : null;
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
    return signatureMatches(sig, expected) ? { kind: "owner-legacy" } : null;
  }

  return null;
}

/**
 * Synchronous role resolution for old-format and v2 cookies only.
 * Returns null for v3 cookies — use getSessionRoleAsync() from
 * staffAccess.ts, which also checks the password version is current.
 */
export function getSessionRole(value: string | undefined): AdminRole | null {
  const parsed = parseSession(value);
  if (!parsed) return null;
  if (parsed.kind === "owner-legacy") return "owner";
  if (parsed.kind === "v2") return parsed.role;
  return null;
}

export function verifySessionValue(value: string | undefined): boolean {
  return getSessionRole(value) !== null;
}

/** Env-var password present for this role? (Boolean only.) */
export function roleEnvConfigured(role: AdminRole): boolean {
  return !!passwordForRole(role);
}
