"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ProfessionalMockup from "@/components/ProfessionalMockup";

export type Tee = { handle: string; name: string; image: string; category: string; artwork?: string };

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
    <ProfessionalMockup
      artwork={tee.artwork || tee.image}
      printImage={tee.image}
      cushionPrintImage={tee.image}
      cushionMode="subject"
      name={tee.name}
      shirtColorHex={colorHex}
    />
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
                {color.name} · XS–3XL · logo + size inside neck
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
