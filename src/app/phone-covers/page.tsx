import type { Metadata } from "next";
import PhoneCoverCustomizer from "@/components/PhoneCovers";

export const metadata: Metadata = {
  title: "Phone Covers — Coming Soon | iNewton",
  description:
    "Custom iNewton phone covers coming soon for Apple iPhone, Samsung Galaxy and Google Pixel. Upload your own image or choose iNewton artwork, pick your exact model, colour and finish. Clear $29.99, Tough $39.99, MagSafe Tough $44.99 CAD. Preview only — not orderable yet.",
  alternates: { canonical: "https://www.inewton.ca/phone-covers" },
  openGraph: {
    title: "iNewton Phone Covers — Coming Soon",
    description:
      "Upload your image or choose iNewton artwork. iPhone, Samsung Galaxy and Google Pixel models, 5 colours, gloss or matte. Preview your cover today.",
    url: "https://www.inewton.ca/phone-covers",
    images: [{ url: "https://www.inewton.ca/phone-case-scenes/red-fox-iphone.svg", alt: "Red Fox Portrait iPhone cover" }],
  },
};

export default function PhoneCoversPage() {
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
      <h1 style={{ marginTop: 14 }}>iNewton Phone Covers</h1>
      <p className="sub" style={{ maxWidth: 820 }}>
        Your photo or your favorite iNewton artwork, printed on a real protective phone cover.
        Choose your <b>brand</b> (Apple iPhone, Samsung Galaxy, Google Pixel), your{" "}
        <b>exact model</b>, <b>colour</b> (Clear, Black, White, Navy, Pink), case type and finish —
        then <b>upload your own image</b> or pick an iNewton design and preview it live.{" "}
        <b>Clear $29.99 CAD · Tough $39.99 CAD · MagSafe Tough $44.99 CAD</b> (MagSafe for
        iPhone 12 and newer). Preview only today; ordering opens soon.
      </p>

      <PhoneCoverCustomizer />

      <section className="section" style={{ marginTop: 44 }}>
        <h2>How it will work</h2>
        <p className="sub" style={{ maxWidth: 820 }}>
          1. Pick your exact phone model — check the camera shape in the preview matches your
          phone. 2. Upload your own image (it stays on your device for this preview; nothing is
          sent to us) or choose an iNewton artwork. 3. Choose colour, case type and gloss or
          matte finish. When ordering opens, iPhone and Samsung Galaxy launch first; Google Pixel
          covers follow once our Pixel supplier is locked, so Pixel is register-interest only for
          now and we are not promising Pixel availability yet.
        </p>
        <p className="sub" style={{ maxWidth: 820 }}>
          Prices above are the planned launch prices in CAD and may change before launch. When
          phone covers go on sale, standard store shipping will apply: free shipping on
          merchandise subtotals of $75 CAD or more, otherwise $9.99. Montreal, Canada — shipping
          only, no local pickup.
        </p>
      </section>
    </div>
  );
}
