"use client";

import { useRef, useState } from "react";
import type { Variant } from "@/lib/catalog";
import { useCurrency } from "@/lib/currency";

/**
 * "Preview on your wall": the customer uploads a photo of their wall
 * (or uses the sample room), picks a size, and drags the artwork around
 * at true-to-size scale against a settable wall width.
 */

type Props = {
  title: string;
  image: string;
  variants: Variant[];
  selectedSku: string;
  onSelectSize: (sku: string) => void;
  onAdd: () => void;
  onClose: () => void;
};

function parseSize(size: string): { w: number; h: number } {
  const [w, h] = size.split("x").map(Number);
  return { w: w || 20, h: h || 12 };
}

export default function WallPreview({ title, image, variants, selectedSku, onSelectSize, onAdd, onClose }: Props) {
  const { fmt, currency } = useCurrency();
  const [wallPhoto, setWallPhoto] = useState<string | null>(null);
  const [wallFt, setWallFt] = useState(12);
  const [scale, setScale] = useState(100);
  const [pos, setPos] = useState({ x: 50, y: 38 }); // % of stage
  const [frame, setFrame] = useState<"none" | "black" | "white" | "gold">("none");
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);

  const selected = variants.find((v) => v.sku === selectedSku) ?? variants[0];
  const { w, h } = parseSize(selected.size);
  const widthPct = Math.min(92, ((w / (wallFt * 12)) * 100 * scale) / 100);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setWallPhoto(url);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    dragRef.current = {
      dx: e.clientX - rect.left - (pos.x / 100) * rect.width,
      dy: e.clientY - rect.top - (pos.y / 100) * rect.height,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const stage = stageRef.current;
    if (!stage || !dragRef.current) return;
    const rect = stage.getBoundingClientRect();
    const x = ((e.clientX - rect.left - dragRef.current.dx) / rect.width) * 100;
    const y = ((e.clientY - rect.top - dragRef.current.dy) / rect.height) * 100;
    setPos({
      x: Math.max(4, Math.min(96, x)),
      y: Math.max(4, Math.min(92, y)),
    });
  };
  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Preview on your wall"
      style={{
        position: "fixed", inset: 0, background: "rgba(20,14,8,.66)", zIndex: 9000,
        display: "flex", alignItems: "center", justifyContent: "center", padding: 12,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 640, maxHeight: "94vh", overflowY: "auto",
          background: "#fffdf8", borderRadius: 18, padding: "16px 16px 14px",
          boxShadow: "0 24px 60px rgba(0,0,0,.4)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 10 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18 }}>🖼️ Preview on your wall</div>
            <div style={{ fontSize: 13, color: "#6f6a61" }}>{title} — drag the artwork to position it</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: 0, fontSize: 22, cursor: "pointer", lineHeight: 1 }}>✕</button>
        </div>

        <div
          ref={stageRef}
          style={{
            position: "relative", marginTop: 12, borderRadius: 12, overflow: "hidden",
            aspectRatio: "4 / 3", touchAction: "none", userSelect: "none",
            background: wallPhoto
              ? `url(${wallPhoto}) center / cover no-repeat`
              : "linear-gradient(180deg,#e8e0d0 0%,#efe7d8 72%,#c9b18c 72.2%,#b89a6e 100%)",
          }}
        >
          {!wallPhoto && (
            <>
              <div style={{ position: "absolute", bottom: "4%", left: "50%", transform: "translateX(-50%)", fontSize: 92, lineHeight: 1 }}>🛋️</div>
              <div style={{ position: "absolute", bottom: "6%", left: "6%", fontSize: 44 }}>🪴</div>
              <div style={{ position: "absolute", bottom: "6%", right: "6%", fontSize: 40 }}>💡</div>
            </>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={title}
            draggable={false}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            style={{
              position: "absolute",
              left: `${pos.x}%`, top: `${pos.y}%`,
              transform: "translate(-50%,-50%)",
              width: `${widthPct}%`,
              aspectRatio: `${w} / ${h}`,
              objectFit: "cover",
              cursor: "grab",
              boxShadow: "0 10px 28px rgba(0,0,0,.45)",
              border: frame === "none" ? "3px solid #fff" : "none",
              padding: frame === "none" ? 0 : 8,
              background:
                frame === "black" ? "#111" :
                frame === "white" ? "#fafafa" :
                frame === "gold" ? "linear-gradient(135deg,#a87f2d,#e8c877 45%,#a87f2d)" : "transparent",
              boxSizing: "border-box",
            }}
          />
          <div style={{
            position: "absolute", left: 10, bottom: 10, background: "rgba(0,0,0,.62)", color: "#fff",
            fontSize: 12, borderRadius: 8, padding: "4px 9px",
          }}>
            {selected.size} in · wall {wallFt} ft wide
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          <label className="btn btn-outline" style={{ cursor: "pointer", fontSize: 14 }}>
            📷 Use my wall photo
            <input type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          {wallPhoto && (
            <button className="btn btn-outline" style={{ fontSize: 14 }} onClick={() => setWallPhoto(null)}>
              Sample room
            </button>
          )}
          <label style={{ fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}>
            Wall width
            <select value={wallFt} onChange={(e) => setWallFt(Number(e.target.value))} style={{ padding: "9px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "#fff" }}>
              {[8, 10, 12, 15].map((ft) => (
                <option key={ft} value={ft}>{ft} ft</option>
              ))}
            </select>
          </label>
        </div>

        <div className="size-row" style={{ marginTop: 12 }}>
          {variants.map((v) => (
            <button
              key={v.sku}
              className={`size-btn${v.sku === selectedSku ? " active" : ""}`}
              onClick={() => onSelectSize(v.sku)}
            >
              <b>{v.size} in</b>
              <span>{fmt(v.price)}</span>
            </button>
          ))}
        </div>


        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
            Floating frame{" "}
            <span style={{ background: "#b03a2e", color: "#fff", fontSize: 10, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "2px 8px" }}>
              COMING SOON
            </span>
          </div>
          <div className="size-row" style={{ marginTop: 0 }}>
            {([
              ["none", "No frame"],
              ["black", "⬛ Black"],
              ["white", "⬜ White"],
              ["gold", "🟨 Gold"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                className={`size-btn${frame === key ? " active" : ""}`}
                onClick={() => setFrame(key)}
                aria-pressed={frame === key}
              >
                <b>{label}</b>
                <span>{key === "none" ? "Gallery-wrapped" : "Preview only"}</span>
              </button>
            ))}
          </div>
        </div>

        <label style={{ display: "block", fontSize: 13, color: "#6f6a61", marginTop: 10 }}>
          Fine adjust
          <input
            type="range" min={60} max={140} value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            style={{ width: "100%" }}
          />
        </label>

        <button
          className="btn btn-gold"
          style={{ width: "100%", marginTop: 8, fontSize: 16 }}
          onClick={() => { onAdd(); onClose(); }}
        >
          Add {selected.size} in to cart — {fmt(selected.price)} {currency}
        </button>
        <div style={{ fontSize: 11.5, color: "#6f6a61", textAlign: "center", marginTop: 8 }}>
          Shown true-to-size for a {wallFt} ft wall. Your photo stays on your device — it is never uploaded.
        </div>
      </div>
    </div>
  );
}
