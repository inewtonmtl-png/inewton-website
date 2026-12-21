import type { Metadata } from "next";
import FridgeMagnetCustomizer from "@/components/FridgeMagnets";

export const metadata: Metadata = {
  title: "Fridge Magnets — Coming Soon | iNewton",
  description:
    "Custom iNewton fridge magnets coming soon. Upload your own photo or choose iNewton artwork, in 2×2, 3×3 and 4×6 in, packs of 3, 6, 9 or 12, with a protective gloss laminate layer and rounded corners. From $19.99 CAD. Preview only — not orderable yet.",
  alternates: { canonical: "https://www.inewton.ca/fridge-magnets" },
  openGraph: {
    title: "iNewton Fridge Magnets — Coming Soon",
    description:
      "Your photo or iNewton artwork on glossy fridge magnets. 2×2, 3×3 and 4×6 in, packs of 3–12, from $19.99 CAD. Preview yours today.",
    url: "https://www.inewton.ca/fridge-magnets",
    images: [{ url: "https://www.inewton.ca/magnet-scenes/red-fox-magnet.svg", alt: "Red Fox Portrait fridge magnet on a fridge door" }],
  },
};

export default function FridgeMagnetsPage() {
  return (
    <div className="container" style={{ padding: "36px 0 60px" }}>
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
      <h1 style={{ marginTop: 14 }}>iNewton Fridge Magnets</h1>
      <p className="sub" style={{ maxWidth: 820 }}>
        Your photo or your favorite iNewton artwork, printed as a real fridge magnet with a{" "}
        <b>protective gloss laminate layer</b> and rounded corners. Choose your <b>size</b>{" "}
        (2 × 2, 3 × 3 or 4 × 6 in), your <b>pack</b> (3, 6, 9 or 12 magnets) and gloss or matte
        finish — then <b>upload your own photo</b> or pick an iNewton design and preview it on a
        fridge door. <b>Packs from $19.99 CAD.</b> Preview only today; ordering opens soon.
      </p>

      <FridgeMagnetCustomizer />

      <section className="section" style={{ marginTop: 44 }}>
        <h2>How it will work</h2>
        <p className="sub" style={{ maxWidth: 820 }}>
          1. Pick your magnet size and pack. 2. Upload your own photo (it stays on your device
          for this preview; nothing is sent to us) or choose an iNewton artwork. 3. Choose gloss
          or matte finish — every magnet is sealed under a protective laminate layer so the print
          stays bright and wipes clean. Family photos, pet portraits, wedding and baby pictures,
          or the same artwork as your canvas on the wall.
        </p>
        <p className="sub" style={{ maxWidth: 820 }}>
          One honest note: magnets stick to magnetic steel. Some stainless-steel fridge doors are
          not magnetic — test yours with a magnet you already own before ordering. Prices above
          are the planned launch prices in CAD and may change before launch. When fridge magnets
          go on sale, standard store shipping will apply: free shipping on merchandise subtotals
          of $75 CAD or more, otherwise $9.99. Montreal, Canada — shipping only, no local pickup.
        </p>
      </section>
    </div>
  );
}
