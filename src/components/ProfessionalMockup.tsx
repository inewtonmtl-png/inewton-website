"use client";

/**
 * Professional scene mockup approved by Isaac 2026-12-14:
 * same design as wall art in the background, cushion on the couch,
 * and a person standing wearing the same-design T-shirt.
 * Deterministic overlay on a blank scene template — exact artwork, no AI redraw.
 */
export default function ProfessionalMockup({
  artwork,
  printImage,
  maskPrint = false,
  name,
  shirtColorHex,
  cushionScale = 1,
}: {
  artwork: string;
  printImage?: string;
  maskPrint?: boolean;
  name: string;
  shirtColorHex?: string;
  cushionScale?: number;
}) {
  const print = printImage || artwork;
  const isLightShirt =
    shirtColorHex === "#f7f7f7" || shirtColorHex === "#9a9da2";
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

      {/* Wall art in background */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={artwork}
        alt={`${name} wall art in the background`}
        loading="lazy"
        style={{
          position: "absolute",
          left: "19.9%",
          top: "0.4%",
          width: "30.6%",
          height: "40.6%",
          objectFit: "cover",
          display: "block",
        }}
      />

      {/* Cushion on the couch */}
      <div
        style={{
          position: "absolute",
          left: "8.8%",
          top: "45.8%",
          width: "26%",
          height: "32.5%",
          transform: `rotate(-0.6deg) scale(${cushionScale})`,
          transformOrigin: "50% 100%",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artwork}
          alt={`${name} cushion on the couch`}
          loading="lazy"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            clipPath: "polygon(3% 2%, 96% 0%, 100% 96%, 5% 100%, 0% 88%)",
          }}
        />
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            clipPath: "polygon(3% 2%, 96% 0%, 100% 96%, 5% 100%, 0% 88%)",
            background:
              "radial-gradient(circle at 50% 38%, rgba(255,255,255,.18), rgba(255,255,255,0) 52%, rgba(0,0,0,.22) 100%), linear-gradient(90deg, rgba(0,0,0,.16), rgba(255,255,255,0) 18%, rgba(255,255,255,0) 82%, rgba(0,0,0,.18))",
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
            clipPath:
              "polygon(72.9% 8.6%, 76.3% 10.6%, 80% 8.2%, 85.2% 10.9%, 87.4% 23.2%, 82.6% 25.8%, 83.3% 48.4%, 68.2% 48.4%, 69.3% 25.8%, 65.6% 25%, 66.9% 13.3%, 69.3% 11.3%)",
            pointerEvents: "none",
          }}
        />
      ) : null}

      {/* Same-design print on the standing person's T-shirt */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={print}
        alt={`${name} design on the T-shirt`}
        loading="lazy"
        style={{
          position: "absolute",
          left: "69.6%",
          top: "15.5%",
          width: "13%",
          height: "25%",
          objectFit: "contain",
          display: "block",
          opacity: 0.98,
          filter: "drop-shadow(0 1px 1px rgba(0,0,0,.18))",
          ...(maskPrint
            ? {
                WebkitMaskImage:
                  "radial-gradient(ellipse 74% 74% at 50% 50%, black 60%, transparent 98%)",
                maskImage:
                  "radial-gradient(ellipse 74% 74% at 50% 50%, black 60%, transparent 98%)",
              }
            : {}),
        }}
      />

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
