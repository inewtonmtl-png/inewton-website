import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us | iNewton",
  description: "Questions about an order, a return or a custom print? Email iNewton in Montreal — we reply within one business day.",
  alternates: { canonical: "https://www.inewton.ca/contact" },
};

export default function ContactPage() {
  return (
    <div className="container section">
      <h2>Contact us</h2>
      <p className="sub">We&apos;d love to hear from you.</p>
      <p>
        Email us at{" "}
        <a href="mailto:inewton.mtl@gmail.com">inewton.mtl@gmail.com</a> — for questions
        about an order, a return or replacement, or a custom print.{" "}
        <b>We reply within one business day.</b>
      </p>
      <p>
        For a custom print, attach the original image file (not a screenshot) and tell us
        the size you&apos;d like. Quick answers about sizes, shipping and returns are on our{" "}
        <a href="/faq">FAQ page</a>.
      </p>
      <p>
        We&apos;re based in Montreal, Canada. Shipping only — no local pickup. Free shipping
        over $75 CAD, otherwise $9.99.
      </p>
      <p>
        You can also find us on{" "}
        <a href="https://www.instagram.com/inewton.ca/" target="_blank" rel="noreferrer">Instagram</a>
        ,{" "}
        <a href="https://www.tiktok.com/@inewton.ca" target="_blank" rel="noreferrer">TikTok</a>
        {" "}and{" "}
        <a href="https://www.facebook.com/profile.php?id=61555559154211" target="_blank" rel="noreferrer">Facebook</a>.
      </p>
    </div>
  );
}
