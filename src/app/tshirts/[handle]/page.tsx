import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TshirtDetails from "@/components/TshirtDetails";
import type { Tee } from "@/components/Tshirts";
import teesData from "@/data/tshirts.json";

const tees = teesData as Tee[];

export function generateStaticParams() {
  return tees.map((t) => ({ handle: t.handle }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const tee = tees.find((t) => t.handle === handle);
  if (!tee) return {};
  return {
    title: `${tee.name} T-Shirt — Coming Soon | iNewton`,
    description: `${tee.name} artwork on a premium unisex T-shirt with the iNewton logo and size printed inside the neck. Black, White, Navy, Heather Grey, Maroon. XS to 3XL, from $34.99 CAD. Coming soon.`,
    alternates: { canonical: `https://www.inewton.ca/tshirts/${tee.handle}` },
    openGraph: {
      title: `${tee.name} T-Shirt — Coming Soon`,
      url: `https://www.inewton.ca/tshirts/${tee.handle}`,
      images: [{ url: tee.image, alt: `${tee.name} T-shirt` }],
    },
  };
}

export default async function TshirtPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const tee = tees.find((t) => t.handle === handle);
  if (!tee) notFound();
  return <TshirtDetails tee={tee} />;
}
