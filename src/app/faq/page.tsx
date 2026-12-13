import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQ — Sizes, Shipping, Returns & Custom Prints | iNewton",
  description:
    "Answers about iNewton canvas wall art: sizes, framing, shipping times and costs, returns, custom photo prints, and the ART10 discount.",
  alternates: { canonical: "https://www.inewton.ca/faq" },
};

const FAQS: [string, string][] = [
  [
    "What sizes do you offer?",
    "It depends on the artwork's shape. Horizontal designs come in 20x12, 32x16, 32x24, 40x30, 40x20 and 60x28 inches. Vertical designs come in 12x20, 16x32, 24x32, 30x40, 20x40 and 28x60. Square designs come in 20x20, 24x24 and 30x30. Every product page lists its exact sizes and prices, and the Preview on your wall tool shows each size true-to-scale in your room.",
  ],
  [
    "Is the canvas framed and ready to hang?",
    "Yes. Every canvas is gallery-wrapped and hand-stretched over a solid wood frame, so the artwork wraps around the edges and it hangs straight out of the box — no extra frame needed.",
  ],
  [
    "How much is shipping, and how long does it take?",
    "Shipping is free on orders over $75 CAD, and a flat $9.99 under that. We ship across Canada and the United States from Montreal. Each canvas is printed to order, so please allow a few business days for printing before it ships; the product page shows an estimated delivery window.",
  ],
  [
    "Can I pick up my order in Montreal?",
    "We're shipping only — there's no local pickup. Delivery is free over $75, otherwise $9.99.",
  ],
  [
    "What if my canvas arrives damaged or I change my mind?",
    "You have 30 days to return it. If it arrives damaged, send us a photo within 7 days and we'll replace it free. See our Returns & replacements page for the full policy.",
  ],
  [
    "Can you print my own photo on canvas?",
    "Yes — custom prints are welcome at our standard size prices. Email us the original image file (not a screenshot, so the print stays sharp) and the size you'd like, and we'll confirm before printing.",
  ],
  [
    "How does the ART10 discount work?",
    "Enter code ART10 at checkout for 10% off. New visitors can also open the Mystery Box on the homepage to win 10%, 15% or 20% off — the discount applies automatically at checkout.",
  ],
  [
    "What currency are prices in?",
    "Prices are in Canadian dollars and checkout is in CAD. US visitors can switch the display to approximate USD with the CAD/USD toggle at the top of the page.",
  ],
  [
    "How do I contact you?",
    "Email inewton.mtl@gmail.com — we reply within one business day. You can also message us on Instagram, TikTok or Facebook (@inewton.ca).",
  ],
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
  return (
    <div className="container section" style={{ maxWidth: 820 }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h2>Frequently asked questions</h2>
      <p className="sub">Everything about sizes, shipping, returns and custom prints.</p>
      {FAQS.map(([q, a]) => (
        <details
          key={q}
          style={{
            border: "1px solid var(--line)",
            borderRadius: 12,
            padding: "14px 16px",
            marginBottom: 10,
            background: "#fff",
          }}
        >
          <summary style={{ fontWeight: 700, cursor: "pointer" }}>{q}</summary>
          <p style={{ margin: "10px 0 2px", color: "#3d382f" }}>{a}</p>
        </details>
      ))}
      <p style={{ marginTop: 22 }}>
        Still have a question? <Link href="/contact">Contact us</Link> — we reply within one
        business day.
      </p>
    </div>
  );
}
