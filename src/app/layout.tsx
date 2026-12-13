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

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://inewton.ca"),
  title: "iNewton — Canvas Wall Art",
  description:
    "Canvas wall art prints, gallery-wrapped on wood frames, ready to hang. Free shipping over $75 in Canada and the US. Use code ART10 for 10% off.",
  openGraph: {
    title: "iNewton — Canvas Wall Art",
    description:
      "Canvas wall art prints, gallery-wrapped on wood frames, ready to hang. Free shipping over $75 in Canada and the US. Use code ART10 for 10% off.",
    url: "https://inewton.ca",
    siteName: "iNewton",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${playfair.variable}`}>
        <CurrencyProvider>
        <CartProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <MysteryBox />
        </CartProvider>
        </CurrencyProvider>
        <SeasonalTheme />
        <SpeedInsights />
      </body>
    </html>
  );
}
