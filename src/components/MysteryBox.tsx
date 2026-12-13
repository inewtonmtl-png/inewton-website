"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/lib/cart";

/**
 * Temu-style welcome Mystery Box.
 *
 * A visitor opening the store is offered 3 boxes; every box wins a real
 * discount (70% win 10% off, 25% win 15%, 5% win 20% — drawn and signed
 * on the server, see /api/mystery). They then choose canvases inside the
 * box and go straight to Stripe checkout with the discount auto-applied.
 * Shown once per visitor (localStorage), with a close button and a small
 * floating gift button to reopen it. Test with ?mystery=1, clear with
 * ?mystery=reset.
 */

const KEY = "inewton-mystery-v1";
const FREE_SHIPPING_AT = 75;
const SHIPPING_FLAT = 9.99;

type Pick = {
  handle: string;
  title: string;
  image: string;
  size: string;
  sku: string;
  price: number;
  compareAt: number;
};

const PICKS: Pick[] = [
  { handle: "red-fox-portrait-canvas-wall-art", title: "Red Fox Portrait", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/mockup_fox.jpg?v=1791677462", size: "12x20", sku: "iN100-12x20", price: 35, compareAt: 43.75 },
  { handle: "cozy-cabin-christmas-village-canvas-wall-art", title: "Cozy Cabin Christmas Village", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN1007_living_room.jpg?v=1792016878", size: "20x12", sku: "iN1007-20x12", price: 35, compareAt: 43.75 },
  { handle: "starry-night-sky-canvas-wall-art", title: "Starry Night Sky", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN123_living_room.jpg?v=1791095895", size: "12x20", sku: "iN123-12x20", price: 35, compareAt: 43.75 },
  { handle: "golden-temple-night-canvas-wall-art", title: "Golden Temple Night", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN001_living_room.jpg?v=1791092573", size: "12x20", sku: "iN001-12x20", price: 35, compareAt: 43.75 },
  { handle: "sunset-mountain-orange-peak-canvas-wall-art", title: "Sunset Mountain", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/989_scene.jpg?v=1791690889", size: "12x20", sku: "iN989-12x20", price: 35, compareAt: 43.75 },
  { handle: "three-tabby-cats-canvas-wall-art", title: "Three Tabby Cats", image: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN118_living_room.jpg?v=1791125147", size: "12x20", sku: "iN118-12x20", price: 35, compareAt: 43.75 },
];

type Saved = {
  status: "closed" | "won";
  pct?: number;
  token?: string;
  exp?: number;
  ts: number;
};

function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function saveSaved(saved: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {}
}

const money = (n: number) => `$${n.toFixed(2)}`;

export default function MysteryBox() {
  const { items, subtotal, add } = useCart();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [pct, setPct] = useState<number | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showButton, setShowButton] = useState(false);
  const openedBox = useRef<number | null>(null);

  useEffect(() => {
    const path = window.location.pathname;
    if (path.startsWith("/admin") || path.startsWith("/checkout")) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("mystery") === "reset") {
      try { localStorage.removeItem(KEY); } catch {}
    }
    const forced = params.get("mystery") === "1";
    const saved = forced ? null : loadSaved();
    if (saved?.status === "won" && saved.exp && saved.exp > Date.now()) {
      setPct(saved.pct ?? 10);
      setToken(saved.token ?? null);
      setStep(2);
      setShowButton(true);
      return;
    }
    if (saved?.status === "closed" && !forced) {
      setShowButton(true);
      return;
    }
    const t = setTimeout(() => setOpen(true), forced ? 300 : 2500);
    return () => clearTimeout(t);
  }, []);

  const pickedItems = useMemo(
    () => PICKS.filter((p) => picked.includes(p.sku)),
    [picked]
  );
  const pickedSubtotal = pickedItems.reduce((s, p) => s + p.price, 0);
  const combined = subtotal + pickedSubtotal;
  const shipping = combined <= 0 ? 0 : combined >= FREE_SHIPPING_AT ? 0 : SHIPPING_FLAT;
  const total = pct ? (combined + shipping) * (1 - pct / 100) : combined + shipping;
  const toFree = Math.max(0, FREE_SHIPPING_AT - combined);

  const close = () => {
    setOpen(false);
    setShowButton(true);
    const saved = loadSaved();
    if (!saved || saved.status !== "won") {
      saveSaved({ status: "closed", ts: Date.now() });
    }
  };

  const openBox = async (index: number) => {
    if (busy) return;
    openedBox.current = index;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/mystery", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.token) throw new Error("draw failed");
      setPct(data.pct);
      setToken(data.token);
      saveSaved({ status: "won", pct: data.pct, token: data.token, exp: data.exp, ts: Date.now() });
    } catch {
      // Fallback prize: the public ART10 code, entered at checkout.
      setPct(10);
      setToken(null);
    } finally {
      setBusy(false);
      setStep(2);
    }
  };

  const toggle = (sku: string) =>
    setPicked((prev) => (prev.includes(sku) ? prev.filter((s) => s !== sku) : [...prev, sku]));

  const addPickedToCart = () => {
    for (const p of pickedItems) {
      add({ handle: p.handle, title: `${p.title} Canvas Wall Art`, image: p.image, size: p.size, sku: p.sku, price: p.price, compareAt: p.compareAt });
    }
  };

  const checkout = async () => {
    if (pickedItems.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    addPickedToCart();
    const merged = new Map<string, number>();
    for (const i of items) merged.set(i.sku, (merged.get(i.sku) ?? 0) + i.qty);
    for (const p of pickedItems) merged.set(p.sku, (merged.get(p.sku) ?? 0) + 1);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [...merged].map(([sku, qty]) => ({ sku, qty })),
          mysteryToken: token,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Checkout failed. Please try again.");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed. Please try again.");
      setBusy(false);
    }
  };

  const keepShopping = () => {
    addPickedToCart();
    close();
  };

  return (
    <>
      <style>{`
        .mb-overlay{position:fixed;inset:0;background:rgba(20,10,5,.62);z-index:9000;display:flex;align-items:center;justify-content:center;padding:14px}
        .mb-card{position:relative;width:100%;max-width:520px;max-height:94vh;overflow-y:auto;border-radius:20px;padding:22px 18px 16px;text-align:center;color:#fff;background:linear-gradient(160deg,#7f1d1d,#991b1b 52%,#14532d);box-shadow:0 24px 60px rgba(0,0,0,.45);animation:mb-pop .35s ease}
        @keyframes mb-pop{from{transform:scale(.88);opacity:0}to{transform:scale(1);opacity:1}}
        @keyframes mb-wiggle{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg) translateY(-4px)}}
        .mb-x{position:absolute;top:8px;right:12px;background:none;border:0;color:#fff;font-size:22px;cursor:pointer;opacity:.85;line-height:1}
        .mb-kicker{font-size:11px;letter-spacing:.16em;opacity:.92}
        .mb-title{font-size:24px;margin:4px 0 4px;font-weight:800}
        .mb-sub{font-size:13px;opacity:.94;margin-bottom:14px}
        .mb-boxes{display:flex;gap:10px;justify-content:center}
        .mb-box{flex:1;max-width:130px;background:rgba(255,255,255,.13);border:2px solid #fbbf24;border-radius:16px;padding:20px 4px 14px;cursor:pointer;color:#fff;font-size:52px;animation:mb-wiggle 1.6s ease-in-out infinite}
        .mb-box:nth-child(2){animation-delay:.25s}.mb-box:nth-child(3){animation-delay:.5s}
        .mb-box small{display:block;font-size:11px;margin-top:8px;letter-spacing:.1em;font-weight:700}
        .mb-box:disabled{opacity:.6}
        .mb-code{display:inline-block;background:#fbbf24;color:#7f1d1d;font-weight:800;border-radius:8px;padding:5px 14px;letter-spacing:.1em;font-size:15px}
        .mb-items{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
        @media(max-width:460px){.mb-items{grid-template-columns:repeat(2,1fr)}}
        .mb-item{background:#fff;color:#222;border-radius:12px;overflow:hidden;cursor:pointer;border:3px solid transparent;text-align:left;padding:0;font:inherit}
        .mb-item img{width:100%;height:70px;object-fit:cover;display:block}
        .mb-item div{padding:6px 7px;font-size:11px;line-height:1.3}
        .mb-item.sel{border-color:#fbbf24;box-shadow:0 0 0 2px #fbbf24}
        .mb-bar{height:9px;background:rgba(255,255,255,.28);border-radius:99px;margin:14px 0 6px;overflow:hidden}
        .mb-bar i{display:block;height:100%;background:#fbbf24;transition:width .3s}
        .mb-note{font-size:12px}
        .mb-cta{margin-top:12px;width:100%;border:0;border-radius:12px;padding:14px;font-size:16px;font-weight:800;background:#fbbf24;color:#7f1d1d;cursor:pointer}
        .mb-cta:disabled{opacity:.55;cursor:default}
        .mb-alt{background:none;border:0;color:#fff;font-size:13px;margin-top:10px;cursor:pointer;text-decoration:underline;opacity:.92}
        .mb-fine{font-size:10.5px;opacity:.75;margin-top:12px;line-height:1.45}
        .mb-float{position:fixed;left:14px;bottom:88px;z-index:8000;border:2px solid #fbbf24;background:#991b1b;color:#fff;border-radius:99px;padding:9px 14px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35)}
        @media(max-width:760px){.mb-float{bottom:158px}}
      `}</style>

      {!open && showButton && (
        <button className="mb-float" onClick={() => setOpen(true)} aria-label="Open the Mystery Box">
          🎁 {pct ? `${pct}% off — pick your canvas` : "Mystery Box"}
        </button>
      )}

      {open && (
        <div className="mb-overlay" role="dialog" aria-modal="true" aria-label="Mystery Box">
          <div className="mb-card">
            <button className="mb-x" onClick={close} aria-label="Close">✕</button>
            {step === 1 ? (
              <>
                <div className="mb-kicker">🎁 WELCOME TO iNEWTON 🎁</div>
                <div className="mb-title">Pick a Mystery Box!</div>
                <div className="mb-sub">Every box wins a discount — up to <b>20% OFF</b>. Tap one to open 👇</div>
                <div className="mb-boxes">
                  {[1, 2, 3].map((i) => (
                    <button key={i} className="mb-box" disabled={busy} onClick={() => openBox(i)}>
                      🎁<small>{busy && openedBox.current === i ? "OPENING…" : `BOX ${i}`}</small>
                    </button>
                  ))}
                </div>
                <button className="mb-alt" onClick={close}>No thanks, just shopping</button>
                <div className="mb-fine">
                  Every box wins: 70% of boxes hold 10% off, 25% hold 15% off, 5% hold 20% off.
                  One box per visitor. Discount applies automatically at checkout and is valid for 48 hours.
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 36 }}>🎉</div>
                <div className="mb-title">You won {pct}% OFF!</div>
                <span className="mb-code">MYSTERY{pct}</span>
                <div className="mb-sub" style={{ marginTop: 10 }}>
                  {token
                    ? "Your discount is saved and applies automatically at checkout. Now choose your canvas:"
                    : "Use code ART10 at checkout for your 10% off. Now choose your canvas:"}
                </div>
                <div className="mb-items">
                  {PICKS.map((p) => (
                    <button
                      key={p.sku}
                      className={`mb-item ${picked.includes(p.sku) ? "sel" : ""}`}
                      onClick={() => toggle(p.sku)}
                      aria-pressed={picked.includes(p.sku)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image} alt={p.title} loading="lazy" />
                      <div>
                        {picked.includes(p.sku) ? "✅ " : ""}{p.title}
                        <br />{p.size} in · <b>{money(p.price)}</b> <s>{money(p.compareAt)}</s>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="mb-bar">
                  <i style={{ width: `${Math.min(100, (combined / FREE_SHIPPING_AT) * 100)}%` }} />
                </div>
                <div className="mb-note">
                  {combined === 0
                    ? "🚚 Free shipping on orders over $75"
                    : toFree > 0
                      ? `Add ${money(toFree)} more for FREE shipping 🚚`
                      : "🎉 FREE shipping unlocked!"}
                </div>
                {error && <div className="mb-note" style={{ color: "#fecaca", marginTop: 8 }}>{error}</div>}
                <button className="mb-cta" disabled={picked.length === 0 || busy} onClick={checkout}>
                  {busy
                    ? "Going to checkout…"
                    : picked.length === 0
                      ? "Pick at least 1 canvas"
                      : `Checkout · ${money(total)} CAD (${pct}% applied)`}
                </button>
                <div>
                  <button className="mb-alt" onClick={keepShopping} disabled={picked.length === 0}>
                    Add to cart &amp; keep shopping
                  </button>
                  {" · "}
                  <a className="mb-alt" href="/shop" onClick={close} style={{ textDecoration: "underline" }}>
                    See all designs
                  </a>
                </div>
                <div className="mb-fine">
                  Canvas prints on wood gallery-wrapped frames, ready to hang. Prices in CAD.
                  Your {pct}% gift expires in 48 hours.
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
