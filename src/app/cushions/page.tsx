import type { Metadata } from "next";
import CushionGallery, { type Cushion } from "@/components/Cushions";
import cushionsData from "@/data/cushions.json";

const cushions = cushionsData as Cushion[];

export const metadata: Metadata = {
  title: "Cushions — Coming Soon | iNewton",
  description:
    "50 iNewton artworks coming soon on soft square cushions with insert included and hidden zipper. Only two sizes: 16x16 in for $44.99 CAD and 18x18 in for $49.99 CAD.",
  alternates: { canonical: "https://www.inewton.ca/cushions" },
  openGraph: {
    title: "iNewton Cushions — Coming Soon",
    description: "50 artwork designs, 16x16 and 18x18 in, insert included. Preview them today.",
    url: "https://www.inewton.ca/cushions",
    images: [{ url: cushions[0].image, alt: "Red Fox Portrait cushion" }],
  },
};

export default function CushionsPage() {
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
      <h1 style={{ marginTop: 14 }}>iNewton Cushions</h1>
      <p className="sub" style={{ maxWidth: 760 }}>
        50 favorite artworks on soft square cushions for your sofa or bed — insert included,
        hidden zipper, cover removes for cleaning. Only two sizes:{" "}
        <b>16 × 16 in for $44.99 CAD</b> and <b>18 × 18 in for $49.99 CAD</b>. Preview your
        favorite today; ordering opens soon.
      </p>
      <CushionGallery cushions={cushions} />
    </div>
  );
}
