import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping — Free Over $75 | iNewton",
  description: "iNewton ships canvas wall art from Montreal across Canada and the US. Free shipping over $75 CAD, otherwise $9.99.",
  alternates: { canonical: "https://www.inewton.ca/shipping" },
};

export default function ShippingPage() {
  return (
    <div className="container section">
      <h2>Shipping</h2>
      <p className="sub">How your canvas gets to you.</p>
      <p>
        We ship from Montreal, Canada. <b>Shipping is free on orders over $75 CAD</b>; orders
        under $75 ship for a flat <b>$9.99 CAD</b>.
      </p>
      <p>
        Every canvas is printed to order, stretched over a solid wood gallery-wrapped frame,
        and packed carefully for transit. Please allow a few business days for printing before
        your order ships.
      </p>
      <p>
        Shipping only — <b>no local pickup</b>. We ship across Canada and the United States.
      </p>
      <p>
        Questions about an order in transit? Email us at{" "}
        <a href="mailto:inewton.mtl@gmail.com">inewton.mtl@gmail.com</a>.
      </p>
    </div>
  );
}
