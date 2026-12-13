import type { Metadata } from "next";
import TshirtGallery, { type Tee } from "@/components/Tshirts";
import teesData from "@/data/tshirts.json";

const tees = teesData as Tee[];

export const metadata: Metadata = {
  title: "T-Shirts — Coming Soon | iNewton",
  description:
    "100 best-seller iNewton artworks coming soon on premium unisex T-shirts. Black, White, Navy, Heather Grey and Maroon, sizes XS to 3XL, iNewton logo on the left chest. Preview every design today.",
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
        Our 100 best-seller artworks, printed center chest on premium unisex tees with the iNewton
        logo on the left chest. Five best-selling colors — Black, White, Navy, Heather Grey and
        Maroon — in every size from XS to 3XL, from $34.99 CAD. Preview your favorite today;
        ordering opens soon.
      </p>
      <TshirtGallery tees={tees} />
    </div>
  );
}
