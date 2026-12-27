import type { Metadata } from "next";
import Link from "next/link";
import { getAllProducts } from "@/lib/catalog";

const DESIGN_COUNT = getAllProducts().length.toLocaleString("en-CA");

export const metadata: Metadata = {
  title: "About iNewton — Canvas Wall Art Made in Montreal | iNewton",
  description:
    `iNewton is a Montreal canvas wall art studio: ${DESIGN_COUNT} designs printed in true-to-life colour, hand-stretched over solid wood frames, gallery-wrapped and ready to hang.`,
  alternates: { canonical: "https://www.inewton.ca/about" },
};

export default function AboutPage() {
  return (
    <div className="container section" style={{ maxWidth: 820 }}>
      <h2>About iNewton</h2>
      <p className="sub">Canvas wall art that makes a room feel like home.</p>
      <p>
        iNewton is a small canvas wall art studio based in <b>Montreal, Canada</b>. We believe
        a blank wall is a missed opportunity — so we built a collection of{" "}
        <b>{DESIGN_COUNT} designs</b> for every room and every taste: wildlife and nature, spiritual and
        religious art, festive collections for Diwali and Christmas, abstracts, florals, and
        Duo &amp; Trio sets that turn one wall into a gallery.
      </p>
      <p>
        Every piece is <b>printed to order</b> in rich, fade-resistant colour and{" "}
        <b>hand-stretched over a solid wood frame</b> with a clean gallery-wrapped finish.
        It arrives ready to hang — no framing shop, no extra hardware, no waiting.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
          gap: 12,
          margin: "26px 0",
        }}
      >
        {[
          ["🎨", `${DESIGN_COUNT} designs`, "From $35, in sizes up to 60 inches"],
          ["🇨🇦", "Made in Montreal", "Printed and stretched in Canada"],
          ["🖼️", "Ready to hang", "Gallery-wrapped on solid wood"],
          ["🚚", "Free shipping $75+", "Across Canada and the US"],
        ].map(([icon, title, text]) => (
          <div
            key={title}
            style={{ border: "1px solid var(--line)", borderRadius: 14, padding: "16px 14px", background: "#fff" }}
          >
            <div style={{ fontSize: 26 }}>{icon}</div>
            <div style={{ fontWeight: 800, margin: "6px 0 2px" }}>{title}</div>
            <div style={{ fontSize: 13, color: "#6f6a61" }}>{text}</div>
          </div>
        ))}
      </div>

      <h3>Your photo, on canvas</h3>
      <p>
        Have a photo you love — family, a pet, a trip, your own artwork? We accept{" "}
        <b>custom print orders</b> at our standard size prices. Send us the original image file
        (not a screenshot, for print quality) and the size you want, and we&apos;ll take care of
        the rest.
      </p>

      <h3>Not sure how it will look?</h3>
      <p>
        Every product page has a <b>“Preview on your wall”</b> tool: upload a photo of your
        room and see the canvas true-to-size before you buy. And if it isn&apos;t right when it
        arrives, our <Link href="/returns">30-day return policy</Link> has you covered.
      </p>

      <p style={{ marginTop: 26 }}>
        <Link href="/shop" className="btn btn-gold">Shop all art</Link>{" "}
        <Link href="/contact" className="btn btn-outline">Contact us</Link>
      </p>
    </div>
  );
}
