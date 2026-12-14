"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ProfessionalMockup from "@/components/ProfessionalMockup";

export type Cushion = { handle: string; name: string; image: string; category: string; cutout?: string; mode?: "subject" | "fullbleed" };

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
  return (
    <div>
      <ProfessionalMockup
        artwork={cushion.image}
        printImage={cushion.cutout || cushion.image}
        cushionPrintImage={cushion.cutout}
        cushionMode={cushion.mode || "subject"}
        maskPrint={!cushion.cutout}
        name={cushion.name}
        cushionScale={size.inches === 18 ? 1 : 0.93}
      />
      <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: "#6f6a61", textAlign: "center" }}>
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
