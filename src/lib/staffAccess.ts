import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import Stripe from "stripe";
import {
  ADMIN_ROLES,
  DEPARTMENT_ROLES,
  checkAdminPassword,
  detectRoleForPassword,
  parseSession,
  roleConfigured,
  type AdminRole,
} from "@/lib/adminAuth";

// Owner-managed department passwords for /admin (2026-12-20).
//
// Isaac found the Vercel env-var step too hard, so department passwords
// are now set by the owner inside the admin Staff tab: type a password,
// tap Save, share it with that department. No Vercel, no redeploy.
//
// There is still no database, so only salted scrypt HASHES are stored —
// in the metadata of a dedicated internal Stripe product (created lazily
// on the owner's first save, inactive so it can never be purchased,
// labelled "do not delete"). The site already has a Stripe secret key
// server-side and already keeps order state in Stripe metadata, so this
// needs no new account, cost or setup. A Phase 2 database (named staff
// accounts) would replace this store. Passwords themselves are never
// stored, logged, or shown back — only hashes, which never leave the
// server. Department env vars (ACCOUNTING_PASSWORD etc.) remain an
// optional fallback and are checked before stored hashes.
//
// Metadata layout on the internal product:
//   inewton_internal = "staff_access_v1"        (marker to find it)
//   pw_<role> = "scrypt$N$r$p$saltB64$hashB64$version"
// The version id is baked into session cookies, so changing or removing
// a department password invalidates that department's existing sessions.

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number },
) => Promise<Buffer>;

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 32;
const INTERNAL_MARKER_KEY = "inewton_internal";
const INTERNAL_MARKER_VALUE = "staff_access_v1";
const INTERNAL_PRODUCT_NAME =
  "iNewton Staff Access (internal — do not delete)";

export type StoredPassword = {
  /** Full metadata value: scrypt$N$r$p$salt$hash$version */
  value: string;
  version: string;
};

/** Storage backend for department password hashes. */
export interface StaffPasswordStore {
  /** All stored records by role (missing role = not set up). */
  readAll(): Promise<Partial<Record<AdminRole, StoredPassword>>>;
  /** Save (or replace) one department's hash. */
  write(role: AdminRole, record: StoredPassword): Promise<void>;
  /** Remove one department's hash. No-op if none stored. */
  remove(role: AdminRole): Promise<void>;
}

export class StaffStorageError extends Error {}

// ---------------------------------------------------------------- hashing

export async function hashDepartmentPassword(
  password: string,
): Promise<StoredPassword> {
  const salt = randomBytes(16);
  const version = randomBytes(8).toString("hex");
  const derived = await scryptAsync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  const value = [
    "scrypt",
    String(SCRYPT_N),
    String(SCRYPT_R),
    String(SCRYPT_P),
    salt.toString("base64"),
    derived.toString("base64"),
    version,
  ].join("$");
  return { value, version };
}

export function parseStoredPassword(
  value: string | undefined,
): StoredPassword | null {
  if (!value) return null;
  const parts = value.split("$");
  if (parts.length !== 7 || parts[0] !== "scrypt") return null;
  const version = parts[6];
  if (!version) return null;
  return { value, version };
}

export async function verifyDepartmentPassword(
  password: string,
  stored: StoredPassword,
): Promise<boolean> {
  const parts = stored.value.split("$");
  if (parts.length !== 7 || parts[0] !== "scrypt") return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (!N || !r || !p) return false;
  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(parts[4], "base64");
    expected = Buffer.from(parts[5], "base64");
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0) return false;
  const derived = await scryptAsync(password, salt, expected.length, {
    N,
    r,
    p,
  });
  return (
    derived.length === expected.length && timingSafeEqual(derived, expected)
  );
}

// ------------------------------------------------------------ Stripe store

function metadataKey(role: AdminRole): string {
  return `pw_${role}`;
}

// Module-level cache of the internal product's id only (never hashes or
// metadata): avoids a product list call on every department page load.
// Cold starts re-find it by marker; a stale id falls back to listing.
let cachedInternalProductId: string | null = null;

class StripeStaffPasswordStore implements StaffPasswordStore {
  private stripe: Stripe;
  private productId: string | null = cachedInternalProductId;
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
        // Deleted or unreachable id — forget it and search by marker.
        this.productId = null;
        cachedInternalProductId = null;
      }
    }
    // List (not search): search indexing can lag after creation. The
    // store keeps almost nothing in Stripe's catalog, but paginate a
    // bounded amount in case products accumulate. Inactive products are
    // included when no `active` filter is given.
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
        cachedInternalProductId = found.id;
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
    // Inactive: cannot be purchased or checked out, but metadata stays
    // readable/updatable. No price is ever attached.
    const created = await this.stripe.products.create({
      name: INTERNAL_PRODUCT_NAME,
      active: false,
      metadata: { [INTERNAL_MARKER_KEY]: INTERNAL_MARKER_VALUE },
    });
    this.productId = created.id;
    cachedInternalProductId = created.id;
    this.productMetadata = { ...(created.metadata ?? {}) };
    return created;
  }

  async readAll(): Promise<Partial<Record<AdminRole, StoredPassword>>> {
    const product = await this.findProduct();
    const out: Partial<Record<AdminRole, StoredPassword>> = {};
    if (!product) return out;
    for (const role of DEPARTMENT_ROLES) {
      const parsed = parseStoredPassword(
        product.metadata?.[metadataKey(role)],
      );
      if (parsed) out[role] = parsed;
    }
    return out;
  }

  private async updateMetadata(
    changes: Record<string, string>,
  ): Promise<void> {
    const product = await this.findOrCreateProduct();
    // Send the full merged metadata so other departments' hashes are
    // preserved regardless of merge semantics. Setting a key to ""
    // deletes it in Stripe.
    const merged: Record<string, string> = {
      ...(this.productMetadata ?? product.metadata ?? {}),
      ...changes,
      [INTERNAL_MARKER_KEY]: INTERNAL_MARKER_VALUE,
    };
    const updated = await this.stripe.products.update(product.id, {
      metadata: merged,
    });
    this.productMetadata = { ...(updated.metadata ?? {}) };
  }

  async write(role: AdminRole, record: StoredPassword): Promise<void> {
    await this.updateMetadata({ [metadataKey(role)]: record.value });
  }

  async remove(role: AdminRole): Promise<void> {
    const product = await this.findProduct();
    if (!product) return; // nothing stored yet — already removed
    await this.updateMetadata({ [metadataKey(role)]: "" });
  }
}

// ------------------------------------------------- in-memory store (tests)
// Only for local development / tests. The double guard means it can
// never activate in production, even if the env flag is set there.

class MemoryStaffPasswordStore implements StaffPasswordStore {
  private records: Partial<Record<AdminRole, StoredPassword>> = {};

  async readAll() {
    return { ...this.records };
  }
  async write(role: AdminRole, record: StoredPassword) {
    this.records[role] = record;
  }
  async remove(role: AdminRole) {
    delete this.records[role];
  }
}

const globalForMemoryStore = globalThis as unknown as {
  __inewtonMemoryStaffStore?: MemoryStaffPasswordStore;
};

function memoryStoreAllowed(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.ADMIN_STAFF_STORE === "memory"
  );
}

/**
 * The store to use, or null when saving/reading stored passwords is
 * unavailable (no Stripe secret configured). Callers must degrade
 * gracefully: owner/env sign-in keeps working.
 */
export function getStaffPasswordStore(): StaffPasswordStore | null {
  if (memoryStoreAllowed()) {
    if (!globalForMemoryStore.__inewtonMemoryStaffStore) {
      globalForMemoryStore.__inewtonMemoryStaffStore =
        new MemoryStaffPasswordStore();
    }
    return globalForMemoryStore.__inewtonMemoryStaffStore;
  }
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return null;
  return new StripeStaffPasswordStore(secret);
}

// ------------------------------------------------------------- public API

export type AuthResult = { role: AdminRole; version: string };

/**
 * Check a sign-in password. Order: owner env, department env vars
 * (fallback), then owner-set stored hashes. Owner wins on collision.
 * Returns the role plus the password version to bake into the session.
 * Storage failures never block owner/env sign-in; they just mean stored
 * department passwords cannot be checked right now.
 */
export async function authenticatePassword(
  input: string,
  store: StaffPasswordStore | null = getStaffPasswordStore(),
): Promise<AuthResult | null> {
  if (!input) return null;
  const envRole = detectRoleForPassword(input);
  if (envRole) return { role: envRole, version: "env" };
  if (!store) return null;
  let stored: Partial<Record<AdminRole, StoredPassword>>;
  try {
    stored = await store.readAll();
  } catch (err) {
    console.error("Staff password lookup failed:", err);
    return null;
  }
  let matched: AuthResult | null = null;
  for (const role of DEPARTMENT_ROLES) {
    const record = stored[role];
    if (!record) continue;
    // Check every configured department so timing does not reveal
    // which one matched; first match in department order wins.
    if (await verifyDepartmentPassword(input, record)) {
      if (matched === null) matched = { role, version: record.version };
    }
  }
  return matched;
}

/**
 * Resolve a session cookie to its role, checking the password version
 * is still current. Department sessions fail closed if storage cannot
 * be read; owner and env sessions do not depend on storage.
 */
export async function getSessionRoleAsync(
  value: string | undefined,
  store: StaffPasswordStore | null = getStaffPasswordStore(),
): Promise<AdminRole | null> {
  const parsed = parseSession(value);
  if (!parsed) return null;
  if (parsed.kind === "owner-legacy") return "owner";
  if (parsed.kind === "v2") return parsed.role;
  // v3
  if (parsed.version === "env") {
    // Env-password session: still valid only while that env password
    // remains configured (owner included).
    return roleConfigured()[parsed.role] ? parsed.role : null;
  }
  if (parsed.role === "owner") return null; // owner never uses stored pw
  if (!store) return null;
  try {
    const stored = await store.readAll();
    const current = stored[parsed.role];
    return current && current.version === parsed.version
      ? parsed.role
      : null;
  } catch (err) {
    console.error("Staff session check failed:", err);
    return null;
  }
}

/** True only for a valid owner session. Guards set/remove actions. */
export async function isOwnerSession(
  value: string | undefined,
  store: StaffPasswordStore | null = getStaffPasswordStore(),
): Promise<boolean> {
  return (await getSessionRoleAsync(value, store)) === "owner";
}

export type StaffAccessStatus = {
  /** Stored (owner-set in admin) password present per department. */
  stored: Record<AdminRole, boolean>;
  /** Env-var fallback password present per role. */
  env: Record<AdminRole, boolean>;
  /** False when stored passwords cannot be read/saved right now. */
  storageAvailable: boolean;
};

export async function getStaffAccessStatus(
  store: StaffPasswordStore | null = getStaffPasswordStore(),
): Promise<StaffAccessStatus> {
  const stored = Object.fromEntries(
    ADMIN_ROLES.map((r) => [r, false]),
  ) as Record<AdminRole, boolean>;
  let storageAvailable = !!store;
  if (store) {
    try {
      const records = await store.readAll();
      for (const role of DEPARTMENT_ROLES) {
        stored[role] = !!records[role];
      }
    } catch (err) {
      console.error("Staff access status load failed:", err);
      storageAvailable = false;
    }
  }
  return { stored, env: roleConfigured(), storageAvailable };
}

export type SetPasswordResult =
  | { ok: true }
  | {
      ok: false;
      reason: "too-short" | "same-as-owner" | "same-as-department" | "storage";
    };

/**
 * Set/change a department password. Caller must already have verified
 * an owner session. Rejects short passwords and reuse of the owner or
 * another department's password (env or stored).
 */
export async function setDepartmentPassword(
  role: AdminRole,
  password: string,
  store: StaffPasswordStore | null = getStaffPasswordStore(),
): Promise<SetPasswordResult> {
  if (!password || password.length < 8) return { ok: false, reason: "too-short" };
  if (checkAdminPassword(password)) return { ok: false, reason: "same-as-owner" };
  const envRole = detectRoleForPassword(password);
  if (envRole && envRole !== role) {
    return { ok: false, reason: "same-as-department" };
  }
  if (!store) return { ok: false, reason: "storage" };
  try {
    const existing = await store.readAll();
    for (const other of DEPARTMENT_ROLES) {
      if (other === role) continue;
      const record = existing[other];
      if (record && (await verifyDepartmentPassword(password, record))) {
        return { ok: false, reason: "same-as-department" };
      }
    }
    const record = await hashDepartmentPassword(password);
    await store.write(role, record);
    return { ok: true };
  } catch (err) {
    console.error("Staff password save failed:", err);
    return { ok: false, reason: "storage" };
  }
}

/**
 * Remove a department's owner-set password. Existing sessions for that
 * department stop working (version no longer matches). An env-var
 * fallback password, if one was ever set, would still work — the Staff
 * page warns the owner when that is the case.
 */
export async function removeDepartmentPassword(
  role: AdminRole,
  store: StaffPasswordStore | null = getStaffPasswordStore(),
): Promise<{ ok: boolean }> {
  if (!store) return { ok: false };
  try {
    await store.remove(role);
    return { ok: true };
  } catch (err) {
    console.error("Staff password remove failed:", err);
    return { ok: false };
  }
}
