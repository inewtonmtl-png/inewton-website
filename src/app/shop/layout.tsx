import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop All Canvas Wall Art — 1,095 Designs | iNewton",
  description:
    "Browse 1,095 canvas wall art designs from $35 CAD: wildlife, spiritual, Christmas, Diwali, abstract and more. Gallery-wrapped, ready to hang, free shipping on orders $75+.",
  alternates: { canonical: "https://www.inewton.ca/shop" },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
