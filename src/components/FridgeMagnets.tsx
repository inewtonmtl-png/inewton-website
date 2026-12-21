"use client";

import { useMemo, useRef, useState } from "react";

/* iNewton Fridge Magnets — COMING SOON preview customizer.
   Preview only: nothing here can be ordered, and an uploaded photo is shown
   from a browser object URL on the visitor's own device — it is never sent
   to iNewton or any server. */

const SIZES = [
  { id: "2x2", label: "2 × 2 in", w: 240, h: 240, prices: { 3: 19.99, 6: 27.99, 9: 34.99, 12: 42.99 } },
  { id: "3x3", label: "3 × 3 in", w: 300, h: 300, prices: { 3: 24.99, 6: 34.99, 9: 44.99, 12: 54.99 } },
  { id: "4x6", label: "4 × 6 in", w: 260, h: 390, prices: { 3: 29.99, 6: 44.99, 9: 59.99, 12: 74.99 } },
] as const;
type SizeId = (typeof SIZES)[number]["id"];
const PACKS = [3, 6, 9, 12] as const;
type Pack = (typeof PACKS)[number];

/* Artwork presets verified against site product data (same as phone covers). */
const PRESETS = [
  { name: "Red Fox Portrait", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN100_front.jpg?v=1791677914" },
  { name: "Starry Night Sky", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN123_front.jpg?v=1791095895" },
  { name: "Peacock", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN220_front.jpg?v=1791121625" },
  { name: "Moon over Water", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN216_front.jpg?v=1791132061" },
];

const btn = (active: boolean): React.CSSProperties => ({
  border: active ? "2px solid #b03a2e" : "1px solid var(--line)",
  background: active ? "#fdf1ef" : "#fff", color: "inherit", borderRadius: 12,
  padding: "9px 14px", fontWeight: 700, cursor: "pointer", fontSize: 14,
});

export default function FridgeMagnetCustomizer() {
  const [sizeId, setSizeId] = useState<SizeId>("2x2");
  const [pack, setPack] = useState<Pack>(6);
  const [finish, setFinish] = useState<"Gloss" | "Matte">("Gloss");
  const [preset, setPreset] = useState(PRESETS[0]);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const size = SIZES.find((s) => s.id === sizeId)!;
  const price = size.prices[pack];
  const artSrc = uploadUrl ?? preset.img;
  const designName = uploadUrl ? "Your uploaded photo" : preset.name;

  const interestHref = useMemo(() => {
    const subject = encodeURIComponent(`Fridge magnet interest — ${size.label}, pack of ${pack}`);
    const body = encodeURIComponent(
      `Hi iNewton,\n\nPlease let me know when fridge magnets launch.\n\nSize: ${size.label}\nPack: ${pack} magnets ($${price.toFixed(2)} CAD)\nFinish: ${finish}\nDesign: ${designName}\n`,
    );
    return `mailto:inewton.mtl@gmail.com?subject=${subject}&body=${body}`;
  }, [size.label, pack, price, finish, designName]);

  function onUpload(file: File | undefined) {
    if (!file) return;
    if (uploadUrl) URL.revokeObjectURL(uploadUrl);
    setUploadUrl(URL.createObjectURL(file)); // stays on this device only
    setZoom(1); setPos({ x: 0, y: 0 });
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 28, alignItems: "start", marginTop: 8 }}>
      {/* Preview on a fridge-door panel */}
      <div style={{ textAlign: "center", background: "linear-gradient(160deg,#f6f1e7,#e9e2d2)", border: "1px solid var(--line)", borderRadius: 20, padding: "30px 16px 22px" }}>
        <div
          style={{
            position: "relative", margin: "0 auto", maxWidth: 380, borderRadius: 18, padding: "34px 12px 30px",
            background: "linear-gradient(100deg,#c9ced4 0%,#e8ebee 28%,#b9bfc7 55%,#dde1e6 80%,#c2c8cf 100%)",
            boxShadow: "inset 0 0 0 1px rgba(90,100,112,.35), inset 0 2px 14px rgba(255,255,255,.7), 0 18px 36px rgba(30,25,15,.22)",
          }}
        >
          <div
            role="img"
            aria-label={`Preview of ${designName} fridge magnet, ${size.label}, pack of ${pack}, ${finish} finish, on a fridge door`}
            onPointerDown={(e) => { drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
            onPointerMove={(e) => { if (drag.current) setPos({ x: drag.current.x + e.clientX - drag.current.px, y: drag.current.y + e.clientY - drag.current.py }); }}
            onPointerUp={() => { drag.current = null; }}
            style={{
              position: "relative", width: size.w, height: size.h, maxWidth: "86%", margin: "0 auto",
              borderRadius: 14, overflow: "hidden", cursor: "grab", touchAction: "none",
              background: "#e6dfd0",
              boxShadow: "0 10px 22px rgba(20,24,30,.38), 0 2px 5px rgba(20,24,30,.3), inset 0 0 0 1px rgba(0,0,0,.14)",
              transition: "width .25s ease, height .25s ease",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artSrc} alt="" draggable={false}
              style={{
                position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
                backgroundColor: "#e6dfd0",
                transform: `translate(${pos.x}px,${pos.y}px) scale(${zoom})`,
                filter: finish === "Matte" ? "saturate(.9) contrast(.97)" : "saturate(1.05)",
                pointerEvents: "none",
              }}
            />
            {/* Protective gloss laminate sheen — kept subtle so artwork stays fully visible */}
            <div style={{ position: "absolute", inset: 0, zIndex: 2, pointerEvents: "none",
              background: finish === "Gloss"
                ? "linear-gradient(115deg, rgba(255,255,255,.16) 0%, rgba(255,255,255,.04) 34%, rgba(255,255,255,0) 55%)"
                : "linear-gradient(115deg, rgba(255,255,255,.06) 0%, rgba(255,255,255,0) 45%)" }} />
            <span style={{ position: "absolute", zIndex: 3, right: 10, bottom: 10, background: "#b03a2e", color: "#fff", fontSize: 10, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "3px 10px" }}>
              COMING SOON
            </span>
          </div>
          <div style={{ marginTop: 14, fontSize: 12, fontWeight: 700, color: "#5a646f", letterSpacing: ".04em" }}>
            ON YOUR FRIDGE DOOR
          </div>
        </div>
        <div style={{ fontWeight: 800, marginTop: 18, fontSize: 17 }}>{size.label} · Pack of {pack}</div>
        <div style={{ fontSize: 13, color: "#6f6a61" }}>
          {finish} finish · {designName} · rounded corners
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, marginTop: 6 }}>${price.toFixed(2)} CAD</div>
        <div style={{ fontSize: 12, color: "#6f6a61" }}>Preview only — not orderable yet. Drag the artwork to position it.</div>
      </div>

      {/* Controls */}
      <div style={{ display: "grid", gap: 20 }}>
        <div>
          <h3 style={{ margin: "0 0 8px" }}>1. Magnet size</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {SIZES.map((s) => (
              <button key={s.id} style={btn(sizeId === s.id)} aria-pressed={sizeId === s.id} onClick={() => setSizeId(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px" }}>2. Pack</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {PACKS.map((p) => (
              <button key={p} aria-pressed={pack === p} onClick={() => setPack(p)}
                style={{ ...btn(pack === p), textAlign: "left" }}>
                Pack of {p} — ${size.prices[p].toFixed(2)} CAD
                <span style={{ display: "block", fontWeight: 500, fontSize: 12, color: "#6f6a61" }}>
                  ${(size.prices[p] / p).toFixed(2)} per magnet · {size.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px" }}>3. Finish</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {(["Gloss", "Matte"] as const).map((f) => (
              <button key={f} style={btn(finish === f)} aria-pressed={finish === f} onClick={() => setFinish(f)}>
                {f}{f === "Gloss" ? " — protective gloss laminate" : ""}
              </button>
            ))}
          </div>
          <p style={{ fontSize: 13, color: "#6f6a61", margin: "8px 0 0" }}>
            Every magnet gets a protective laminate layer over the print, so colours stay bright
            and the surface wipes clean.
          </p>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px" }}>4. Your design</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
            {PRESETS.map((p) => (
              <button key={p.name} aria-pressed={!uploadUrl && preset.name === p.name}
                onClick={() => { setPreset(p); setUploadUrl(null); setZoom(1); setPos({ x: 0, y: 0 }); }}
                style={{ ...btn(!uploadUrl && preset.name === p.name), padding: 6, textAlign: "center", width: 84 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt={p.name} style={{ width: "100%", height: 72, objectFit: "cover", borderRadius: 8, display: "block" }} />
                <span style={{ fontSize: 11, display: "block", marginTop: 4 }}>{p.name}</span>
              </button>
            ))}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden aria-label="Upload your photo"
            onChange={(e) => onUpload(e.target.files?.[0])} />
          <button className="btn btn-gold" onClick={() => fileRef.current?.click()}>
            📷 Upload your photo
          </button>
          <p style={{ fontSize: 13, color: "#6f6a61", margin: "8px 0 0" }}>
            Your photo stays on your device for this preview — it is never sent to iNewton or any server.
          </p>
          <label style={{ display: "block", marginTop: 14, fontSize: 14, fontWeight: 700 }}>
            Zoom
            <input type="range" min={1} max={2.5} step={0.01} value={zoom} aria-label="Artwork zoom"
              onChange={(e) => setZoom(Number(e.target.value))} style={{ width: "100%", marginTop: 6 }} />
          </label>
          <button style={{ ...btn(false), marginTop: 6 }} onClick={() => { setZoom(1); setPos({ x: 0, y: 0 }); }}>
            Reset position
          </button>
        </div>

        <div style={{ border: "1px solid var(--line)", borderRadius: 16, padding: 16, background: "#fff" }}>
          <div style={{ fontWeight: 800 }}>Coming soon — preview only</div>
          <p style={{ fontSize: 14, color: "#6f6a61", margin: "6px 0 12px" }}>
            Fridge magnets are not orderable yet. Magnets need a magnetic steel surface — some
            stainless-steel fridge doors are not magnetic, so test yours with a magnet you already
            own. Tell us your size and pack and we will email you at launch.
          </p>
          <a href={interestHref} className="btn btn-gold">
            Email me at launch — {size.label} pack of {pack}
          </a>
        </div>
      </div>
    </div>
  );
}
