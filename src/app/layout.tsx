import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { CartProvider } from "@/lib/cart";
import { CurrencyProvider } from "@/lib/currency";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SeasonalTheme from "@/components/SeasonalTheme";
import MysteryBox from "@/components/MysteryBox";
import ViewCounter from "@/components/ViewCounter";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.inewton.ca"),
  alternates: { canonical: "https://www.inewton.ca/" },
  title: "iNewton — Canvas Wall Art",
  description:
    "Canvas wall art prints, gallery-wrapped on wood frames, ready to hang. Free shipping over $75 in Canada and the US. Use code ART10 for 10% off.",
  openGraph: {
    title: "iNewton — Canvas Wall Art",
    description:
      "Canvas wall art prints, gallery-wrapped on wood frames, ready to hang. Free shipping over $75 in Canada and the US. Use code ART10 for 10% off.",
    url: "https://www.inewton.ca",
    siteName: "iNewton",
    images: [{ url: "https://cdn.shopify.com/s/files/1/0950/7622/1175/files/mockup_fox.jpg?v=1791677462", alt: "iNewton canvas wall art — Red Fox Portrait in a living room" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    images: ["https://cdn.shopify.com/s/files/1/0950/7622/1175/files/mockup_fox.jpg?v=1791677462"],
    title: "iNewton — Canvas Wall Art",
    description:
      "Canvas wall art prints, gallery-wrapped on wood frames, ready to hang. Free shipping over $75 in Canada and the US. Use code ART10 for 10% off.",
  },
  // Site icons use the original iNewton dotted-circle logo: PNG first for Google Search, SVG for browsers.
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
};


const ORG_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.inewton.ca/#organization",
      name: "iNewton",
      url: "https://www.inewton.ca",
      logo: "https://www.inewton.ca/logo.png",
      email: "inewton.mtl@gmail.com",
      address: { "@type": "PostalAddress", addressLocality: "Montreal", addressRegion: "QC", addressCountry: "CA" },
      sameAs: [
        "https://www.instagram.com/inewton.ca/",
        "https://www.tiktok.com/@inewton.ca",
        "https://www.facebook.com/profile.php?id=61555559154211",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://www.inewton.ca/#website",
      name: "iNewton",
      url: "https://www.inewton.ca",
      publisher: { "@id": "https://www.inewton.ca/#organization" },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${playfair.variable}`}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_JSON_LD) }} />
        <CurrencyProvider>
        <CartProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <MysteryBox />
        </CartProvider>
        </CurrencyProvider>
        <SeasonalTheme />
        <ViewCounter />
        <SpeedInsights />
      </body>
    </html>
  );
}
