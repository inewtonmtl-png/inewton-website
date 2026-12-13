import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | iNewton",
  description: "The terms that apply when you shop at inewton.ca.",
  alternates: { canonical: "https://www.inewton.ca/terms" },
};

export default function TermsPage() {
  return (
    <div className="container section">
      <h2>Terms of service</h2>
      <p className="sub">Last updated: November 2026.</p>
      <p>
        All prices on inewton.ca are in Canadian dollars (CAD). Orders are printed to order;
        colours on screen may vary slightly from the finished canvas. Discount codes (such as
        ART10 for 10% off) apply at checkout and cannot be combined unless stated otherwise.
      </p>
      <p>
        By placing an order you agree to provide accurate shipping information. Delivery
        times are estimates: printing takes a few business days before dispatch, and shipping
        is free over $75 CAD, otherwise a flat $9.99. Shipping only — no local pickup.
      </p>
      <p>
        Returns are accepted within 30 days of delivery; items damaged in transit must be
        reported within 7 days with a photo for a free replacement. See our{" "}
        <a href="/returns">Returns &amp; replacements</a> page for the full terms.
      </p>
      <p>
        Questions? Email <a href="mailto:inewton.mtl@gmail.com">inewton.mtl@gmail.com</a>.
      </p>
    </div>
  );
}
