import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your Cart | iNewton",
  description: "Review your iNewton canvas wall art order and check out securely with Stripe.",
  robots: { index: false, follow: false },
};

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
