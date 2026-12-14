import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CushionDetails from "@/components/CushionDetails";
import type { Cushion } from "@/components/Cushions";
import cushionsData from "@/data/cushions.json";

const cushions = cushionsData as Cushion[];

export function generateStaticParams() {
  return cushions.map((c) => ({ handle: c.handle }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const cushion = cushions.find((c) => c.handle === handle);
  if (!cushion) return {};
  return {
    title: `${cushion.name} Cushion — Coming Soon | iNewton`,
    description: `${cushion.name} artwork on a soft square cushion with insert included and hidden zipper. Only 16x16 in ($44.99 CAD) and 18x18 in ($49.99 CAD). Coming soon.`,
    alternates: { canonical: `https://www.inewton.ca/cushions/${cushion.handle}` },
    openGraph: {
      title: `${cushion.name} Cushion — Coming Soon`,
      url: `https://www.inewton.ca/cushions/${cushion.handle}`,
      images: [{ url: cushion.image, alt: `${cushion.name} cushion` }],
    },
  };
}

export default async function CushionPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const cushion = cushions.find((c) => c.handle === handle);
  if (!cushion) notFound();
  return <CushionDetails cushion={cushion} />;
}
