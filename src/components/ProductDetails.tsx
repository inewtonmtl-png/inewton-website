"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { type Product } from "@/lib/catalog";
import { useCurrency } from "@/lib/currency";
import WallPreview from "@/components/WallPreview";
import ProductReviews from "@/components/ProductReviews";

const GROUP_LABEL: Record<string, string> = {
  square: "Square",
  horizontal: "Horizontal",
  vertical: "Vertical",
};

function deliveryEstimate(): string {
  const fmt = (d: Date) => d.toLocaleDateString("en-CA", { month: "short", day: "numeric" });
  const from = new Date(Date.now() + 8 * 86400000);
  const to = new Date(Date.now() + 13 * 86400000);
  return `${fmt(from)} – ${fmt(to)}`;
}

export default function ProductDetails({ product }: { product: Product }) {
  const { add, items } = useCart();
  const { fmt, currency } = useCurrency();
  const [wallOpen, setWallOpen] = useState(false);
  const [framePreview, setFramePreview] = useState<"none" | "black" | "white" | "gold">("none");
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<string | null>(null);
  useEffect(() => { setEstimate(deliveryEstimate()); }, []);
  const [imgIdx, setImgIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const groups = useMemo(() => {
    const order = ["square", "horizontal", "vertical"] as const;
    return order
      .map((o) => ({ orientation: o, variants: product.variants.filter((v) => v.orientation === o) }))
      .filter((g) => g.variants.length > 0);
  }, [product]);

  const allVariants = product.variants;
  const [selectedSku, setSelectedSku] = useState<string>(() => {
    const cheapest = [...allVariants].sort((a, b) => a.price - b.price)[0];
    return cheapest?.sku ?? "";
  });
  const selected = allVariants.find((v) => v.sku === selectedSku) ?? allVariants[0];
  const images = product.images ?? [];
  const mainImage = images[Math.min(imgIdx, Math.max(0, images.length - 1))];

  if (!selected) {
    return (
      <div className="product-page container">
        <div>
          <h1 style={{ fontSize: 34, lineHeight: 1.2 }}>{product.title}</h1>
          <p style={{ color: "#6f6a61" }}>This design is currently unavailable.</p>
        </div>
      </div>
    );
  }

  const handleAdd = () => {
    add(
      {
        handle: product.handle,
        title: product.title,
        image: product.images[0]?.url ?? "/favicon.svg",
        size: `${selected.size} in`,
        sku: selected.sku,
        price: selected.price,
        compareAt: selected.compareAt,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const handleBuyNow = async () => {
    if (buying) return;
    setBuying(true);
    setBuyError(null);
    handleAdd();
    const merged = new Map<string, number>();
    for (const i of items) merged.set(i.sku, (merged.get(i.sku) ?? 0) + i.qty);
    merged.set(selected.sku, (merged.get(selected.sku) ?? 0) + qty);
    let mysteryToken: string | null = null;
    try {
      const saved = JSON.parse(localStorage.getItem("inewton-mystery-v1") || "null");
      if (saved?.status === "won" && saved.token && saved.exp > Date.now()) mysteryToken = saved.token;
    } catch {}
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [...merged].map(([sku, q]) => ({ sku, qty: q })), mysteryToken }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Checkout failed. Please try again.");
      window.location.href = data.url;
    } catch (e) {
      setBuyError(e instanceof Error ? e.message : "Checkout failed. Please try again.");
      setBuying(false);
    }
  };

  return (
    <div className="product-page container">
      <div>
        <div className="gallery-main">
          {mainImage ? (
            <Image
              src={mainImage.url}
              alt={product.title}
              width={1200}
              height={900}
              priority
              style={{ width: "100%", height: "auto" }}
            />
          ) : (
            <div
              style={{
                aspectRatio: "4 / 3",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#111111",
                color: "#C9A86A",
                fontFamily: "Georgia, serif",
                fontSize: 64,
                fontWeight: 700,
              }}
            >
              iN
            </div>
          )}
        </div>
        {images.length > 0 && (
        <div className="thumbs">
          {images.map((im, i) => (
            <button key={im.url} className={i === imgIdx ? "active" : ""} onClick={() => setImgIdx(i)} aria-label={`View image ${i + 1}`}>
              <Image src={im.url} alt={`${product.title} — view ${i + 1}`} width={152} height={112} loading="lazy" />
            </button>
          ))}
        </div>
        )}
      </div>
      <div>
        <p style={{ margin: "0 0 6px", color: "#6f6a61", fontSize: 13, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {product.category} · Canvas wall art
        </p>
        <h1 style={{ fontSize: 34, lineHeight: 1.2, margin: "0 0 10px" }}>{product.title}</h1>
        <p style={{ margin: "0 0 4px" }}>
          <span className="price" style={{ fontSize: 24 }}>{fmt(selected.price)}</span>
          {selected.compareAt ? <span className="compare" style={{ fontSize: 16 }}>{fmt(selected.compareAt)}</span> : null}
          <span className="from"> {currency}{currency === "USD" ? " (approx., checkout in CAD)" : ""}</span>
        </p>
        <p style={{ margin: "0 0 4px", fontSize: 14 }}>
          <span className="badge-art10">ART10</span> — 10% off at checkout with code ART10
        </p>
        <div style={{ display: "flex", gap: "6px 14px", flexWrap: "wrap", fontSize: 13, margin: "10px 0 2px", color: "#3d382f" }}>
          <span>🇨🇦 Made in Montreal</span>
          <span>🚚 {estimate ? <>Estimated delivery <b>{estimate}</b></> : "Fast shipping"}</span>
          <span>↩️ 30-day returns</span>
          <span>🔒 Secure Stripe checkout</span>
          <span>🖼️ Ready to hang</span>
        </div>
        <p style={{ color: "#6f6a61" }}>{product.description}</p>

        {groups.map((g) => (
          <div key={g.orientation}>
            <div className="size-group">{GROUP_LABEL[g.orientation]} sizes</div>
            <div className="size-row">
              {g.variants.map((v) => (
                <button
                  key={v.sku}
                  className={`size-btn${v.sku === selectedSku ? " active" : ""}`}
                  onClick={() => setSelectedSku(v.sku)}
                >
                  <b>{v.size} in</b>
                  <span>{fmt(v.price)}{v.compareAt ? ` (was ${fmt(v.compareAt)})` : ""}</span>
                </button>
              ))}
            </div>
          </div>
        ))}


        <div style={{ marginTop: 22 }}>
          <div className="size-group">
            Floating frame{" "}
            <span style={{ background: "#b03a2e", color: "#fff", fontSize: 10, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "2px 8px", verticalAlign: "middle" }}>
              COMING SOON
            </span>
          </div>
          <div style={{ display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div
              aria-hidden
              style={{
                lineHeight: 0, transition: "all .25s",
                padding: framePreview === "none" ? 0 : 7,
                background:
                  framePreview === "black" ? "#111" :
                  framePreview === "white" ? "#fafafa" :
                  framePreview === "gold" ? "linear-gradient(135deg,#a87f2d,#e8c877 45%,#a87f2d)" : "transparent",
                boxShadow: "0 10px 24px rgba(0,0,0,.28)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.images[1]?.url ?? product.images[0]?.url ?? "/favicon.svg"}
                alt=""
                style={{
                  // Preview box matches the selected size's orientation exactly,
                  // so the artwork is never cropped or stretched inside the frame.
                  width: selected.orientation === "horizontal" ? 176 : selected.orientation === "square" ? 132 : 104,
                  aspectRatio: (() => {
                    const m = selected.size.match(/(\d+)\s*x\s*(\d+)/i);
                    return m ? `${m[1]} / ${m[2]}` : selected.orientation === "horizontal" ? "20 / 12" : selected.orientation === "square" ? "1 / 1" : "12 / 20";
                  })(),
                  objectFit: "cover",
                  display: "block",
                  boxShadow: framePreview === "none" ? "none" : "0 0 0 2px rgba(0,0,0,.35)",
                }}
              />
            </div>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div className="size-row" style={{ marginTop: 0 }}>
                {([
                  ["none", "No frame", "Gallery-wrapped"],
                  ["black", "⬛ Black floater", "Coming soon"],
                  ["white", "⬜ White floater", "Coming soon"],
                  ["gold", "🟨 Gold floater", "Coming soon"],
                ] as const).map(([key, label, sub]) => (
                  <button
                    key={key}
                    className={`size-btn${framePreview === key ? " active" : ""}`}
                    onClick={() => setFramePreview(key)}
                    aria-pressed={framePreview === key}
                  >
                    <b>{label}</b>
                    <span>{sub}</span>
                  </button>
                ))}
              </div>
              <p style={{ fontSize: 13, color: "#6f6a61", margin: "10px 0 0" }}>
                {framePreview === "none"
                  ? "Your canvas arrives gallery-wrapped and ready to hang. Floating frames are on the way — tap one to preview it on the artwork."
                  : `Preview only: the ${framePreview} floating frame is coming soon and can't be ordered yet. Your order today is the gallery-wrapped canvas, ready to hang.`}
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, marginTop: 24, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ fontSize: 14 }}>
            Qty{" "}
            <select value={qty} onChange={(e) => setQty(Number(e.target.value))} style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid var(--line)", background: "#fff" }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <button className="btn btn-gold" onClick={handleAdd}>
            {added ? "Added to cart ✓" : "Add to cart"}
          </button>
          <button className="btn btn-outline" onClick={handleBuyNow} disabled={buying}>
            {buying ? "Going to checkout…" : "Buy it now"}
          </button>
          {added && (
            <Link href="/cart" className="btn btn-outline">View cart →</Link>
          )}
        </div>
        {buyError && <p style={{ color: "#a33", fontSize: 14 }}>{buyError}</p>}
        <button
          onClick={() => setWallOpen(true)}
          style={{
            marginTop: 14, width: "100%", padding: "13px", borderRadius: 12, cursor: "pointer",
            border: "2px solid var(--gold, #c9a86a)", background: "#fffdf4", fontSize: 15, fontWeight: 700,
          }}
        >
          🖼️ Preview on your wall — see it true-to-size
        </button>
        <p style={{ fontSize: 13, color: "#6f6a61", marginTop: 12 }}>
          SKU: {selected.sku} · Size: {selected.size} in
        </p>

        <div className="note">
          <b>Shipping:</b> free on orders $75+, otherwise $9.99. Shipping only, no local pickup.
          Based in Montreal, Canada. Canvas print on a wood gallery-wrapped frame, ready to hang.
          {estimate && <> Order today for estimated delivery <b>{estimate}</b>.</>}
        </div>
      </div>

      <ProductReviews handle={product.handle} title={product.title} />

      <style>{`
        .pd-sticky{display:none}
        @media(max-width:760px){
          .pd-sticky{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:7000;gap:12px;align-items:center;
            padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:rgba(255,253,248,.97);
            border-top:1px solid var(--line);box-shadow:0 -6px 24px rgba(0,0,0,.12)}
          .product-page{padding-bottom:86px}
        }
      `}</style>
      <div className="pd-sticky">
        <div style={{ lineHeight: 1.2 }}>
          <div style={{ fontWeight: 800, fontSize: 18 }}>{fmt(selected.price)} <span style={{ fontSize: 12, fontWeight: 600 }}>{currency}</span></div>
          <div style={{ fontSize: 12, color: "#6f6a61" }}>{selected.size} in · ready to hang</div>
        </div>
        <button className="btn btn-gold" style={{ flex: 1 }} onClick={handleAdd}>
          {added ? "Added ✓" : "Add to cart"}
        </button>
      </div>

      {wallOpen && (
        <WallPreview
          title={product.title}
          image={product.images[1]?.url ?? product.images[0]?.url ?? "/favicon.svg"}
          variants={allVariants}
          selectedSku={selectedSku}
          onSelectSize={setSelectedSku}
          onAdd={handleAdd}
          onClose={() => setWallOpen(false)}
        />
      )}
    </div>
  );
}
