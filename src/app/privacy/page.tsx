import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | iNewton",
  description: "How iNewton collects, uses and protects your information.",
  alternates: { canonical: "https://www.inewton.ca/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="container section">
      <h2>Privacy policy</h2>
      <p className="sub">Last updated: November 2026.</p>
      <p>
        iNewton (inewton.ca) collects only the information needed to fulfil your order:
        your name, shipping address, email address, and payment details. Payments are
        processed securely by Stripe — we never see or store your card number.
      </p>
      <p>
        We use your email to send order confirmations, shipping updates, and receipts. We
        do not sell or share your personal information with third parties except as needed
        to process and deliver your order (for example, our payment processor and shipping
        carrier).
      </p>
      <p>
        To ask what information we hold about you, or to have it corrected or deleted,
        email <a href="mailto:inewton.mtl@gmail.com">inewton.mtl@gmail.com</a>.
      </p>
    </div>
  );
}
