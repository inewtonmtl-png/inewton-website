"use client";

import { useState } from "react";
import Link from "next/link";
import { TEE_COLORS, TEE_SIZES, TeeMockup, type Tee } from "@/components/Tshirts";
import SizeChart from "@/components/SizeChart";

export default function TshirtDetails({ tee }: { tee: Tee }) {
  const [color, setColor] = useState<(typeof TEE_COLORS)[number]>(TEE_COLORS[0]);
  const [size, setSize] = useState<(typeof TEE_SIZES)[number]>("M");
  const price = size === "2XL" || size === "3XL" ? 37.99 : 34.99;

  return (
    <div className="product-page container">
      <div>
        <TeeMockup tee={tee} colorHex={color.hex} large />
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
        <h1 style={{ fontSize: 34, lineHeight: 1.2, marginTop: 12 }}>{tee.name} T-Shirt</h1>
        <p style={{ color: "#6f6a61" }}>
          {tee.category} subject cut out and printed center chest — no background, no rectangle.
          iNewton logo and size printed inside the neck, like a real brand label. Premium unisex fit.
        </p>
        <div style={{ fontSize: 26, fontWeight: 800 }}>
          ${price.toFixed(2)} CAD{" "}
          <span style={{ fontSize: 14, color: "#b03a2e", fontWeight: 700 }}>Coming soon</span>
        </div>

        <div className="size-group" style={{ marginTop: 22 }}>
          Color — {color.name}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          {TEE_COLORS.map((c) => (
            <button
              key={c.name}
              onClick={() => setColor(c)}
              aria-pressed={color.name === c.name}
              title={c.name}
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                background: c.hex,
                border: color.name === c.name ? "3px solid #c9a86a" : "1.5px solid #d8d2c4",
                cursor: "pointer",
              }}
            />
          ))}
        </div>

        <div className="size-group" style={{ marginTop: 20 }}>
          Size
        </div>
        <div className="size-row" style={{ marginTop: 8 }}>
          {TEE_SIZES.map((s) => (
            <button
              key={s}
              className={`size-btn${size === s ? " active" : ""}`}
              onClick={() => setSize(s)}
              aria-pressed={size === s}
            >
              <b>{s}</b>
              <span>{s === "2XL" || s === "3XL" ? "$37.99" : "$34.99"}</span>
            </button>
          ))}
        </div>


        <div style={{ marginTop: 22, border: "1px solid var(--line)", borderRadius: 14, padding: 16, background: color.hex, color: color.name === "White" || color.name === "Heather Grey" ? "#222" : "#fff", textAlign: "center", maxWidth: 340 }}>
          <div style={{ fontSize: 11, letterSpacing: ".08em", opacity: 0.75, fontWeight: 700 }}>INSIDE NECK PRINT</div>
          <div style={{ fontWeight: 800, fontSize: 20, marginTop: 6 }}>◌ iNewton</div>
          <div style={{ fontWeight: 800, fontSize: 18 }}>{size}</div>
        </div>

        <SizeChart highlight={size} />
        <p style={{ fontSize: 14, color: "#6f6a61", marginTop: 18 }}>
          Preview only: T-shirts launch soon and can&apos;t be ordered yet. Love this design today?
          It&apos;s available now as a{" "}
          <Link href={`/products/${tee.handle}`}>gallery-wrapped canvas</Link>.
        </p>
        <div style={{ display: "flex", gap: 12, marginTop: 16, flexWrap: "wrap" }}>
          <Link href="/tshirts" className="btn btn-outline">
            ← All 100 T-shirt designs
          </Link>
          <Link href={`/products/${tee.handle}`} className="btn btn-gold">
            Shop this art on canvas
          </Link>
        </div>
      </div>
    </div>
  );
}
