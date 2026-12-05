import { createHmac, timingSafeEqual } from "crypto";

// Admin sign-in for /admin. The password lives in the Vercel env var
// ADMIN_PASSWORD (Production) — it is never stored in the repo.
// The session cookie is an expiry + HMAC signature, verified with the
// same password, so no database or extra secret is needed.

export const ADMIN_COOKIE_NAME = "inewton_admin";
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

function hash(s: string): Buffer {
  return createHmac("sha256", "inewton-admin").update(s).digest();
}

export function adminPasswordConfigured(): boolean {
  return !!process.env.ADMIN_PASSWORD;
}

export function checkAdminPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !input) return false;
  const a = hash(input);
  const b = hash(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function makeSessionValue(): { value: string; maxAge: number } {
  const password = process.env.ADMIN_PASSWORD as string;
  const expiry = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const sig = createHmac("sha256", password)
    .update(`inewton-admin:${expiry}`)
    .digest("hex");
  return { value: `${expiry}.${sig}`, maxAge: SESSION_TTL_SECONDS };
}

export function verifySessionValue(value: string | undefined): boolean {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || !value) return false;
  const [expiryStr, sig] = value.split(".");
  const expiry = Number(expiryStr);
  if (!expiry || !sig || expiry < Math.floor(Date.now() / 1000)) return false;
  const expected = createHmac("sha256", password)
    .update(`inewton-admin:${expiry}`)
    .digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
