import type { Metadata } from "next";
import { getAllProducts } from "@/lib/catalog";

const DESIGN_COUNT = getAllProducts().length.toLocaleString("en-CA");

export const metadata: Metadata = {
  title: `Shop All Canvas Wall Art — ${DESIGN_COUNT} Designs | iNewton`,
  description:
    `Browse ${DESIGN_COUNT} canvas wall art designs from $35 CAD: wildlife, spiritual, Christmas, Diwali, abstract and more. Gallery-wrapped, ready to hang, free shipping on orders $75+.`,
  alternates: { canonical: "https://www.inewton.ca/shop" },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
