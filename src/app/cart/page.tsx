"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { useCurrency } from "@/lib/currency";

const FREE_SHIPPING_AT = 75;
const SHIPPING_FLAT = 9.99;


const UPSELL = [
  { handle: "red-fox-portrait-canvas-wall-art", title: "Red Fox Portrait Canvas Wall Art", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/mockup_fox.jpg?v=1791677462", size: "12x20 in", sku: "iN100-12x20", price: 35, compareAt: 43.75 },
  { handle: "cozy-cabin-christmas-village-canvas-wall-art", title: "Cozy Cabin Christmas Village Canvas Wall Art", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN1007_living_room.jpg?v=1792016878", size: "20x12 in", sku: "iN1007-20x12", price: 35, compareAt: 43.75 },
  { handle: "starry-night-sky-canvas-wall-art", title: "Starry Night Sky Canvas Wall Art", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN123_living_room.jpg?v=1791095895", size: "12x20 in", sku: "iN123-12x20", price: 35, compareAt: 43.75 },
  { handle: "golden-temple-night-canvas-wall-art", title: "Golden Temple Night Canvas Wall Art", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN001_living_room.jpg?v=1791092573", size: "12x20 in", sku: "iN001-12x20", price: 35, compareAt: 43.75 },
];

export default function CartPage() {
  const { items, subtotal, setQty, remove, add } = useCart();
  const { fmt, currency } = useCurrency();
  const [busy, setBusy] = useState(false);
  const [mystery, setMystery] = useState<{ pct: number; token: string } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("inewton-mystery-v1");
      const saved = raw ? JSON.parse(raw) : null;
      if (saved?.status === "won" && saved.token && saved.exp > Date.now()) {
        setMystery({ pct: saved.pct, token: saved.token });
      }
    } catch {}
  }, []);
  const [error, setError] = useState<string | null>(null);

  const shipping = subtotal <= 0 ? 0 : subtotal >= FREE_SHIPPING_AT ? 0 : SHIPPING_FLAT;
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_AT) * 100);
  const remaining = Math.max(0, FREE_SHIPPING_AT - subtotal);

  const checkout = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, mysteryToken: mystery?.token ?? null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed. Please try again.");
      if (data.url) window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container section">
        <h2>Your cart is empty</h2>
        <p className="sub">Browse the collection and add a canvas you love.</p>
        <Link href="/shop" className="btn btn-gold">Shop all art</Link>
      </div>
    );
  }

  return (
    <div className="container section">
      <h2>Your cart</h2>
      <div className="note" style={{ margin: "0 0 20px" }}>
        {remaining > 0 ? (
          <>Add <b>{fmt(remaining)}</b> more for free shipping.</>
        ) : (
          <>🎉 You’ve unlocked <b>free shipping</b>!</>
        )}
        <div className="ship-bar"><div style={{ width: `${progress}%` }} /></div>
      </div>
      <div className="cart-table-wrap">
      <table className="cart-table">
        <thead>
          <tr><th>Artwork</th><th>Size</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.sku}>
              <td>
                <Link href={`/products/${i.handle}`} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <Image src={i.image} alt={i.title} width={84} height={64} />
                  <span>{i.title}</span>
                </Link>
              </td>
              <td>{i.size}</td>
              <td>{fmt(i.price)}</td>
              <td>
                <button className="qty-btn" onClick={() => setQty(i.sku, i.qty - 1)} aria-label="Decrease quantity">−</button>
                <span style={{ margin: "0 10px" }}>{i.qty}</span>
                <button className="qty-btn" onClick={() => setQty(i.sku, i.qty + 1)} aria-label="Increase quantity">+</button>
              </td>
              <td>{fmt(i.price * i.qty)}</td>
              <td><button className="qty-btn" onClick={() => remove(i.sku)} aria-label="Remove item">✕</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      {UPSELL.filter((u) => !items.some((i) => i.sku === u.sku)).length > 0 && (
        <div style={{ marginTop: 28 }}>
          <h3 style={{ margin: "0 0 4px" }}>
            {remaining > 0 ? "🎁 Add one more — unlock FREE shipping" : "Complete your wall"}
          </h3>
          <p style={{ margin: "0 0 12px", fontSize: 13, color: "#6f6a61" }}>
            {remaining > 0
              ? `You're ${fmt(remaining)} away from free shipping. Any of these gets you there:`
              : "Pairs beautifully with what's in your cart:"}
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
            {UPSELL.filter((u) => !items.some((i) => i.sku === u.sku)).slice(0, 3).map((u) => (
              <div key={u.sku} style={{ border: "1px solid var(--line)", borderRadius: 14, overflow: "hidden", background: "#fff" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u.image} alt={u.title} loading="lazy" style={{ width: "100%", height: 110, objectFit: "cover", display: "block" }} />
                <div style={{ padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>{u.title.replace(" Canvas Wall Art", "")}</div>
                  <div style={{ fontSize: 12, color: "#6f6a61", margin: "2px 0 8px" }}>{u.size} · <b style={{ color: "inherit" }}>{fmt(u.price)}</b> <s>{fmt(u.compareAt)}</s></div>
                  <button className="btn btn-gold" style={{ width: "100%", padding: "9px" }} onClick={() => add(u)}>
                    Add to cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ textAlign: "right", marginTop: 20 }}>
        <p style={{ margin: "4px 0" }}>Subtotal: <b>{fmt(subtotal)}</b></p>
        <p style={{ margin: "4px 0" }}>Shipping: <b>{shipping === 0 ? "FREE" : fmt(shipping)}</b></p>
        {mystery ? (
          <>
            <p style={{ margin: "4px 0", color: "#14532d" }}>🎁 Mystery Box gift: <b>−{mystery.pct}%</b> applied at checkout</p>
            <p style={{ margin: "4px 0", fontSize: 20 }}>Total: <b>{fmt((subtotal + shipping) * (1 - mystery.pct / 100))}</b> {currency}{currency === "USD" ? " (approx., checkout in CAD)" : ""}</p>
          </>
        ) : (
          <>
            <p style={{ margin: "4px 0", fontSize: 20 }}>Total: <b>{fmt(subtotal + shipping)}</b> {currency}{currency === "USD" ? " (approx., checkout in CAD)" : ""}</p>
            <p style={{ fontSize: 13, color: "#6f6a61" }}>Use code ART10 at checkout for 10% off.</p>
          </>
        )}
        {error && <p style={{ color: "#a33", fontSize: 14 }}>{error}</p>}
        <p style={{ fontSize: 12.5, color: "#6f6a61", maxWidth: 520, marginLeft: "auto", lineHeight: 1.55 }}>
          By checking out you agree to our <Link href="/terms">Terms of Sale</Link>,{" "}
          <Link href="/returns">Returns &amp; Refunds</Link> (30 days; damaged within
          7 days with photo = free replacement), <Link href="/shipping">Shipping</Link>{" "}
          (free at $75+ CAD of merchandise, otherwise $9.99; US duties may apply) and{" "}
          <Link href="/privacy">Privacy Policy</Link>. Prices in CAD; applicable taxes,
          if any, shown before payment.
          <br />
          <span lang="fr">
            En passant la commande, vous acceptez nos{" "}
            <Link href="/terms#fr">Conditions de vente</Link>, notre politique de{" "}
            <Link href="/returns#fr">retours et remboursements</Link> (30 jours;
            endommagé sous 7 jours avec photo = remplacement gratuit), d&apos;
            <Link href="/shipping#fr">expédition</Link> (gratuite dès 75 $ CAD de
            marchandises, sinon 9,99 $) et de{" "}
            <Link href="/privacy#fr">confidentialité</Link>. Prix en CAD; taxes
            applicables, s&apos;il y en a, affichées avant le paiement.
          </span>
        </p>
        <button className="btn btn-gold" onClick={checkout} disabled={busy} style={{ marginTop: 8 }}>
          {busy ? "Redirecting to Stripe…" : "Checkout with Stripe →"}
        </button>
      </div>
    </div>
  );
}
