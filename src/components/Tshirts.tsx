"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type Tee = { handle: string; name: string; image: string; category: string };

export const TEE_COLORS = [
  { name: "Black", hex: "#161616" },
  { name: "White", hex: "#f7f7f7" },
  { name: "Navy", hex: "#1d2a4a" },
  { name: "Heather Grey", hex: "#9a9da2" },
  { name: "Maroon", hex: "#5e1f24" },
] as const;

export const TEE_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;

export function TeeMockup({
  tee,
  colorHex,
  large = false,
}: {
  tee: Tee;
  colorHex: string;
  large?: boolean;
}) {
  return (
    <div
      style={{
        position: "relative",
        background: "linear-gradient(180deg,#f0e9da,#f7f2e7)",
        borderRadius: 14,
        padding: large ? "26px 10px 14px" : "16px 8px 8px",
        textAlign: "center",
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
          zIndex: 2,
        }}
      >
        COMING SOON
      </span>
      <div style={{ position: "relative", display: "inline-block", width: large ? "min(340px,84vw)" : "100%", maxWidth: large ? undefined : 230 }}>
        <svg viewBox="0 0 200 200" style={{ width: "100%", height: "auto", display: "block", filter: "drop-shadow(0 14px 22px rgba(0,0,0,.3))" }} aria-hidden>
          <path
            d="M70 18 L40 30 L14 66 L44 80 L44 182 L156 182 L156 80 L186 66 L160 30 L130 18 Q100 36 70 18 Z"
            fill={colorHex}
            stroke="rgba(0,0,0,.25)"
            strokeWidth="2"
          />
          <path d="M70 18 Q100 36 130 18 Q100 28 70 18" fill="rgba(0,0,0,.18)" />
        </svg>
        {/* Artwork printed center chest — artwork only, true portrait ratio */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={tee.image}
          alt={`${tee.name} artwork on T-shirt`}
          loading="lazy"
          style={{
            position: "absolute",
            left: "50%",
            top: "30%",
            transform: "translateX(-50%)",
            width: "44%",
            aspectRatio: "12 / 20",
            objectFit: "cover",
            borderRadius: 3,
            boxShadow: "0 2px 8px rgba(0,0,0,.25)",
          }}
        />
        {/* iNewton logo, small, on the left chest (wearer's left) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt=""
          style={{
            position: "absolute",
            right: "24%",
            top: "19%",
            width: "11%",
            borderRadius: "50%",
            background: "rgba(255,255,255,.92)",
            padding: 1,
          }}
        />
      </div>
    </div>
  );
}

export default function TshirtGallery({ tees }: { tees: Tee[] }) {
  const [color, setColor] = useState<(typeof TEE_COLORS)[number]>(TEE_COLORS[0]);
  const [cat, setCat] = useState("All");
  const cats = useMemo(() => ["All", ...Array.from(new Set(tees.map((t) => t.category)))], [tees]);
  const shown = cat === "All" ? tees : tees.filter((t) => t.category === cat);

  return (
    <div>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", margin: "18px 0 6px" }}>
        <b style={{ fontSize: 14 }}>Preview color:</b>
        {TEE_COLORS.map((c) => (
          <button
            key={c.name}
            onClick={() => setColor(c)}
            aria-pressed={color.name === c.name}
            title={c.name}
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: c.hex,
              border: color.name === c.name ? "3px solid #c9a86a" : "1.5px solid #d8d2c4",
              cursor: "pointer",
            }}
          />
        ))}
        <span style={{ fontSize: 14, color: "#6f6a61" }}>{color.name}</span>
      </div>
      <div className="size-row" style={{ marginTop: 10 }}>
        {cats.map((c) => (
          <button key={c} className={`size-btn${cat === c ? " active" : ""}`} onClick={() => setCat(c)}>
            <b>{c}</b>
            <span>{c === "All" ? tees.length : tees.filter((t) => t.category === c).length} designs</span>
          </button>
        ))}
      </div>
      <div className="grid" style={{ marginTop: 22 }}>
        {shown.map((tee) => (
          <Link key={tee.handle} href={`/tshirts/${tee.handle}`} style={{ textDecoration: "none", color: "inherit" }}>
            <TeeMockup tee={tee} colorHex={color.hex} />
            <div style={{ padding: "10px 2px 0" }}>
              <b>{tee.name} T-Shirt</b>
              <div style={{ fontSize: 13, color: "#6f6a61" }}>
                {color.name} · XS–3XL · iNewton logo on left chest
              </div>
              <div>
                <span className="from">From </span>
                <span className="price">$34.99 CAD</span>{" "}
                <span style={{ color: "#b03a2e", fontWeight: 700, fontSize: 13 }}>Coming soon</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
