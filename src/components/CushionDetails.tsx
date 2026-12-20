"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CUSHION_SIZES,
  CushionMockup,
  type Cushion,
  type CushionSize,
} from "@/components/Cushions";

export default function CushionDetails({ cushion }: { cushion: Cushion }) {
  const [size, setSize] = useState<CushionSize>(CUSHION_SIZES[1]);

  return (
    <div className="product-page container">
      <div>
        <CushionMockup cushion={cushion} size={size} large />
      </div>
      <div>
        <span
          style={{
            background: "#b03a2e",
            color: "#fff",
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: ".08em",
            borderRadius: 99,
            padding: "4px 12px",
          }}
        >
          COMING SOON
        </span>
        <h1 style={{ fontSize: 34, lineHeight: 1.2, marginTop: 12 }}>{cushion.name} Cushion</h1>
        <p style={{ color: "#6f6a61" }}>
          {cushion.category} artwork printed on a soft square cushion for your sofa or bed.
          Insert included, with a hidden zipper so the cover comes off for cleaning.
        </p>
        <div style={{ fontSize: 26, fontWeight: 800 }}>
          ${size.price.toFixed(2)} CAD{" "}
          <span style={{ fontSize: 14, color: "#b03a2e", fontWeight: 700 }}>Coming soon</span>
        </div>

        <div className="size-group" style={{ marginTop: 22 }}>
          Size — {size.label}
        </div>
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

        <div className="note">
          <b>Only two sizes:</b> 16 × 16 in and 18 × 18 in. Both include the insert.
          Two cushions together reach $75+ for free shipping when ordering opens.
        </div>

        <p style={{ fontSize: 14, color: "#6f6a61", marginTop: 18 }}>
          Preview only: cushions launch soon and can&apos;t be ordered yet. Love this design
          today? It&apos;s available now as a{" "}
          <Link href={`/products/${cushion.handle}`}>gallery-wrapped canvas</Link>.
        </p>
        <div style={{ display: "flex", gap: 12, marginTop: 16, flexWrap: "wrap" }}>
          <Link href="/cushions" className="btn btn-outline">
            ← All 50 cushion designs
          </Link>
          <Link href={`/products/${cushion.handle}`} className="btn btn-gold">
            Shop this art on canvas
          </Link>
        </div>
      </div>
    </div>
  );
}
