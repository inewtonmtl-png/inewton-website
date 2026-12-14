"use client";

/**
 * Professional merged-fabric scene mockup approved by Isaac 2026-12-14
 * ("Perfect, redo all like this", sample professional_sample_fox_v5.jpg).
 * Same design as wall art in the background, cushion on the couch, and a
 * person standing wearing the same-design T-shirt. The cushion and shirt
 * prints are blended INTO the fabric (multiply on light fabric, fold/texture
 * transfer on dark shirts) so the real cushion stuffing, folds and shirt
 * texture show through — never a cut-and-paste photo rectangle.
 */
export default function ProfessionalMockup({
  artwork,
  printImage,
  cushionPrintImage,
  cushionMode = "subject",
  maskPrint = false,
  name,
  shirtColorHex,
  cushionScale = 1,
}: {
  artwork: string;
  printImage?: string;
  cushionPrintImage?: string;
  cushionMode?: "subject" | "fullbleed";
  maskPrint?: boolean;
  name: string;
  shirtColorHex?: string;
  cushionScale?: number;
}) {
  const print = printImage || artwork;
  const cushionPrint = cushionPrintImage || print;
  const isLightShirt =
    !shirtColorHex || shirtColorHex === "#f7f7f7" || shirtColorHex === "#9a9da2";
  const cushionClip =
    "polygon(9.4% 45.6%, 33.6% 45.2%, 34.9% 78.6%, 10.4% 79.4%, 8.9% 72%)";
  const shirtClip =
    "polygon(72.9% 8.6%, 76.3% 10.6%, 80% 8.2%, 85.2% 10.9%, 87.4% 23.2%, 82.6% 25.8%, 83.3% 48.4%, 68.2% 48.4%, 69.3% 25.8%, 65.6% 25%, 66.9% 13.3%, 69.3% 11.3%)";
  const sceneOverlay = (clipPath: string, opacity: number, blend: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/mockup-scene.svg"
      alt=""
      aria-hidden
      loading="lazy"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        display: "block",
        clipPath,
        opacity,
        mixBlendMode: blend as React.CSSProperties["mixBlendMode"],
        pointerEvents: "none",
      }}
    />
  );
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: "3 / 2",
        borderRadius: 14,
        overflow: "hidden",
        background: "#e9e4d8",
        boxShadow: "0 14px 30px rgba(60,45,30,.22)",
        isolation: "isolate",
      }}
    >
      {/* Blank professional scene: couch, wall canvas, cushion, standing person */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/mockup-scene.svg"
        alt=""
        aria-hidden
        loading="lazy"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
        }}
      />

      {/* Wall art in background (scaled slightly to crop any white border) */}
      <div
        style={{
          position: "absolute",
          left: "19.8%",
          top: "0.4%",
          width: "30.7%",
          height: "40.5%",
          overflow: "hidden",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artwork}
          alt={`${name} wall art in the background`}
          loading="lazy"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            transform: "scale(1.08)",
          }}
        />
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            boxShadow: "inset 0 0 18px rgba(0,0,0,.18)",
            pointerEvents: "none",
          }}
        />
      </div>

      {/* Cushion on the couch — print merged into the cushion fabric */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${cushionScale})`,
          transformOrigin: "22% 79%",
        }}
      >
        {cushionMode === "fullbleed" ? (
          <>
            {/* Edge-to-edge printed cover, clipped exactly to the cushion */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artwork}
              alt={`${name} cushion on the couch`}
              loading="lazy"
              style={{
                position: "absolute",
                left: "8.8%",
                top: "44.9%",
                width: "26.4%",
                height: "34.8%",
                objectFit: "cover",
                display: "block",
                clipPath:
                  "polygon(5% 3%, 90% 0%, 99% 7%, 98% 90%, 91% 100%, 9% 98%, 0% 91%, 1% 13%)",
                transform: "rotate(0.6deg) scale(1.03)",
                opacity: 0.95,
                filter: "saturate(1.08) contrast(1.03)",
              }}
            />
            {/* Fabric folds/texture transferred over the print */}
            {sceneOverlay(cushionClip, 0.65, "overlay")}
            {sceneOverlay(cushionClip, 0.35, "soft-light")}
          </>
        ) : (
          /* Subject printed into the sage fabric: multiply blend makes the
             artwork's white areas become cushion fabric, folds show through */
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cushionPrint}
            alt={`${name} cushion on the couch`}
            loading="lazy"
            style={{
              position: "absolute",
              left: "11.2%",
              top: "47.6%",
              width: "21.6%",
              height: "29.4%",
              objectFit: "contain",
              display: "block",
              transform: "rotate(-0.8deg)",
              mixBlendMode: "multiply",
              filter: "brightness(1.09) saturate(1.32) contrast(1.07)",
              opacity: 0.98,
            }}
          />
        )}
        {/* Cushion shading: highlight top, shadow bottom/edges, seam feel */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            clipPath: cushionClip,
            background:
              "linear-gradient(180deg, rgba(255,255,255,.20), rgba(255,255,255,0) 30%, rgba(0,0,0,0) 62%, rgba(30,24,16,.38) 100%), linear-gradient(90deg, rgba(30,24,16,.34), rgba(255,255,255,0) 15%, rgba(255,255,255,0) 85%, rgba(30,24,16,.36))",
            mixBlendMode: "soft-light",
            pointerEvents: "none",
          }}
        />
      </div>

      {/* T-shirt colour tint, clipped to the shirt silhouette */}
      {shirtColorHex && shirtColorHex !== "#9a9da2" ? (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            background: shirtColorHex,
            opacity: isLightShirt ? 0.55 : 0.84,
            mixBlendMode: isLightShirt ? "screen" : "multiply",
            clipPath: shirtClip,
            pointerEvents: "none",
          }}
        />
      ) : null}

      {/* Same-design print merged into the standing person's T-shirt fabric */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={print}
        alt={`${name} design on the T-shirt`}
        loading="lazy"
        style={{
          position: "absolute",
          left: "68.8%",
          top: "15%",
          width: "14.4%",
          height: "26.2%",
          objectFit: "contain",
          display: "block",
          ...(maskPrint
            ? {
                WebkitMaskImage:
                  "radial-gradient(ellipse 96% 96% at 50% 50%, black 82%, transparent 99%)",
                maskImage:
                  "radial-gradient(ellipse 96% 96% at 50% 50%, black 82%, transparent 99%)",
                mixBlendMode: "multiply" as const,
                filter: "brightness(1.06) saturate(1.3) contrast(1.06)",
                opacity: 1,
              }
            : isLightShirt
            ? {
                mixBlendMode: "multiply" as const,
                filter: "brightness(1.09) saturate(1.32) contrast(1.07)",
                opacity: 0.98,
              }
            : { opacity: 0.94 }),
        }}
      />
      {/* Dark shirts: transfer the shirt's folds/texture over the print */}
      {!isLightShirt ? (
        <>
          {sceneOverlay(shirtClip, 0.55, "overlay")}
          {sceneOverlay(shirtClip, 0.4, "soft-light")}
        </>
      ) : null}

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
    </div>
  );
}
