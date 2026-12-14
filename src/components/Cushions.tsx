"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type Cushion = { handle: string; name: string; image: string; category: string };

export const CUSHION_SIZES = [
  { label: "16 × 16 in", inches: 16, price: 44.99 },
  { label: "18 × 18 in", inches: 18, price: 49.99 },
] as const;

export type CushionSize = (typeof CUSHION_SIZES)[number];

export function CushionMockup({
  cushion,
  size,
  large = false,
}: {
  cushion: Cushion;
  size: CushionSize;
  large?: boolean;
}) {
  const scale = size.inches === 18 ? 92 : 82;
  return (
    <div
      style={{
        position: "relative",
        background: "linear-gradient(180deg,#efe8da 0%,#f7f2e7 58%,#ddd2bf 58.2%,#e7dcc8 100%)",
        borderRadius: 14,
        padding: large ? "34px 18px 30px" : "22px 14px 20px",
        textAlign: "center",
        overflow: "hidden",
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 10,
          left: 10,
          background: "#b03a2e",
          color: "#fff",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: ".07em",
          borderRadius: 99,
          padding: "3px 9px",
          zIndex: 3,
        }}
      >
        COMING SOON
      </span>
      <div
        style={{
          position: "relative",
          width: large ? `min(${size.inches === 18 ? 430 : 382}px,${scale}vw)` : `${scale}%`,
          maxWidth: large ? undefined : 250,
          margin: "0 auto",
          aspectRatio: "1",
          borderRadius: "15%",
          overflow: "hidden",
          transform: "rotate(-1deg)",
          boxShadow: "0 20px 34px rgba(60,45,30,.34), inset 0 0 0 1px rgba(0,0,0,.14)",
          background: "#e8e2d4",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cushion.image}
          alt={`${cushion.name} cushion, ${size.label}`}
          loading="lazy"
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: "4.5%",
            borderRadius: "13%",
            border: "2px solid rgba(255,255,255,.55)",
            boxShadow: "inset 0 0 24px rgba(0,0,0,.20), 0 0 0 1px rgba(0,0,0,.10)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(circle at 50% 42%, rgba(255,255,255,.16), rgba(255,255,255,0) 48%, rgba(0,0,0,.16) 100%)",
            pointerEvents: "none",
          }}
        />
      </div>
      <div style={{ marginTop: 12, fontSize: 13, fontWeight: 700, color: "#6f6a61" }}>
        {size.label} · insert included
      </div>
    </div>
  );
}

export default function CushionGallery({ cushions }: { cushions: Cushion[] }) {
  const [size, setSize] = useState<CushionSize>(CUSHION_SIZES[1]);
  const [cat, setCat] = useState("All");
  const cats = useMemo(
    () => ["All", ...Array.from(new Set(cushions.map((c) => c.category)))],
    [cushions],
  );
  const shown = cat === "All" ? cushions : cushions.filter((c) => c.category === cat);

  return (
    <div>
      <div className="size-group">Preview size — only two sizes</div>
      <div className="size-row" style={{ marginTop: 8 }}>
        {CUSHION_SIZES.map((s) => (
          <button
            key={s.label}
            className={`size-btn${size.label === s.label ? " active" : ""}`}
            onClick={() => setSize(s)}
            aria-pressed={size.label === s.label}
          >
            <b>{s.label}</b>
            <span>${s.price.toFixed(2)} CAD</span>
          </button>
        ))}
      </div>
      <div className="size-row" style={{ marginTop: 14 }}>
        {cats.map((c) => (
          <button
            key={c}
            className={`size-btn${cat === c ? " active" : ""}`}
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
          >
            <b>{c}</b>
            <span>
              {c === "All" ? cushions.length : cushions.filter((x) => x.category === c).length} designs
            </span>
          </button>
        ))}
      </div>
      <div className="grid" style={{ marginTop: 22 }}>
        {shown.map((cushion) => (
          <Link
            key={cushion.handle}
            href={`/cushions/${cushion.handle}`}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <CushionMockup cushion={cushion} size={size} />
            <div style={{ padding: "10px 2px 0" }}>
              <b>{cushion.name} Cushion</b>
              <div style={{ fontSize: 13, color: "#6f6a61" }}>
                {size.label} · insert included · hidden zipper
              </div>
              <div>
                <span className="price">${size.price.toFixed(2)} CAD</span>{" "}
                <span style={{ color: "#b03a2e", fontWeight: 700, fontSize: 13 }}>Coming soon</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
