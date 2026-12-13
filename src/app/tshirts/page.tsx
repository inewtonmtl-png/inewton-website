import type { Metadata } from "next";
import TshirtGallery, { type Tee } from "@/components/Tshirts";
import SizeChart from "@/components/SizeChart";
import teesData from "@/data/tshirts.json";

const tees = teesData as Tee[];

export const metadata: Metadata = {
  title: "T-Shirts — Coming Soon | iNewton",
  description:
    "100 subject-only iNewton artworks coming soon on premium unisex T-shirts — subject cut out, no background. Black, White, Navy, Heather Grey and Maroon, sizes XS to 3XL, logo and size printed inside the neck.",
  alternates: { canonical: "https://www.inewton.ca/tshirts" },
  openGraph: {
    title: "iNewton T-Shirts — Coming Soon",
    description: "100 artwork designs, 5 colors, XS–3XL. Preview them today.",
    url: "https://www.inewton.ca/tshirts",
    images: [{ url: tees[0].image, alt: "Red Fox Portrait T-shirt" }],
  },
};

export default function TshirtsPage() {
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
      <h1 style={{ marginTop: 14 }}>iNewton T-Shirts</h1>
      <p className="sub" style={{ maxWidth: 720 }}>
        100 subject-only artworks — the animal or flower cut out and printed center chest, no
        background, no rectangle. iNewton logo and size printed inside the neck like a real brand
        label. Five best-selling colors — Black, White, Navy, Heather Grey and Maroon — XS to 3XL,
        from $34.99 CAD. Preview your favorite today; ordering opens soon.
      </p>
      <TshirtGallery tees={tees} />
      <SizeChart />
    </div>
  );
}
