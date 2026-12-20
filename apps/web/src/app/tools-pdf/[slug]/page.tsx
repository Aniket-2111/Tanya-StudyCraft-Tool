import { notFound } from 'next/navigation';
import { PDF_TOOLS_CATALOG, getPdfToolBySlug } from '@/lib/pdf-tools-catalog';
import { PdfToolRunner } from '@/components/PdfToolRunner';

export function generateStaticParams() {
  return PDF_TOOLS_CATALOG.map((tool) => ({ slug: tool.slug }));
}

export default function PdfToolDetailPage({ params }: { params: { slug: string } }) {
  const tool = getPdfToolBySlug(params.slug);
  if (!tool) notFound();
  return <PdfToolRunner tool={tool} />;
}
