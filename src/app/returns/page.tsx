import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Returns & Replacements — 30 Days | iNewton",
  description: "30-day returns on iNewton canvas wall art, and free replacement if your canvas arrives damaged.",
  alternates: { canonical: "https://www.inewton.ca/returns" },
};

export default function ReturnsPage() {
  return (
    <div className="container section">
      <h2>Returns &amp; replacements</h2>
      <p className="sub">Made to order — here is how we make it right.</p>
      <p>
        <b>30-day returns.</b> If your canvas arrives and isn&apos;t right for you, contact us
        within 30 days of delivery to arrange a return. Returned items must be in their
        original, undamaged condition. Return shipping is the customer&apos;s responsibility
        unless the item arrived damaged or defective.
      </p>
      <p>
        <b>Damaged within 7 days.</b> If your canvas arrives damaged, let us know within 7 days
        of delivery with a photo of the damage and we will send a free replacement.
      </p>
      <p>
        To start a return or a replacement, email{" "}
        <a href="mailto:inewton.mtl@gmail.com">inewton.mtl@gmail.com</a> with your order
        details and, for damage, a photo. Refunds are issued to the original payment method
        once the return is received.
      </p>
    </div>
  );
}
