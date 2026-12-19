import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getVariantBySku } from "@/lib/catalog";
import { verifyMysteryToken, type MysteryPct } from "@/lib/mysteryServer";

type CartItemIn = {
  sku: string;
  qty: number;
};

const FREE_SHIPPING_AT = 75;
const SHIPPING_FLAT_CENTS = 999;
const SHIPPING_SKU = "SHIPPING-STANDARD";

type PricedItem = {
  sku: string;
  title: string;
  size: string;
  priceCents: number;
};

/** Create (or reuse) a Stripe Price for an item, keyed by SKU. */
async function priceForItem(stripe: Stripe, item: PricedItem): Promise<string> {
  const found = await stripe.products.search({ query: `metadata['sku']:'${item.sku}'` });
  if (found.data.length > 0) {
    const prices = await stripe.prices.list({ product: found.data[0].id, limit: 5 });
    const match = prices.data.find((p) => p.unit_amount === item.priceCents);
    if (match) return match.id;
    const created = await stripe.prices.create({
      product: found.data[0].id,
      currency: "cad",
      unit_amount: item.priceCents,
    });
    return created.id;
  }
  const product = await stripe.products.create({
    name: `${item.title} — ${item.size}`,
    metadata: { sku: item.sku, size: item.size },
  });
  const price = await stripe.prices.create({
    product: product.id,
    currency: "cad",
    unit_amount: item.priceCents,
  });
  return price.id;
}


/** Get (or create once) the Stripe coupon for a Mystery Box prize. */
async function mysteryCouponId(stripe: Stripe, pct: MysteryPct): Promise<string> {
  const id = `MYSTERY${pct}`;
  try {
    const existing = await stripe.coupons.retrieve(id);
    if (existing.valid) return existing.id;
  } catch {}
  const created = await stripe.coupons.create({
    id,
    percent_off: pct,
    duration: "once",
    name: `Mystery Box ${pct}% off`,
  });
  return created.id;
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    return NextResponse.json(
      {
        error:
          "Checkout is not connected yet — please try again later. No payment was taken.",
      },
      { status: 503 }
    );
  }
  let body: { items?: CartItemIn[]; mysteryToken?: string | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const rawItems = (body.items ?? []).filter(
    (i) => i && typeof i.sku === "string" && Number.isInteger(i.qty) && i.qty > 0
  );
  if (rawItems.length === 0) {
    return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
  }

  // B1: never trust client-supplied prices — every price comes from the catalog.
  const priced: { item: PricedItem; qty: number }[] = [];
  for (const raw of rawItems) {
    const found = getVariantBySku(raw.sku);
    if (!found) {
      return NextResponse.json({ error: `Unknown product: ${raw.sku}.` }, { status: 400 });
    }
    priced.push({
      item: {
        sku: found.variant.sku,
        title: found.product.title,
        size: `${found.variant.size} in`,
        priceCents: Math.round(found.variant.price * 100),
      },
      qty: raw.qty,
    });
  }

  const stripe = new Stripe(secret);
  try {
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
    for (const { item, qty } of priced) {
      const priceId = await priceForItem(stripe, item);
      lineItems.push({ price: priceId, quantity: qty });
    }
    const subtotal = priced.reduce((s, { item, qty }) => s + (item.priceCents / 100) * qty, 0);
    if (subtotal < FREE_SHIPPING_AT) {
      const shipPrice = await priceForItem(stripe, {
        sku: SHIPPING_SKU,
        title: "Standard shipping",
        size: "flat",
        priceCents: SHIPPING_FLAT_CENTS,
      });
      lineItems.push({ price: shipPrice, quantity: 1 });
    }

    // B11: Origin header first, then env, then the Vercel URL — never
    // hardcode inewton.ca until the domain is actually pointed.
    const origin =
      req.headers.get("origin") ??
      process.env.NEXT_PUBLIC_SITE_URL ??
      "https://inewton-website.vercel.app";
    // Mystery Box prize: a signed token from /api/mystery auto-applies its
    // coupon. Stripe does not allow allow_promotion_codes together with
    // discounts, so a valid prize replaces the manual code field.
    const mysteryPct = verifyMysteryToken(body.mysteryToken, secret);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      currency: "cad",
      ...(mysteryPct
        ? { discounts: [{ coupon: await mysteryCouponId(stripe, mysteryPct) }] }
        : { allow_promotion_codes: true }),
      shipping_address_collection: { allowed_countries: ["CA", "US"] },
      // Required "I agree to the Terms" checkbox. Terms/Privacy URLs were
      // set in Stripe Dashboard Public details on 2026-12-19 (Isaac approved
      // turning this on the same day). If those dashboard URLs are ever
      // removed, session creation will error — restore them there first.
      consent_collection: { terms_of_service: "required" },
      // Policy notice at the pay button (bilingual, links to full texts).
      custom_text: {
        submit: {
          message:
            "By paying you agree to our [Terms of Sale](https://www.inewton.ca/terms), [Returns & Refunds](https://www.inewton.ca/returns) (30 days; damaged within 7 days with photo = free replacement), [Shipping](https://www.inewton.ca/shipping) and [Privacy Policy](https://www.inewton.ca/privacy). Prices in CAD. / En payant, vous acceptez nos [Conditions de vente](https://www.inewton.ca/terms#fr), [retours et remboursements](https://www.inewton.ca/returns#fr), [expédition](https://www.inewton.ca/shipping#fr) et [confidentialité](https://www.inewton.ca/privacy#fr). Prix en CAD.",
        },
      },
      metadata: { skus: priced.map(({ item }) => item.sku).join(","), ...(mysteryPct ? { mystery_pct: String(mysteryPct) } : {}) },
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout/cancel`,
    });
    return NextResponse.json({ url: session.url, id: session.id, mysteryPct });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json(
      { error: "Stripe checkout failed. Please try again — no payment was taken." },
      { status: 500 }
    );
  }
}
