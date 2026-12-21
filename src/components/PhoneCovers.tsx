"use client";

import { useMemo, useRef, useState } from "react";

/* iNewton Phone Covers — COMING SOON preview customizer.
   Preview only: nothing here can be ordered, and an uploaded photo is shown
   from a browser object URL on the visitor's own device — it is never sent
   to iNewton or any server. */

type Brand = "iphone" | "samsung" | "pixel";
type Family =
  | "iphone-pro" | "iphone" | "iphone-mini" | "iphone-air" | "iphone-se" | "iphone-e"
  | "samsung" | "samsung-ultra" | "samsung-flip" | "samsung-fold"
  | "pixel" | "pixel-dual" | "pixel-fold";

interface PhoneModel { name: string; family: Family; w: number; h: number }

const m = (name: string, family: Family, w = 252, h = 520): PhoneModel => ({ name, family, w, h });

const IPHONES: PhoneModel[] = [
  m("iPhone 11", "iphone"), m("iPhone 11 Pro", "iphone-pro"), m("iPhone 11 Pro Max", "iphone-pro", 268),
  m("iPhone SE (2020)", "iphone-se", 238, 490), m("iPhone SE (2022)", "iphone-se", 238, 490),
  m("iPhone 12 mini", "iphone-mini", 232, 482), m("iPhone 12", "iphone"), m("iPhone 12 Pro", "iphone-pro"), m("iPhone 12 Pro Max", "iphone-pro", 268),
  m("iPhone 13 mini", "iphone-mini", 232, 482), m("iPhone 13", "iphone"), m("iPhone 13 Pro", "iphone-pro"), m("iPhone 13 Pro Max", "iphone-pro", 268),
  m("iPhone 14", "iphone"), m("iPhone 14 Plus", "iphone", 268), m("iPhone 14 Pro", "iphone-pro"), m("iPhone 14 Pro Max", "iphone-pro", 268),
  m("iPhone 15", "iphone"), m("iPhone 15 Plus", "iphone", 268), m("iPhone 15 Pro", "iphone-pro"), m("iPhone 15 Pro Max", "iphone-pro", 268),
  m("iPhone 16", "iphone"), m("iPhone 16 Plus", "iphone", 268), m("iPhone 16 Pro", "iphone-pro"), m("iPhone 16 Pro Max", "iphone-pro", 268), m("iPhone 16e", "iphone-e"),
  m("iPhone 17", "iphone"), m("iPhone 17e", "iphone-e"), m("iPhone Air", "iphone-air", 256, 528), m("iPhone 17 Pro", "iphone-pro"), m("iPhone 17 Pro Max", "iphone-pro", 268),
  m("iPhone 18", "iphone"), m("iPhone 18 Plus", "iphone", 268), m("iPhone 18 Air", "iphone-air", 256, 528), m("iPhone 18 Pro", "iphone-pro"), m("iPhone 18 Pro Max", "iphone-pro", 268),
];

const SAMSUNGS: PhoneModel[] = [
  ...["S20", "S21", "S22", "S23", "S24", "S25", "S26"].flatMap((s) => {
    const list = [m(`Galaxy ${s}`, "samsung"), m(`Galaxy ${s}+`, "samsung", 262), m(`Galaxy ${s} Ultra`, "samsung-ultra", 268, 528)];
    if (["S20", "S21", "S23", "S24", "S25"].includes(s)) list.push(m(`Galaxy ${s} FE`, "samsung", 258));
    if (s === "S25") list.push(m("Galaxy S25 Edge", "samsung", 258, 528));
    return list;
  }),
  ...[3, 4, 5, 6, 7].map((n) => m(`Galaxy Z Flip ${n}`, "samsung-flip", 228, 540)),
  ...[3, 4, 5, 6, 7].map((n) => m(`Galaxy Z Fold ${n}`, "samsung-fold", 332, 498)),
];

const PIXELS: PhoneModel[] = [
  m("Pixel 6", "pixel-dual"), m("Pixel 6 Pro", "pixel", 262), m("Pixel 6a", "pixel-dual", 246, 508),
  m("Pixel 7", "pixel-dual"), m("Pixel 7 Pro", "pixel", 262), m("Pixel 7a", "pixel-dual", 246, 508),
  m("Pixel 8", "pixel-dual", 248, 512), m("Pixel 8 Pro", "pixel", 262), m("Pixel 8a", "pixel-dual", 246, 508),
  m("Pixel 9", "pixel-dual"), m("Pixel 9 Pro", "pixel"), m("Pixel 9 Pro XL", "pixel", 268), m("Pixel 9 Pro Fold", "pixel-fold", 332, 498), m("Pixel 9a", "pixel-dual", 246, 508),
  m("Pixel 10", "pixel"), m("Pixel 10 Pro", "pixel"), m("Pixel 10 Pro XL", "pixel", 268), m("Pixel 10 Pro Fold", "pixel-fold", 332, 498), m("Pixel 10a", "pixel", 246, 508),
  m("Pixel 11", "pixel"), m("Pixel 11 Pro", "pixel"), m("Pixel 11 Pro XL", "pixel", 268), m("Pixel 11 Pro Fold", "pixel-fold", 332, 498),
];

const BRANDS: { id: Brand; label: string; models: PhoneModel[]; fallback: string }[] = [
  { id: "iphone", label: "Apple iPhone", models: IPHONES, fallback: "iPhone 17 Pro" },
  { id: "samsung", label: "Samsung Galaxy", models: SAMSUNGS, fallback: "Galaxy S25 Ultra" },
  { id: "pixel", label: "Google Pixel", models: PIXELS, fallback: "Pixel 10 Pro" },
];

const COLOURS = [
  { name: "Clear", hex: "rgba(235,240,244,.55)", edge: "rgba(190,200,208,.9)", swatch: "linear-gradient(135deg,#fff 40%,#cfd8de 60%)" },
  { name: "Black", hex: "#141414", edge: "#000", swatch: "#141414" },
  { name: "White", hex: "#f7f5f0", edge: "#d9d4c8", swatch: "#f7f5f0" },
  { name: "Navy", hex: "#1d2a4a", edge: "#101a30", swatch: "#1d2a4a" },
  { name: "Pink", hex: "#f3b8c6", edge: "#df93a9", swatch: "#f3b8c6" },
] as const;

const CASE_TYPES = [
  { id: "clear", name: "Clear", price: 29.99, note: "Slim, shows your phone colour" },
  { id: "tough", name: "Tough", price: 39.99, note: "Dual-layer drop protection" },
  { id: "magsafe", name: "MagSafe Tough", price: 44.99, note: "Tough + magnetic ring (iPhone 12+)" },
] as const;
type CaseType = (typeof CASE_TYPES)[number]["id"];

/* Artwork presets verified against site product data (handle → title → front image). */
const PRESETS = [
  { name: "Red Fox Portrait", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN100_front.jpg?v=1791677914" },
  { name: "Starry Night Sky", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN123_front.jpg?v=1791095895" },
  { name: "Peacock", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN220_front.jpg?v=1791121625" },
  { name: "Moon over Water", img: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/iN216_front.jpg?v=1791132061" },
];

function magSafeEligible(brand: Brand, model: PhoneModel): boolean {
  if (brand !== "iphone") return false;
  if (model.name === "iPhone 16e") return false; // 16e has no MagSafe (17e does)
  const gen = Number(model.name.match(/iPhone (\d+)/)?.[1] ?? 0);
  return gen >= 12;
}

function Lens({ size = 30, style }: { size?: number; style?: React.CSSProperties }) {
  return (
    <span style={{ width: size, height: size, borderRadius: "50%", display: "block", flex: "none",
      background: "radial-gradient(circle at 38% 34%, #7d8ea3 0 18%, #232b36 42%, #05070a 72%)",
      boxShadow: "0 0 0 3px rgba(228,235,242,.95), 0 0 0 5px rgba(10,12,16,.45), 0 3px 8px rgba(0,0,0,.5)", ...style }} />
  );
}

function CameraModule({ family }: { family: Family }) {
  const plate: React.CSSProperties = {
    position: "absolute", zIndex: 6, background: "rgba(240,243,246,.96)",
    boxShadow: "inset 0 0 0 2px rgba(15,18,24,.32), 0 4px 14px rgba(0,0,0,.42)",
  };
  switch (family) {
    case "iphone-pro":
      return (
        <div style={{ ...plate, top: 15, left: 15, width: 110, height: 110, borderRadius: 32 }}>
          <Lens size={36} style={{ position: "absolute", top: 11, left: 11 }} />
          <Lens size={36} style={{ position: "absolute", bottom: 11, left: 11 }} />
          <Lens size={36} style={{ position: "absolute", top: 37, right: 11 }} />
          <span style={{ position: "absolute", top: 13, right: 17, width: 14, height: 14, borderRadius: "50%", background: "#f6e7b8", boxShadow: "0 0 0 2px rgba(15,18,24,.35)" }} />
          <span style={{ position: "absolute", bottom: 14, right: 18, width: 12, height: 12, borderRadius: "50%", background: "#2a313c", boxShadow: "0 0 0 2px rgba(15,18,24,.35)" }} />
        </div>
      );
    case "iphone-se":
      return <div style={{ position: "absolute", top: 18, left: 18, zIndex: 6 }}><Lens size={34} /></div>;
    case "iphone-air":
      return (
        <div style={{ ...plate, top: 14, left: 14, right: 14, height: 52, borderRadius: 26, display: "flex", alignItems: "center", padding: "0 12px", gap: 10 }}>
          <Lens size={32} /><span style={{ width: 13, height: 13, borderRadius: "50%", background: "#f6e7b8" }} />
        </div>
      );
    case "iphone-e":
      return (
        <div style={{ ...plate, top: 16, left: 16, width: 62, height: 62, borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Lens size={34} />
        </div>
      );
    case "iphone":
    case "iphone-mini":
      return (
        <div style={{ ...plate, top: 16, left: 16, width: 62, height: 96, borderRadius: 30, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-evenly" }}>
          <Lens size={30} /><Lens size={30} />
        </div>
      );
    case "samsung-ultra":
      return (
        <div style={{ position: "absolute", top: 18, left: 18, zIndex: 6, display: "flex", gap: 12 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}><Lens size={34} /><Lens size={34} /><Lens size={34} /></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 8 }}><Lens size={22} /><Lens size={22} /></div>
        </div>
      );
    case "samsung-flip":
      return (
        <>
          <div style={{ ...plate, top: 16, left: 16, right: 16, height: 118, borderRadius: 22, background: "rgba(18,20,26,.94)", display: "flex", alignItems: "center", gap: 12, padding: "0 16px" }}>
            <Lens size={36} /><Lens size={36} />
            <span style={{ color: "#cfd8e6", fontSize: 12, fontWeight: 700, marginLeft: 4 }}>Cover<br />screen</span>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 3, background: "rgba(0,0,0,.28)", zIndex: 5 }} />
        </>
      );
    case "samsung-fold":
      return (
        <>
          <div style={{ ...plate, top: 16, left: 16, width: 58, height: 132, borderRadius: 29, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-evenly" }}>
            <Lens size={30} /><Lens size={30} /><Lens size={30} />
          </div>
          <div style={{ position: "absolute", top: 0, bottom: 0, left: "50%", width: 3, background: "rgba(0,0,0,.22)", zIndex: 5 }} />
        </>
      );
    case "pixel-dual":
      return (
        <div style={{ ...plate, top: 20, left: 14, right: 14, height: 56, borderRadius: 28, background: "rgba(20,22,28,.95)", display: "flex", alignItems: "center", gap: 12, padding: "0 18px" }}>
          <Lens size={32} /><Lens size={32} />
          <span style={{ marginLeft: "auto", width: 13, height: 13, borderRadius: "50%", background: "#f6e7b8" }} />
        </div>
      );
    case "pixel":
    case "pixel-fold":
      return (
        <div style={{ ...plate, top: 20, left: 14, right: 14, height: 56, borderRadius: 28, background: "rgba(20,22,28,.95)", display: "flex", alignItems: "center", gap: 12, padding: "0 18px" }}>
          <Lens size={32} /><Lens size={32} /><Lens size={32} />
          <span style={{ marginLeft: "auto", width: 13, height: 13, borderRadius: "50%", background: "#f6e7b8" }} />
        </div>
      );
    default: /* samsung */
      return (
        <div style={{ position: "absolute", top: 18, left: 18, zIndex: 6, display: "flex", flexDirection: "column", gap: 12 }}>
          <Lens size={34} /><Lens size={34} /><Lens size={34} />
        </div>
      );
  }
}

const btn = (active: boolean): React.CSSProperties => ({
  border: active ? "2px solid #b03a2e" : "1px solid var(--line)",
  background: active ? "#fdf1ef" : "#fff", color: "inherit", borderRadius: 12,
  padding: "9px 14px", fontWeight: 700, cursor: "pointer", fontSize: 14,
});

export default function PhoneCoverCustomizer() {
  const [brand, setBrand] = useState<Brand>("iphone");
  const [modelName, setModelName] = useState("iPhone 17 Pro");
  const [colour, setColour] = useState<(typeof COLOURS)[number]>(COLOURS[1]);
  const [caseType, setCaseType] = useState<CaseType>("tough");
  const [finish, setFinish] = useState<"Gloss" | "Matte">("Gloss");
  const [preset, setPreset] = useState(PRESETS[0]);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const brandInfo = BRANDS.find((b) => b.id === brand)!;
  const model = brandInfo.models.find((x) => x.name === modelName) ?? brandInfo.models[0];
  const magsafeOk = magSafeEligible(brand, model);
  const activeCase = CASE_TYPES.find((c) => c.id === caseType)!;
  const artSrc = uploadUrl ?? preset.img;
  const designName = uploadUrl ? "Your uploaded photo" : preset.name;

  const interestHref = useMemo(() => {
    const subject = encodeURIComponent(`Phone cover interest — ${model.name}`);
    const body = encodeURIComponent(
      `Hi iNewton,\n\nPlease let me know when phone covers launch.\n\nBrand: ${brandInfo.label}\nModel: ${model.name}\nColour: ${colour.name}\nCase type: ${activeCase.name} ($${activeCase.price.toFixed(2)} CAD)\nFinish: ${finish}\nDesign: ${designName}\n`,
    );
    return `mailto:inewton.mtl@gmail.com?subject=${subject}&body=${body}`;
  }, [brandInfo.label, model.name, colour.name, activeCase, finish, designName]);

  function pickBrand(b: Brand) {
    setBrand(b);
    const info = BRANDS.find((x) => x.id === b)!;
    setModelName(info.fallback);
    if (b !== "iphone" && caseType === "magsafe") setCaseType("tough");
  }
  function pickModel(name: string) {
    setModelName(name);
    const mdl = brandInfo.models.find((x) => x.name === name);
    if (mdl && caseType === "magsafe" && !magSafeEligible(brand, mdl)) setCaseType("tough");
  }
  function onUpload(file: File | undefined) {
    if (!file) return;
    if (uploadUrl) URL.revokeObjectURL(uploadUrl);
    setUploadUrl(URL.createObjectURL(file)); // stays on this device only
    setZoom(1); setPos({ x: 0, y: 0 });
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 28, alignItems: "start", marginTop: 8 }}>
      {/* Preview */}
      <div style={{ textAlign: "center", background: "linear-gradient(160deg,#f6f1e7,#e9e2d2)", border: "1px solid var(--line)", borderRadius: 20, padding: "30px 16px 22px" }}>
        <div
          role="img"
          aria-label={`Preview of ${designName} phone cover for ${model.name}, ${colour.name}, ${activeCase.name}, ${finish} finish`}
          onPointerDown={(e) => { drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
          onPointerMove={(e) => { if (drag.current) setPos({ x: drag.current.x + e.clientX - drag.current.px, y: drag.current.y + e.clientY - drag.current.py }); }}
          onPointerUp={() => { drag.current = null; }}
          style={{
            position: "relative", width: model.w, height: model.h, maxWidth: "88vw", margin: "0 auto",
            borderRadius: model.family.includes("fold") ? 26 : 44, overflow: "hidden", cursor: "grab", touchAction: "none",
            background: colour.hex, border: `9px solid ${colour.edge}`,
            boxShadow: "0 30px 55px rgba(30,25,15,.38), inset 0 0 0 2px rgba(255,255,255,.35), inset 0 0 34px rgba(0,0,0,.22)",
            transition: "width .25s ease, height .25s ease",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={artSrc} alt="" draggable={false}
            style={{
              position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
              opacity: colour.name === "Clear" ? 0.94 : 1, backgroundColor: "#e6dfd0",
              transform: `translate(${pos.x}px,${pos.y}px) scale(${zoom})`,
              filter: finish === "Matte" ? "saturate(.88) contrast(.96)" : "saturate(1.05)",
              pointerEvents: "none",
            }}
          />
          {caseType === "magsafe" && (
            <div style={{ position: "absolute", zIndex: 2, left: "50%", top: "46%", width: 118, height: 118, transform: "translate(-50%,-50%)", borderRadius: "50%", border: "7px solid rgba(245,247,250,.85)", boxShadow: "0 2px 10px rgba(0,0,0,.3), inset 0 1px 4px rgba(0,0,0,.25)" }} />
          )}
          <CameraModule family={model.family} />
          <div style={{ position: "absolute", inset: 0, zIndex: 4, pointerEvents: "none",
            background: finish === "Gloss"
              ? "linear-gradient(115deg, rgba(255,255,255,.16) 0%, rgba(255,255,255,.04) 34%, rgba(255,255,255,0) 55%)"
              : "linear-gradient(115deg, rgba(255,255,255,.06) 0%, rgba(255,255,255,0) 45%)" }} />
          <span style={{ position: "absolute", zIndex: 7, right: 12, bottom: 12, background: "#b03a2e", color: "#fff", fontSize: 10, fontWeight: 800, letterSpacing: ".07em", borderRadius: 99, padding: "3px 10px" }}>
            COMING SOON
          </span>
        </div>
        <div style={{ fontWeight: 800, marginTop: 18, fontSize: 17 }}>{model.name}</div>
        <div style={{ fontSize: 13, color: "#6f6a61" }}>
          {colour.name} · {activeCase.name} · {finish} · {designName}
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, marginTop: 6 }}>${activeCase.price.toFixed(2)} CAD</div>
        <div style={{ fontSize: 12, color: "#6f6a61" }}>Preview only — not orderable yet. Drag the artwork to position it.</div>
      </div>

      {/* Controls */}
      <div style={{ display: "grid", gap: 20 }}>
        <div>
          <h3 style={{ margin: "0 0 8px" }}>1. Phone brand</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {BRANDS.map((b) => (
              <button key={b.id} style={btn(brand === b.id)} aria-pressed={brand === b.id} onClick={() => pickBrand(b.id)}>
                {b.label} ({b.models.length} models)
              </button>
            ))}
          </div>
          {brand === "pixel" && (
            <p style={{ fontSize: 13, color: "#8a5a12", margin: "8px 0 0" }}>
              Google Pixel: register your interest below — Pixel covers launch only once our Pixel
              supplier is locked, so we are not promising Pixel availability yet.
            </p>
          )}
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px" }}>2. Exact model / size</h3>
          <select value={model.name} onChange={(e) => pickModel(e.target.value)} aria-label="Phone model"
            style={{ width: "100%", padding: "11px 12px", borderRadius: 12, border: "1px solid var(--line)", fontSize: 15, background: "#fff" }}>
            {brandInfo.models.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}
          </select>
          <p style={{ fontSize: 13, color: "#6f6a61", margin: "6px 0 0" }}>
            Check the camera shape in the preview matches your phone — that is how you know the model is right.
          </p>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px" }}>3. Colour</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {COLOURS.map((c) => (
              <button key={c.name} aria-pressed={colour.name === c.name} onClick={() => setColour(c)}
                style={{ ...btn(colour.name === c.name), display: "inline-flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 18, height: 18, borderRadius: "50%", background: c.swatch, border: "1px solid rgba(0,0,0,.25)", display: "inline-block" }} />
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px" }}>4. Case type</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {CASE_TYPES.map((c) => {
              const disabled = c.id === "magsafe" && !magsafeOk;
              return (
                <button key={c.id} disabled={disabled} aria-pressed={caseType === c.id}
                  onClick={() => setCaseType(c.id)}
                  style={{ ...btn(caseType === c.id), textAlign: "left", opacity: disabled ? 0.45 : 1, cursor: disabled ? "not-allowed" : "pointer" }}>
                  {c.name} — ${c.price.toFixed(2)} CAD
                  <span style={{ display: "block", fontWeight: 500, fontSize: 12, color: "#6f6a61" }}>
                    {disabled ? (model.name === "iPhone 16e" ? "iPhone 16e does not support MagSafe." : "MagSafe is for iPhone 12 and newer only.") : c.note}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px" }}>5. Finish</h3>
          <div style={{ display: "flex", gap: 8 }}>
            {(["Gloss", "Matte"] as const).map((f) => (
              <button key={f} style={btn(finish === f)} aria-pressed={finish === f} onClick={() => setFinish(f)}>{f}</button>
            ))}
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px" }}>6. Your design</h3>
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
          <input ref={fileRef} type="file" accept="image/*" hidden aria-label="Upload your image"
            onChange={(e) => onUpload(e.target.files?.[0])} />
          <button className="btn btn-gold" onClick={() => fileRef.current?.click()}>
            📷 Upload your image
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
            Phone covers are not orderable yet. iPhone and Samsung launch first; Google Pixel is
            interest-only until our Pixel supplier is locked. Tell us your model and we will email
            you at launch.
          </p>
          <a href={interestHref} className="btn btn-gold">
            Email me at launch — {model.name}
          </a>
        </div>
      </div>
    </div>
  );
}
